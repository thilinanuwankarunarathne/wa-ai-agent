import { NextRequest, NextResponse } from "next/server";
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { generateAgentReply } from "@/lib/gemini";
import { sendWhatsAppText } from "@/lib/whatsapp";
import { ProductItem } from "@/types/agent";

export async function GET(req: NextRequest) {
    const mode = req.nextUrl.searchParams.get("hub.mode");
    const token = req.nextUrl.searchParams.get("hub.verify_token");
    const challenge = req.nextUrl.searchParams.get("hub.challenge");

    if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
        return new NextResponse(challenge ?? "", { status: 200 });
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const message =
            body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0] ?? null;

        if (!message || message.type !== "text") {
            return NextResponse.json({ status: "ignored" }, { status: 200 });
        }

        const fromPhone: string = message.from;
        const customerText: string = message.text?.body ?? "";

        const convRef = doc(db, "conversations", fromPhone);
        const convSnap = await getDoc(convRef);
        const botPaused = convSnap.exists() ? Boolean(convSnap.data()?.botPaused) : false;

        await setDoc(
            convRef,
            {
                customerPhone: fromPhone,
                lastMessage: customerText,
                botPaused,
                updatedAt: serverTimestamp(),
            },
            { merge: true }
        );

        const messagesCol = collection(db, "conversations", fromPhone, "messages");
        await addDoc(messagesCol, {
            sender: "customer",
            text: customerText,
            createdAt: serverTimestamp(),
        });

        if (botPaused) {
            return NextResponse.json({ status: "paused_for_human" }, { status: 200 });
        }

        const prodSnap = await getDocs(collection(db, "products"));
        const products: ProductItem[] = prodSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ProductItem, "id">),
        }));

        const historyQuery = query(messagesCol, orderBy("createdAt", "desc"), limit(8));
        const historySnap = await getDocs(historyQuery);
        const historyText = historySnap.docs
            .reverse()
            .map((d) => `${d.data().sender}: ${d.data().text}`)
            .join("\n");

        const aiResult = await generateAgentReply({
            customerMessage: customerText,
            historyText,
            products,
        });

        if (aiResult.order?.itemName && aiResult.order?.address) {
            await addDoc(collection(db, "orders"), {
                customerPhone: fromPhone,
                itemName: aiResult.order.itemName,
                quantity: aiResult.order.quantity || 1,
                address: aiResult.order.address,
                status: "pending",
                createdAt: serverTimestamp(),
            });
        }

        await sendWhatsAppText(fromPhone, aiResult.replyText);

        await addDoc(messagesCol, {
            sender: "bot",
            text: aiResult.replyText,
            createdAt: serverTimestamp(),
        });

        return NextResponse.json({ status: "ok" }, { status: 200 });
    } catch (err) {
        console.error("Webhook error:", err);
        return NextResponse.json({ status: "error" }, { status: 500 });
    }
}
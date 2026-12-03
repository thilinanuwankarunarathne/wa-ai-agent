import { GoogleGenAI } from "@google/genai";
import { AgentReplyPayload, ProductItem } from "@/types/agent";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateAgentReply(params: {
    customerMessage: string;
    historyText: string;
    products: ProductItem[];
}): Promise<AgentReplyPayload> {
    const { customerMessage, historyText, products } = params;

    const systemInstruction = `
You are a helpful WhatsApp business assistant.
Reply in the same language style as the customer (Sinhala, Singlish, or English).
Use ONLY the provided product list for prices, stock, and delivery details. Do not invent prices or stock counts.
If the customer confirms an order with item, quantity, and delivery address, include an "order" object.
Return ONLY valid JSON matching this schema:
{
  "replyText": "string",
  "order": { "itemName": "string", "quantity": 1, "address": "string" }
}
Omit "order" if no order is confirmed yet.
`;

    const prompt = `
Products:
${JSON.stringify(products)}

Recent Chat History:
${historyText || "None"}

Customer Message:
${customerMessage}
`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        },
    });

    const raw = response.text ?? "";
    try {
        return JSON.parse(raw) as AgentReplyPayload;
    } catch {
        return { replyText: raw || "කණගාටුයි, මට එය තේරුම් ගැනීමට නොහැකි විය." };
    }
}
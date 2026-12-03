"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface OrderRow {
  id: string;
  customerPhone: string;
  itemName: string;
  quantity: number;
  address: string;
  status: string;
}

export default function AdminDashboard() {
  const [orders, setOrders] = useState<OrderRow[]>([]);

  useEffect(() => {
    async function loadOrders() {
      const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      setOrders(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRow, "id">),
          }))
      );
    }
    loadOrders();
  }, []);

  return (
      <main className="min-h-screen bg-slate-950 p-6 text-slate-100">
        <div className="mx-auto max-w-5xl">
          <h1 className="mb-6 text-2xl font-bold text-white">
            WhatsApp AI Agent - Orders
          </h1>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">Status</th>
              </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
              {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium">{o.customerPhone}</td>
                    <td className="px-4 py-3">{o.itemName}</td>
                    <td className="px-4 py-3">{o.quantity}</td>
                    <td className="px-4 py-3">{o.address}</td>
                    <td className="px-4 py-3">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-300">
                      {o.status}
                    </span>
                    </td>
                  </tr>
              ))}
              {orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      තවම ඇණවුම් ලැබී නැත.
                    </td>
                  </tr>
              )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
  );
}
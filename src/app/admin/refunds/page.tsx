"use client";
import { useEffect, useState } from "react";

type Payment = { id: string; period: string; stripe_session_id: string; stripe_payment_intent_id: string | null; amount_ore: number; currency: string; status: string; refunded_amount_ore: number; created_at: string };

export default function AdminRefundsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const res = await fetch("/api/admin/refunds");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Forbidden — owner accounts only."); return; }
    setPayments(data.payments ?? []);
  }
  useEffect(() => { load(); }, []);
  async function refund(p: Payment) {
    if (!window.confirm(`Refund ${(p.amount_ore / 100).toFixed(2)} ${p.currency.toUpperCase()} for ${p.stripe_session_id}? This creates a real Stripe refund.`)) return;
    const res = await fetch("/api/admin/refunds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stripeSessionId: p.stripe_session_id, paymentIntentId: p.stripe_payment_intent_id }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Refund failed"); return; }
    setMessage(`Refund ${data.refund.id} ${data.refund.status}`);
    load();
  }
  return (<main className="mx-auto max-w-5xl p-8 space-y-4"><h1 className="text-2xl font-bold">Admin · Stripe refunds</h1><p className="text-sm text-slate-500">Owner accounts only. Refunds are real Stripe refunds and revoke the extra-invoice credit when fully refunded.</p>{error && <p className="text-red-600">{error}</p>}{message && <p className="text-emerald-600">{message}</p>}<div className="space-y-2">{payments.map((p) => (<div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div className="text-sm"><div className="font-semibold">{(p.amount_ore / 100).toFixed(2)} {p.currency.toUpperCase()} · {p.status}{p.refunded_amount_ore ? ` · refunded ${(p.refunded_amount_ore / 100).toFixed(2)}` : ""}</div><div className="text-slate-500">{p.period} · {p.stripe_session_id}</div></div><button className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40" disabled={p.status === "refunded"} onClick={() => refund(p)}>Refund</button></div>))}{!error && payments.length === 0 && <p className="text-sm text-slate-500">No billing payments recorded yet.</p>}</div></main>);
}

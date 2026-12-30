"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Usage = { used: number; freePerMonth: number; paidCredits: number; remaining: number; requiresPayment: boolean; exempt?: boolean; unlimited?: boolean; priceLabel: string; period: string; stripeConfigured: boolean };

const SHOW_ON = [/^\/dashboard/, /^\/invoices/, /^\/settings/];

export default function BillingBanner() {
  const pathname = usePathname();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!SHOW_ON.some((re) => re.test(pathname))) return;
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("billing") === "success" && params.get("session_id")) {
        const res = await fetch("/api/billing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "confirm", sessionId: params.get("session_id") }) });
        if (!cancelled) setNotice(res.ok ? "Payment received — one extra invoice credit added for this month." : "Payment received; credit will appear once Stripe confirms it.");
        window.history.replaceState({}, "", pathname);
      } else if (params.get("billing") === "cancelled") {
        if (!cancelled) setNotice("Checkout cancelled. No charge was made.");
        window.history.replaceState({}, "", pathname);
      }
      const res = await fetch("/api/billing");
      if (res.ok && !cancelled) setUsage(await res.json());
    })();
    return () => { cancelled = true; };
  }, [pathname]);

  if (!SHOW_ON.some((re) => re.test(pathname)) || !usage) return notice ? <div className="mx-auto mt-4 max-w-5xl px-4"><p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{notice}</p></div> : null;

  async function pay() {
    setBusy(true); setError("");
    const res = await fetch("/api/billing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout" }) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) { window.location.href = data.url; return; }
    setError(data.error || "Could not start Stripe Checkout.");
    setBusy(false);
  }

  return (
    <div className="mx-auto mt-4 w-full max-w-5xl px-4">
      {notice && <p className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{notice}</p>}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${usage.requiresPayment ? "border-amber-500/50 bg-amber-500/10" : "border-slate-800 bg-slate-900/60"}`} role={usage.exempt ? null : usage.requiresPayment ? "alert" : undefined}>
        <p className="text-slate-200">
          {usage.exempt ? <strong>Owner account · unlimited invoices, no payment required</strong> : <><strong>{usage.used} of {usage.freePerMonth} free invoices</strong> used in {usage.period}</>}
          {usage.paidCredits > 0 && <> · {usage.paidCredits} paid extra credit{usage.paidCredits === 1 ? "" : "s"}</>}
          {usage.exempt ? null : usage.requiresPayment
            ? <> — free limit reached. Your next invoice costs <strong>{usage.priceLabel}</strong> (per extra invoice, resets monthly).</>
            : <> · {usage.remaining} remaining this month, then {usage.priceLabel} per extra invoice.</>}
        </p>
        {usage.exempt ? null : usage.requiresPayment && (
          <button onClick={pay} disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 disabled:opacity-60">
            {busy ? "Opening Stripe…" : `Pay ${usage.priceLabel} for next invoice`}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
    </div>
  );
}

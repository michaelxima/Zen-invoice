"use client";
import { useState } from "react";
import { useTranslation } from "@/lib/useTranslation";
import Link from "next/link";

const steps = [
  { label: "Setup company & logos", href: "/settings#business-profile" },
  { label: "Pick a design", href: "/invoices/new#pick-a-design" },
  { label: "Integrate payment gateway", href: "/settings#payment-gateway" },
  { label: "Create first invoice", href: "/invoices/new" },
];

export default function WelcomeWizard() {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  void t;
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
      <h2 className="text-lg font-bold mb-4 text-slate-100">Welcome to Zen-Invoice</h2>
      <div className="space-y-3">
        {steps.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            onClick={() => setStep(i)}
            aria-label={`${s.label} — Open`}
            className={`block p-3 rounded-lg border cursor-pointer transition-colors hover:border-indigo-500 hover:bg-indigo-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${i === step ? "border-indigo-500 bg-indigo-500/10" : "border-slate-800"}`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-100">{s.label}</span>
              <span className="text-xs font-medium text-indigo-300 underline">Open</span>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <Link href="/invoices/new" className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs">Create first invoice</Link>
        <Link href="/settings" className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 text-xs">Settings</Link>
      </div>
    </div>
  );
}

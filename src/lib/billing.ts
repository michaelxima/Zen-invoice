import { db } from "@/db";
import { businesses, invoices, users } from "@/db/schema";
import { and, count, eq, gte, lt, sql } from "drizzle-orm";

/** Pricing: 5 free invoices per business per calendar month (Europe/Stockholm),
 * then USD 19.95 per additional invoice. Each paid checkout grants one
 * extra-invoice credit for that month; credits do not roll over. */
export const FREE_INVOICES_PER_MONTH = 5;
export const EXTRA_INVOICE_PRICE_ORE = 1995; // USD 19.95
export const BILLING_CURRENCY = "usd"; export const OWNER_EMAILS = Array.from(new Set(["mike.mediainstitute@gmail.com", "micany06@gmail.com", ...(process.env.OWNER_EMAILS ?? "").split(",")].map((e) => e.trim().toLowerCase()).filter(Boolean))); export function isOwnerEmail(email?: string | null) { return !!email && OWNER_EMAILS.includes(email.trim().toLowerCase()); } export async function isOwnerBusiness(businessId: string) { const rows = await db.select({ email: users.email }).from(businesses).innerJoin(users, eq(businesses.userId, users.id)).where(eq(businesses.id, businessId)).limit(1); return isOwnerEmail(rows[0]?.email); }
export const BILLING_METADATA_TYPE = "zen_invoice_extra_invoice";

export function billingPeriod(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  // Month boundaries in Stockholm time, approximated via the offset at mid-month.
  const offsetMs = (d: Date) => {
    const local = new Date(d.toLocaleString("en-US", { timeZone: "Europe/Stockholm" }));
    return local.getTime() - d.getTime();
  };
  const start = new Date(Date.UTC(year, month - 1, 1) - offsetMs(new Date(Date.UTC(year, month - 1, 15))));
  const end = new Date(Date.UTC(year, month, 1) - offsetMs(new Date(Date.UTC(year, month, 15))));
  return { period: `${year}-${String(month).padStart(2, "0")}`, start, end };
}

let ensured: Promise<void> | null = null;
export function ensureBillingTable() {
  ensured ??= (async () => {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS billing_payments (
      id text PRIMARY KEY,
      business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      period text NOT NULL,
      stripe_session_id text NOT NULL UNIQUE,
      amount_ore integer NOT NULL,
      currency text NOT NULL DEFAULT 'usd',
      status text NOT NULL DEFAULT 'paid',
      stripe_payment_intent_id text, refund_id text, refunded_amount_ore integer NOT NULL DEFAULT 0, refunded_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`ALTER TABLE billing_payments ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text, ADD COLUMN IF NOT EXISTS refund_id text, ADD COLUMN IF NOT EXISTS refunded_amount_ore integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS refunded_at timestamptz`); await db.execute(sql`CREATE INDEX IF NOT EXISTS billing_payments_business_period_idx ON billing_payments (business_id, period)`);
  })();
  return ensured;
}

export async function getBillingUsage(businessId: string) {
  await ensureBillingTable();
  const { period, start, end } = billingPeriod();
  const [usedRow] = await db.select({ value: count() }).from(invoices)
    .where(and(eq(invoices.businessId, businessId), gte(invoices.createdAt, start), lt(invoices.createdAt, end)));
  const paid = await db.execute(sql`SELECT count(*)::int AS value FROM billing_payments WHERE business_id = ${businessId} AND period = ${period} AND status = 'paid'`);
  const used = Number(usedRow?.value ?? 0);
  const paidCredits = Number((paid[0] as { value?: number } | undefined)?.value ?? 0);
  const exempt = await isOwnerBusiness(businessId); const allowance = exempt ? 999999 : FREE_INVOICES_PER_MONTH + paidCredits;
  return {
    period,
    used,
    freePerMonth: FREE_INVOICES_PER_MONTH,
    paidCredits,
    allowance,
    remaining: Math.max(0, allowance - used),
    requiresPayment: !exempt && used >= allowance, exempt, unlimited: exempt,
    priceOre: EXTRA_INVOICE_PRICE_ORE,
    priceLabel: "USD 19.95",
    currency: BILLING_CURRENCY,
    resetsAt: end.toISOString(),
  };
}

export async function applyBillingRefund(input: { paymentIntentId?: string | null; refundId?: string | null; amountOre: number }) { await ensureBillingTable(); if (!input.paymentIntentId) return; await db.execute(sql`UPDATE billing_payments SET refund_id = ${input.refundId ?? null}, refunded_amount_ore = GREATEST(refunded_amount_ore, ${input.amountOre}), refunded_at = now(), status = CASE WHEN ${input.amountOre} >= amount_ore THEN 'refunded' ELSE status END WHERE stripe_payment_intent_id = ${input.paymentIntentId}`); } export async function recordBillingPayment(input: { businessId: string; period: string; stripeSessionId: string; stripePaymentIntentId?: string | null; amountOre: number; currency: string }) {
  await ensureBillingTable();
  await db.execute(sql`INSERT INTO billing_payments (id, business_id, period, stripe_session_id, stripe_payment_intent_id, amount_ore, currency, status)
    VALUES (${crypto.randomUUID()}, ${input.businessId}, ${input.period}, ${input.stripeSessionId}, ${input.stripePaymentIntentId ?? null}, ${input.amountOre}, ${input.currency}, 'paid')
    ON CONFLICT (stripe_session_id) DO UPDATE SET stripe_payment_intent_id = COALESCE(billing_payments.stripe_payment_intent_id, EXCLUDED.stripe_payment_intent_id)`);
}

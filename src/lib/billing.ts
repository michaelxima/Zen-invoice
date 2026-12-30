import { db } from "@/db";
import { invoices } from "@/db/schema";
import { and, count, eq, gte, lt, sql } from "drizzle-orm";

/** Pricing: 5 free invoices per business per calendar month (Europe/Stockholm),
 * then SEK 19.95 per additional invoice. Each paid checkout grants one
 * extra-invoice credit for that month; credits do not roll over. */
export const FREE_INVOICES_PER_MONTH = 5;
export const EXTRA_INVOICE_PRICE_ORE = 1995; // SEK 19.95
export const BILLING_CURRENCY = "sek";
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
      business_id text NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      period text NOT NULL,
      stripe_session_id text NOT NULL UNIQUE,
      amount_ore integer NOT NULL,
      currency text NOT NULL DEFAULT 'sek',
      status text NOT NULL DEFAULT 'paid',
      created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS billing_payments_business_period_idx ON billing_payments (business_id, period)`);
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
  const paidCredits = Number((paid.rows?.[0] as { value?: number } | undefined)?.value ?? 0);
  const allowance = FREE_INVOICES_PER_MONTH + paidCredits;
  return {
    period,
    used,
    freePerMonth: FREE_INVOICES_PER_MONTH,
    paidCredits,
    allowance,
    remaining: Math.max(0, allowance - used),
    requiresPayment: used >= allowance,
    priceOre: EXTRA_INVOICE_PRICE_ORE,
    priceLabel: "SEK 19.95",
    currency: BILLING_CURRENCY,
    resetsAt: end.toISOString(),
  };
}

export async function recordBillingPayment(input: { businessId: string; period: string; stripeSessionId: string; amountOre: number; currency: string }) {
  await ensureBillingTable();
  await db.execute(sql`INSERT INTO billing_payments (id, business_id, period, stripe_session_id, amount_ore, currency, status)
    VALUES (${crypto.randomUUID()}, ${input.businessId}, ${input.period}, ${input.stripeSessionId}, ${input.amountOre}, ${input.currency}, 'paid')
    ON CONFLICT (stripe_session_id) DO NOTHING`);
}

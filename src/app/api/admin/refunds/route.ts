import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import Stripe from "stripe"; import { getSessionBusinessId } from "@/lib/auth/session";
function getStripe() { const key = process.env.STRIPE_SECRET_KEY; if (!key) throw new Error("Stripe not configured"); return new Stripe(key, { apiVersion: "2024-06-20" as Stripe.LatestApiVersion }); }
import { applyBillingRefund, ensureBillingTable, isOwnerBusiness } from "@/lib/billing";

export const dynamic = "force-dynamic";

async function requireOwner() {
  const businessId = await getSessionBusinessId();
  return businessId && (await isOwnerBusiness(businessId)) ? businessId : null;
}

export async function GET() {
  if (!(await requireOwner())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await ensureBillingTable();
  const result = await db.execute(sql`SELECT id, business_id, period, stripe_session_id, stripe_payment_intent_id, amount_ore, currency, status, refund_id, refunded_amount_ore, refunded_at, created_at FROM billing_payments ORDER BY created_at DESC LIMIT 100`);
  return NextResponse.json({ payments: result });
}

export async function POST(request: Request) {
  if (!(await requireOwner())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const sessionId = typeof body.stripeSessionId === "string" ? body.stripeSessionId : null;
  const amountOre = Number(body.amountOre) > 0 ? Math.round(Number(body.amountOre)) : undefined;
  const reason = ["duplicate", "fraudulent", "requested_by_customer"].includes(body.reason) ? body.reason : "requested_by_customer";
  await ensureBillingTable();
  let pi = typeof body.paymentIntentId === "string" ? body.paymentIntentId : null;
  if (!pi && sessionId) {
    const rows = await db.execute(sql`SELECT stripe_payment_intent_id FROM billing_payments WHERE stripe_session_id = ${sessionId} LIMIT 1`);
    const row = rows[0] as { stripe_payment_intent_id?: string } | undefined;
    pi = row?.stripe_payment_intent_id ?? null;
    if (!pi) {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
    }
  }
  if (!pi) return NextResponse.json({ error: "paymentIntentId or stripeSessionId required" }, { status: 400 });
  const refund = await getStripe().refunds.create({ payment_intent: pi, amount: amountOre, reason }, { idempotencyKey: `zen-refund-${pi}-${amountOre ?? "full"}` });
  await applyBillingRefund({ paymentIntentId: pi, refundId: refund.id, amountOre: refund.amount });
  return NextResponse.json({ refund: { id: refund.id, amount: refund.amount, currency: refund.currency, status: refund.status, paymentIntentId: pi } });
}

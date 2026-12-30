import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getSessionBusinessId } from "@/lib/auth/session";
import { BILLING_CURRENCY, BILLING_METADATA_TYPE, EXTRA_INVOICE_PRICE_ORE, getBillingUsage, recordBillingPayment } from "@/lib/billing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, { apiVersion: "2024-06-20" as Stripe.LatestApiVersion });
}

function origin(req: Request) {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.URL || new URL(req.url).origin;
}

export async function GET() {
  const businessId = await getSessionBusinessId();
  if (!businessId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const usage = await getBillingUsage(businessId);
  return NextResponse.json({ ...usage, stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY) });
}

export async function POST(req: Request) {
  const businessId = await getSessionBusinessId();
  if (!businessId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const stripe = stripeClient();
  if (!stripe) return NextResponse.json({ error: "Stripe is not configured yet. Add STRIPE_SECRET_KEY in Netlify environment variables." }, { status: 503 });

  // Confirm a paid Checkout session (fallback if the webhook is delayed).
  if (body.action === "confirm" && typeof body.sessionId === "string") {
    const session = await stripe.checkout.sessions.retrieve(body.sessionId);
    const meta = session.metadata ?? {};
    if (session.payment_status !== "paid" || meta.type !== BILLING_METADATA_TYPE || meta.businessId !== businessId) {
      return NextResponse.json({ error: "Payment not confirmed" }, { status: 400 });
    }
    await recordBillingPayment({ businessId, period: meta.period, stripeSessionId: session.id, stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null, amountOre: session.amount_total ?? EXTRA_INVOICE_PRICE_ORE, currency: session.currency ?? BILLING_CURRENCY });
    return NextResponse.json({ ok: true, usage: await getBillingUsage(businessId) });
  }

  const usage = await getBillingUsage(businessId);
  if (!usage.requiresPayment) return NextResponse.json({ error: "No payment needed", usage }, { status: 400 });
  const base = origin(req);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [{
      quantity: 1,
      price_data: {
        currency: BILLING_CURRENCY,
        unit_amount: EXTRA_INVOICE_PRICE_ORE,
        product_data: { name: "Zen-Invoice extra invoice", description: `One additional invoice for ${usage.period}. First 5 invoices each month are free; extra invoices are USD 19.95 each.` },
      },
    }],
    metadata: { type: BILLING_METADATA_TYPE, businessId, period: usage.period },
    payment_intent_data: { metadata: { type: BILLING_METADATA_TYPE, businessId, period: usage.period } },
    success_url: `${base}/invoices/new?billing=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/invoices/new?billing=cancelled`,
  });
  return NextResponse.json({ url: session.url, usage });
}

CREATE TABLE IF NOT EXISTS "billing_payments" (
  "id" text PRIMARY KEY NOT NULL,
  "business_id" text NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "period" text NOT NULL,
  "stripe_session_id" text NOT NULL UNIQUE,
  "amount_ore" integer NOT NULL,
  "currency" text NOT NULL DEFAULT 'sek',
  "status" text NOT NULL DEFAULT 'paid',
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "billing_payments_business_period_idx" ON "billing_payments" ("business_id", "period");

# Zen Invoice launch hardening

Production: https://zen-invoice.netlify.app

## Owner exemption
Owner accounts `mike.mediainstitute@gmail.com` and `micany06@gmail.com` (plus optional `OWNER_EMAILS` comma list) are unlimited: billing usage returns `exempt: true`, `requiresPayment: false`, banner shows owner unlimited, and billing checkout returns `no_payment_needed`. The same owner list gates `/admin/refunds` and `/api/admin/refunds`.

## Resend (email)
Code already sends via Resend when configured; without a key it logs/falls back. To activate:
1. In Resend, add and verify the sending domain (DKIM/SPF DNS records Resend shows). Until a custom domain is verified, use Resend's onboarding sender only for testing to the account owner.
2. Create a Resend API key (user must paste it — secret).
3. In Netlify env set `RESEND_API_KEY` and `EMAIL_FROM` (e.g. `Zen Invoice <invoices@your-domain>`), then redeploy.
4. Verify by sending an invoice/estimate email and checking Resend Logs.

## Google / Gmail login
Google provider code is present and gated. To activate:
1. Google Cloud Console → OAuth client (Web). Authorized redirect URI: `https://zen-invoice.netlify.app/api/auth/callback/google`.
2. Netlify env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (user pastes secret), `GOOGLE_SIGNIN_ENABLED=true`, redeploy.
3. Verify Google button on login and sign in with an owner Gmail (user consent).

## Stripe (live)
Live keys/webhook secrets are in Netlify; Stripe account is live. Webhook endpoint: `https://zen-invoice.netlify.app/api/stripe/webhook`. Required events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` (also accepts `refund.created`/`refund.updated`). Signature verification and livemode/key-mode mismatch guard are enforced. Never test with a real payment by agent; verify via Stripe Dashboard webhook deliveries and checkout-session creation only.

## Refunds
Owner-only UI: `/admin/refunds`. API: `GET/POST /api/admin/refunds` with `{ stripeSessionId | paymentIntentId, amountOre?, reason? }`. Creates a real Stripe refund with idempotency key, records refund id/amount/time, full refund marks the billing payment `refunded` and revokes the extra-invoice credit. Webhook `charge.refunded` reconciles refunds made in Stripe Dashboard.

## Legal/tax PDF checklist
Invoice PDF shows: invoice number, issue date, due date, currency, billed-from name/email/address, org. no. and VAT/Tax ID when set in business settings, billed-to name/address/VAT when provided, line items qty/unit/amount, subtotal, discount, tax (VAT) rate and amount, total due, notes/payment terms, template styling. Totals: subtotal = Σ qty×unit; discount capped at subtotal; tax on (subtotal−discount); total = subtotal−discount+tax. Before launch, set business address + VAT/org number in Settings and download a sample PDF to eyeball it.

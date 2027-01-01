"use server";
import { revalidatePath } from "next/cache";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  businesses,
  clients,
  recurringInvoices,
  type RecurringInvoiceItem,
} from "@/db/schema";
import { getSessionBusinessId } from "@/lib/auth/session";
import { isSupportedCurrency } from "@/lib/currencies";
import {
  advancePast,
  computeNextRunDate,
  isRecurringFrequency,
  type RecurringFrequency,
  type RecurringStatus,
} from "@/lib/recurring-schedule";
import { createInvoice } from "./invoices";
export type RecurringInput = {
  name: string;
  clientId: string;
  frequency: RecurringFrequency;
  intervalCount: number;
  startDate: string;
  nextRunDate: string;
  endDate?: string | null;
  currency: string;
  language: string;
  paymentTermsDays: number;
  taxRate: number;
  discountRate: number;
  notes?: string | null;
  items: RecurringInvoiceItem[];
};
let ensured = false;
async function ensureRecurringTable() {
  if (ensured) return;
  await db.execute(
    sql`CREATE TABLE IF NOT EXISTS recurring_invoices (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, client_id uuid REFERENCES clients(id) ON DELETE SET NULL, name varchar(255) NOT NULL, frequency varchar(20) NOT NULL DEFAULT $$monthly$$, interval_count integer NOT NULL DEFAULT 1, status varchar(20) NOT NULL DEFAULT $$active$$, start_date timestamp NOT NULL, next_run_date timestamp NOT NULL, end_date timestamp, currency varchar(3) NOT NULL DEFAULT $$USD$$, language varchar(10) NOT NULL DEFAULT $$en$$, payment_terms_days integer NOT NULL DEFAULT 14, tax_rate numeric(6,3) NOT NULL DEFAULT 0, discount_rate numeric(6,3) NOT NULL DEFAULT 0, notes text, items jsonb NOT NULL DEFAULT $$[]$$::jsonb, auto_send boolean NOT NULL DEFAULT false, last_generated_at timestamp, last_invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL, generated_count integer NOT NULL DEFAULT 0, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now())`,
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS recurring_business_next_idx ON recurring_invoices (business_id, next_run_date)`,
  );
  ensured = true;
}
function clean(input: RecurringInput) {
  if (!input.name?.trim()) throw new Error("Name is required");
  if (!input.clientId) throw new Error("Client is required");
  if (!isRecurringFrequency(input.frequency))
    throw new Error("Invalid frequency");
  if (!isSupportedCurrency(input.currency))
    throw new Error("Unsupported currency");
  const items = (input.items || [])
    .filter((i) => i.description?.trim())
    .map((i) => ({
      description: i.description.trim().slice(0, 500),
      quantity: Math.max(0.01, Number(i.quantity) || 1),
      unitPrice: Math.max(0, Number(i.unitPrice) || 0),
    }));
  if (!items.length) throw new Error("Add at least one line item");
  const start = new Date(input.startDate);
  const next = new Date(input.nextRunDate || input.startDate);
  const end = input.endDate ? new Date(input.endDate) : null;
  if ([start, next].some((d) => Number.isNaN(d.getTime())))
    throw new Error("Invalid date");
  if (end && (Number.isNaN(end.getTime()) || end < next))
    throw new Error("End date must be after next run date");
  return {
    name: input.name.trim().slice(0, 255),
    clientId: input.clientId,
    frequency: input.frequency,
    intervalCount: Math.max(
      1,
      Math.min(52, Math.trunc(input.intervalCount) || 1),
    ),
    startDate: start,
    nextRunDate: next,
    endDate: end,
    currency: input.currency.toUpperCase(),
    language: (input.language || "en").slice(0, 10),
    paymentTermsDays: Math.max(
      0,
      Math.min(365, Math.trunc(input.paymentTermsDays) || 14),
    ),
    taxRate: String(Math.max(0, Math.min(100, Number(input.taxRate) || 0))),
    discountRate: String(
      Math.max(0, Math.min(100, Number(input.discountRate) || 0)),
    ),
    notes: input.notes?.trim() || null,
    items,
  };
}
function serialize(r: typeof recurringInvoices.$inferSelect) {
  return {
    ...r,
    startDate: r.startDate.toISOString(),
    nextRunDate: r.nextRunDate.toISOString(),
    endDate: r.endDate?.toISOString() ?? null,
    lastGeneratedAt: r.lastGeneratedAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}
export type RecurringInvoiceRow = ReturnType<typeof serialize>;
async function own(id: string, businessId: string) {
  const rows = await db
    .select()
    .from(recurringInvoices)
    .where(
      and(
        eq(recurringInvoices.id, id),
        eq(recurringInvoices.businessId, businessId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new Error("Recurring invoice not found");
  return rows[0];
}
export async function getRecurringInvoices() {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  const rows = await db
    .select()
    .from(recurringInvoices)
    .where(eq(recurringInvoices.businessId, businessId))
    .orderBy(asc(recurringInvoices.nextRunDate));
  return rows.map(serialize);
}
export async function createRecurringInvoice(input: RecurringInput) {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  const data = clean(input);
  await assertClient(data.clientId, businessId);
  const [row] = await db
    .insert(recurringInvoices)
    .values({ ...data, businessId, status: "active" })
    .returning();
  revalidatePath("/recurring");
  return serialize(row);
}
export async function updateRecurringInvoice(
  id: string,
  input: RecurringInput,
) {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  await own(id, businessId);
  const data = clean(input);
  await assertClient(data.clientId, businessId);
  const [row] = await db
    .update(recurringInvoices)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(
        eq(recurringInvoices.id, id),
        eq(recurringInvoices.businessId, businessId),
      ),
    )
    .returning();
  revalidatePath("/recurring");
  return serialize(row);
}
async function assertClient(clientId: string, businessId: string) {
  const rows = await db
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.businessId, businessId)))
    .limit(1);
  if (!rows[0]) throw new Error("Client not found for this business");
}
export async function setRecurringStatus(id: string, status: RecurringStatus) {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  const row = await own(id, businessId);
  const now = new Date();
  const freq = isRecurringFrequency(row.frequency) ? row.frequency : "monthly";
  const nextRunDate =
    status === "active" && row.nextRunDate <= now
      ? advancePast(row.nextRunDate, freq, row.intervalCount, now)
      : row.nextRunDate;
  const [updated] = await db
    .update(recurringInvoices)
    .set({ status, nextRunDate, updatedAt: now })
    .where(
      and(
        eq(recurringInvoices.id, id),
        eq(recurringInvoices.businessId, businessId),
      ),
    )
    .returning();
  revalidatePath("/recurring");
  return serialize(updated);
}
export async function deleteRecurringInvoice(id: string) {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  await db
    .delete(recurringInvoices)
    .where(
      and(
        eq(recurringInvoices.id, id),
        eq(recurringInvoices.businessId, businessId),
      ),
    );
  revalidatePath("/recurring");
  return { ok: true };
}
async function generate(
  row: typeof recurringInvoices.$inferSelect,
  now = new Date(),
) {
  if (!row.clientId) throw new Error("Recurring invoice has no client");
  const freq = isRecurringFrequency(row.frequency) ? row.frequency : "monthly";
  const nextRunDate =
    row.nextRunDate <= now
      ? advancePast(row.nextRunDate, freq, row.intervalCount, now)
      : computeNextRunDate(row.nextRunDate, freq, row.intervalCount);
  const ended = !!row.endDate && nextRunDate > row.endDate;
  const claimed = await db
    .update(recurringInvoices)
    .set({
      nextRunDate,
      status: ended ? "ended" : row.status,
      generatedCount: row.generatedCount + 1,
      lastGeneratedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(recurringInvoices.id, row.id),
        eq(recurringInvoices.nextRunDate, row.nextRunDate),
        eq(recurringInvoices.generatedCount, row.generatedCount),
      ),
    )
    .returning();
  if (!claimed[0]) return null;
  try {
    const [biz] = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, row.businessId))
      .limit(1);
    const [client] = await db
      .select()
      .from(clients)
      .where(
        and(
          eq(clients.id, row.clientId),
          eq(clients.businessId, row.businessId),
        ),
      )
      .limit(1);
    if (!biz || !client) throw new Error("Business or client not found");
    const issue = now;
    const due = new Date(now.getTime() + row.paymentTermsDays * 86400000);
    const invoice = await createInvoice({
      clientId: client.id,
      invoiceNumber:
        "REC-" +
        issue.toISOString().slice(0, 10).replace(/-/g, "") +
        "-" +
        row.id.slice(0, 6).toUpperCase() +
        "-" +
        (row.generatedCount + 1),
      issueDate: issue.toISOString(),
      dueDate: due.toISOString(),
      status: "Draft",
      currency: row.currency as never,
      businessName: biz.name,
      businessEmail: biz.email || client.email || "no-reply@zen-invoice.app",
      businessAddress: biz.address || undefined,
      clientName: client.name,
      clientEmail: client.email || biz.email || "no-reply@zen-invoice.app",
      clientAddress: client.address || undefined,
      taxRate: Number(row.taxRate) || 0,
      discountRate: Number(row.discountRate) || 0,
      notes: row.notes || undefined,
      items: row.items,
    });
    await db
      .update(recurringInvoices)
      .set({ lastInvoiceId: invoice.id, updatedAt: new Date() })
      .where(eq(recurringInvoices.id, row.id));
    return invoice;
  } catch (e) {
    await db
      .update(recurringInvoices)
      .set({
        nextRunDate: row.nextRunDate,
        status: row.status,
        generatedCount: row.generatedCount,
        lastGeneratedAt: row.lastGeneratedAt,
        updatedAt: new Date(),
      })
      .where(eq(recurringInvoices.id, row.id));
    throw e;
  }
}
export async function generateRecurringInvoiceNow(id: string) {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  const row = await own(id, businessId);
  if (row.status === "ended") throw new Error("This schedule has ended");
  const invoice = await generate(row);
  revalidatePath("/recurring");
  revalidatePath("/invoices");
  return invoice;
}
export async function processDueRecurringInvoices() {
  await ensureRecurringTable();
  const businessId = await getSessionBusinessId();
  const now = new Date();
  const due = await db
    .select()
    .from(recurringInvoices)
    .where(
      and(
        eq(recurringInvoices.businessId, businessId),
        eq(recurringInvoices.status, "active"),
        lte(recurringInvoices.nextRunDate, now),
      ),
    )
    .orderBy(asc(recurringInvoices.nextRunDate));
  let generated = 0;
  for (const row of due) {
    if (row.endDate && now > row.endDate) {
      await db
        .update(recurringInvoices)
        .set({ status: "ended", updatedAt: now })
        .where(eq(recurringInvoices.id, row.id));
      continue;
    }
    const inv = await generate(row, now);
    if (inv) generated++;
  }
  if (generated) {
    revalidatePath("/recurring");
    revalidatePath("/invoices");
  }
  return { generated, due: due.length };
}
export async function processAllDueRecurringInvoices(secret: string) {
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET)
    throw new Error("Unauthorized");
  await ensureRecurringTable();
  const now = new Date();
  const due = await db
    .select()
    .from(recurringInvoices)
    .where(
      and(
        eq(recurringInvoices.status, "active"),
        lte(recurringInvoices.nextRunDate, now),
      ),
    )
    .orderBy(asc(recurringInvoices.nextRunDate));
  let generated = 0;
  for (const row of due) {
    try {
      if (row.endDate && now > row.endDate) {
        await db
          .update(recurringInvoices)
          .set({ status: "ended", updatedAt: now })
          .where(eq(recurringInvoices.id, row.id));
        continue;
      }
      const inv = await generate(row, now);
      if (inv) generated++;
    } catch (e) {
      console.error("recurring generation failed", row.id, e);
    }
  }
  return { generated, due: due.length };
}

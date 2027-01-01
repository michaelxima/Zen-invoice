export const RECURRING_FREQUENCIES = [
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
] as const;
export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];
export const RECURRING_STATUSES = ["active", "paused", "ended"] as const;
export type RecurringStatus = (typeof RECURRING_STATUSES)[number];
export function isRecurringFrequency(v: unknown): v is RecurringFrequency {
  return (
    typeof v === "string" &&
    (RECURRING_FREQUENCIES as readonly string[]).includes(v)
  );
}
function addMonthsClamped(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}
export function computeNextRunDate(
  from: Date,
  frequency: RecurringFrequency,
  intervalCount = 1,
): Date {
  const n = Math.max(1, Math.min(52, Math.trunc(intervalCount) || 1));
  const d = new Date(from);
  switch (frequency) {
    case "weekly":
      d.setUTCDate(d.getUTCDate() + 7 * n);
      return d;
    case "monthly":
      return addMonthsClamped(d, n);
    case "quarterly":
      return addMonthsClamped(d, 3 * n);
    case "yearly":
      return addMonthsClamped(d, 12 * n);
  }
}
export function advancePast(
  due: Date,
  frequency: RecurringFrequency,
  intervalCount: number,
  now: Date,
): Date {
  let next = computeNextRunDate(due, frequency, intervalCount);
  let guard = 0;
  while (next.getTime() <= now.getTime() && guard++ < 520)
    next = computeNextRunDate(next, frequency, intervalCount);
  return next;
}
export function recurringTotals(
  items: { quantity: number; unitPrice: number; taxRate?: number }[],
  discountType?: string | null,
  discountValue?: number | null,
) {
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const tax = items.reduce(
    (s, i) => s + i.quantity * i.unitPrice * ((i.taxRate ?? 0) / 100),
    0,
  );
  const discount =
    discountType === "percentage"
      ? subtotal * ((discountValue ?? 0) / 100)
      : discountType === "fixed"
        ? (discountValue ?? 0)
        : 0;
  return {
    subtotal,
    tax,
    discount,
    total: Math.max(0, subtotal + tax - discount),
  };
}

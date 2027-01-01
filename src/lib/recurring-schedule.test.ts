import { describe, expect, it } from "vitest";
import {
  advancePast,
  computeNextRunDate,
  recurringTotals,
} from "./recurring-schedule";
const iso = (d: Date) => d.toISOString().slice(0, 10);
describe("recurring schedule", () => {
  it("frequencies", () => {
    const s = new Date("2027-01-01T09:00:00Z");
    expect(iso(computeNextRunDate(s, "weekly"))).toBe("2027-01-08");
    expect(iso(computeNextRunDate(s, "monthly"))).toBe("2027-02-01");
    expect(iso(computeNextRunDate(s, "quarterly"))).toBe("2027-04-01");
    expect(iso(computeNextRunDate(s, "yearly"))).toBe("2028-01-01");
    expect(iso(computeNextRunDate(s, "monthly", 2))).toBe("2027-03-01");
  });
  it("clamps month end", () => {
    expect(
      iso(computeNextRunDate(new Date("2027-01-31T00:00:00Z"), "monthly")),
    ).toBe("2027-02-28");
    expect(
      iso(computeNextRunDate(new Date("2028-02-29T00:00:00Z"), "yearly")),
    ).toBe("2029-02-28");
  });
  it("advances past now", () => {
    expect(
      iso(
        advancePast(
          new Date("2026-11-01T00:00:00Z"),
          "monthly",
          1,
          new Date("2027-01-01T00:00:00Z"),
        ),
      ),
    ).toBe("2027-02-01");
  });
  it("totals", () => {
    expect(
      recurringTotals(
        [{ quantity: 2, unitPrice: 100, taxRate: 25 }],
        "percentage",
        10,
      ),
    ).toEqual({ subtotal: 200, tax: 50, discount: 20, total: 230 });
  });
});

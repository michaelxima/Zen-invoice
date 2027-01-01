"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Button } from "@/components/recurring-ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/recurring-ui";
import { Input } from "@/components/recurring-ui";
import { Label } from "@/components/recurring-ui";
import { CURRENCIES, formatCurrency } from "@/lib/currencies";
import {
  computeNextRunDate,
  recurringTotals,
  type RecurringFrequency,
} from "@/lib/recurring-schedule";
import {
  createRecurringInvoice,
  deleteRecurringInvoice,
  generateRecurringInvoiceNow,
  getRecurringInvoices,
  processDueRecurringInvoices,
  setRecurringStatus,
  updateRecurringInvoice,
  type RecurringInvoiceRow,
} from "@/lib/actions/recurring";
import { getClients } from "@/lib/actions/clients";
type Client = { id: string; name: string };
const today = () => new Date().toISOString().slice(0, 10);
const blank = {
  name: "",
  clientId: "",
  frequency: "monthly" as RecurringFrequency,
  intervalCount: 1,
  startDate: today(),
  nextRunDate: today(),
  endDate: "",
  currency: "SEK",
  language: "en",
  paymentTermsDays: 14,
  taxRate: 25,
  discountRate: 0,
  notes: "",
  description: "",
  quantity: 1,
  unitPrice: 0,
};
export default function RecurringPage() {
  const [rows, setRows] = useState<RecurringInvoiceRow[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      await processDueRecurringInvoices();
    } catch {}
    const [r, c] = await Promise.all([getRecurringInvoices(), getClients()]);
    setRows(r);
    setClients(c as Client[]);
    setForm((f) => ({ ...f, clientId: f.clientId || (c[0]?.id ?? "") }));
  }, []);
  useEffect(() => {
    load().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [load]);
  const set = (k: string, v: string | number) =>
    setForm((f) => ({ ...f, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const input = {
        name: form.name,
        clientId: form.clientId,
        frequency: form.frequency,
        intervalCount: Number(form.intervalCount),
        startDate: form.startDate,
        nextRunDate: form.nextRunDate,
        endDate: form.endDate || null,
        currency: form.currency,
        language: form.language,
        paymentTermsDays: Number(form.paymentTermsDays),
        taxRate: Number(form.taxRate),
        discountRate: Number(form.discountRate),
        notes: form.notes,
        items: [
          {
            description: form.description,
            quantity: Number(form.quantity),
            unitPrice: Number(form.unitPrice),
          },
        ],
      };
      if (editing) {
        await updateRecurringInvoice(editing, input);
        setMsg("Recurring invoice updated. Next run: " + form.nextRunDate);
      } else {
        await createRecurringInvoice(input);
        setMsg("Recurring invoice created. Next run: " + form.nextRunDate);
      }
      setEditing(null);
      setForm({ ...blank, clientId: form.clientId, currency: form.currency });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  function edit(r: RecurringInvoiceRow) {
    setEditing(r.id);
    const item = r.items[0] || { description: "", quantity: 1, unitPrice: 0 };
    setForm({
      name: r.name,
      clientId: r.clientId || "",
      frequency: (r.frequency as RecurringFrequency) || "monthly",
      intervalCount: r.intervalCount,
      startDate: r.startDate.slice(0, 10),
      nextRunDate: r.nextRunDate.slice(0, 10),
      endDate: r.endDate ? r.endDate.slice(0, 10) : "",
      currency: r.currency,
      language: r.language,
      paymentTermsDays: r.paymentTermsDays,
      taxRate: Number(r.taxRate) || 0,
      discountRate: Number(r.discountRate) || 0,
      notes: r.notes || "",
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setError("");
    try {
      await fn();
      setMsg(ok);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  const previewNext = form.nextRunDate
    ? computeNextRunDate(
        new Date(form.nextRunDate + "T00:00:00Z"),
        form.frequency,
        Number(form.intervalCount) || 1,
      )
        .toISOString()
        .slice(0, 10)
    : "";
  const sel =
    "flex h-10 w-full rounded-md border border-slate-700 bg-slate-900 text-slate-100 px-3 py-2 text-sm";
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex"><Sidebar currentPath="/recurring" /><main className="flex-1 md:ml-64 p-6 md:p-10 max-w-7xl mx-auto w-full">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Recurring Invoices</h1>
          <p className="text-slate-400">
            Create schedules that generate draft invoices automatically when
            due. Due schedules are processed when you open this page and via the
            daily cron endpoint.
          </p>
        </div>
        {msg && (
          <p className="rounded-md bg-green-50 p-3 text-green-800">{msg}</p>
        )}
        {error && (
          <p className="rounded-md bg-red-50 p-3 text-red-800">{error}</p>
        )}
        <Card>
          <CardHeader>
            <CardTitle>
              {editing ? "Edit recurring invoice" : "New recurring invoice"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="name">Schedule name</Label>
                <Input
                  id="name"
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Monthly retainer"
                />
              </div>
              <div>
                <Label htmlFor="client">Client</Label>
                <select
                  id="client"
                  className={sel}
                  required
                  value={form.clientId}
                  onChange={(e) => set("clientId", e.target.value)}
                >
                  <option value="">Select client</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {!clients.length && (
                  <p className="text-sm text-slate-400">
                    No clients yet.{" "}
                    <Link className="underline" href="/clients">
                      Add a client first
                    </Link>
                    .
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="frequency">Frequency</Label>
                <select
                  id="frequency"
                  className={sel}
                  value={form.frequency}
                  onChange={(e) => set("frequency", e.target.value)}
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <Label>Every (interval)</Label>
                <Input
                  type="number"
                  min="1"
                  max="52"
                  value={form.intervalCount}
                  onChange={(e) => set("intervalCount", e.target.value)}
                />
              </div>
              <div>
                <Label>Start date</Label>
                <Input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => set("startDate", e.target.value)}
                />
              </div>
              <div>
                <Label>Next run date</Label>
                <Input
                  type="date"
                  required
                  value={form.nextRunDate}
                  onChange={(e) => set("nextRunDate", e.target.value)}
                />
                <p className="text-xs text-slate-400">
                  Following run: {previewNext}
                </p>
              </div>
              <div>
                <Label>End date (optional)</Label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => set("endDate", e.target.value)}
                />
              </div>
              <div>
                <Label>Currency</Label>
                <select
                  className={sel}
                  value={form.currency}
                  onChange={(e) => set("currency", e.target.value)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Invoice language</Label>
                <select
                  className={sel}
                  value={form.language}
                  onChange={(e) => set("language", e.target.value)}
                >
                  {[
                    ["en", "English"],
                    ["sv", "Svenska"],
                    ["nb", "Norsk"],
                    ["da", "Dansk"],
                    ["fi", "Suomi"],
                    ["de", "Deutsch"],
                    ["fr", "Français"],
                    ["es", "Español"],
                    ["it", "Italiano"],
                    ["nl", "Nederlands"],
                    ["pl", "Polski"],
                    ["pt", "Português"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <Label>Line item description</Label>
                <Input
                  required
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Consulting services"
                />
              </div>
              <div>
                <Label>Quantity</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.quantity}
                  onChange={(e) => set("quantity", e.target.value)}
                />
              </div>
              <div>
                <Label>Unit price</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.unitPrice}
                  onChange={(e) => set("unitPrice", e.target.value)}
                />
              </div>
              <div>
                <Label>Tax rate %</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={form.taxRate}
                  onChange={(e) => set("taxRate", e.target.value)}
                />
              </div>
              <div>
                <Label>Discount %</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={form.discountRate}
                  onChange={(e) => set("discountRate", e.target.value)}
                />
              </div>
              <div>
                <Label>Payment terms (days)</Label>
                <Input
                  type="number"
                  min="0"
                  max="365"
                  value={form.paymentTermsDays}
                  onChange={(e) => set("paymentTermsDays", e.target.value)}
                />
              </div>
              <div className="md:col-span-3">
                <Label>Notes</Label>
                <Input
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </div>
              <div className="flex gap-2 md:col-span-3">
                <Button type="submit" disabled={busy || !clients.length}>
                  {editing ? "Save changes" : "Create recurring invoice"}
                </Button>
                {editing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditing(null);
                      setForm(blank);
                    }}
                  >
                    Cancel edit
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="space-y-4">
          {rows.length === 0 && (
            <Card>
              <CardContent className="p-6 text-slate-400">
                No recurring invoices yet. Create your first schedule above.
              </CardContent>
            </Card>
          )}
          {rows.map((r) => {
            const total = recurringTotals(
              r.items.map((i) => ({ ...i, taxRate: Number(r.taxRate) || 0 })),
              "percentage",
              Number(r.discountRate) || 0,
            ).total;
            const client = clients.find((c) => c.id === r.clientId);
            return (
              <Card key={r.id}>
                <CardContent className="flex flex-wrap items-center gap-4 p-5">
                  <div className="min-w-56 flex-1">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-slate-400">
                      {client?.name || "Client"} · {r.frequency}
                      {r.intervalCount > 1
                        ? " × " + r.intervalCount
                        : ""} · {formatCurrency(total, r.currency)}
                    </p>
                    <p className="text-sm">
                      Status: <strong>{r.status}</strong> · Next run:{" "}
                      <strong>{r.nextRunDate.slice(0, 10)}</strong>
                      {r.endDate ? " · Ends " + r.endDate.slice(0, 10) : ""} ·
                      Generated: {r.generatedCount}
                    </p>
                    {r.lastInvoiceId && (
                      <Link
                        className="text-sm underline"
                        href={"/invoices/" + r.lastInvoiceId}
                      >
                        View last generated invoice
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => edit(r)}
                    >
                      Edit
                    </Button>
                    {r.status === "active" ? (
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          act(
                            () => setRecurringStatus(r.id, "paused"),
                            "Paused " + r.name,
                          )
                        }
                      >
                        Pause
                      </Button>
                    ) : r.status === "paused" ? (
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          act(
                            () => setRecurringStatus(r.id, "active"),
                            "Resumed " + r.name,
                          )
                        }
                      >
                        Resume
                      </Button>
                    ) : null}
                    <Button
                      disabled={busy || r.status === "ended"}
                      onClick={() =>
                        act(
                          () => generateRecurringInvoiceNow(r.id),
                          "Draft invoice generated for " + r.name,
                        )
                      }
                    >
                      Generate now
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm("Delete this recurring schedule?"))
                          act(
                            () => deleteRecurringInvoice(r.id),
                            "Deleted " + r.name,
                          );
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </main></div>
  );
}

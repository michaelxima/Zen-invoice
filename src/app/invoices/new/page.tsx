"use client"; import { INVOICE_LANGUAGES, getInvoiceLabels } from "@/lib/invoice-i18n"; import { COUNTRIES, CURRENCIES, countryInfo, formatCurrency, currencySymbol } from "@/lib/currencies";

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { PDFViewer, PDFDownloadLink } from "@react-pdf/renderer";
import { InvoicePdfDocument } from "@/components/pdf/InvoicePdfDocument";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Download, 
  Save, 
  Eye, 
  Sparkles,
  FileText,
  DollarSign,
  Users,
  CheckCircle2
} from "lucide-react";
import { getClients } from "@/lib/actions/clients";
import { createInvoice } from "@/lib/actions/invoices";
import { getBusinessSettings } from "@/lib/actions/settings";
import { calculateInvoiceTotals } from "@/lib/calculator"; import { INVOICE_TEMPLATES, INVOICE_TEMPLATE_CATEGORIES, getInvoiceTemplate, withTemplateMarker } from "@/lib/invoice-templates";
import { ClientDto } from "@/lib/types/dto";

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD", "CNY", "INR", "SEK", "NOK", "DKK", "ISK", "PLN", "HKD", "SGD", "KRW", "MXN", "BRL", "ZAR", "AED", "TRY", "CZK", "HUF"] as const;
type InvoiceCurrency = typeof SUPPORTED_CURRENCIES[number];
const isInvoiceCurrency = (value: string): value is InvoiceCurrency => SUPPORTED_CURRENCIES.includes(value as InvoiceCurrency);

export default function NewInvoicePage() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [availableClients, setAvailableClients] = useState<ClientDto[]>([]);
  const [saving, setSaving] = useState(false);
  const templateInitialized = useRef(false);

  useEffect(() => {
    setIsClient(true);
    const hasAIPrefill = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("from") === "ai" && Boolean(sessionStorage.getItem("ai_prefill"));
    async function load() {
      try {
        const [clients, settings] = await Promise.all([getClients(), getBusinessSettings()]);
        setAvailableClients(clients);
        setBusinessName((current) => current || settings.name);
        setBusinessEmail((current) => current || settings.email);
        setBusinessAddress((current) => current || settings.address); setBusinessTaxId((current) => current || settings.taxId || "");
        if (!hasAIPrefill && isInvoiceCurrency(settings.currency)) setCurrency(settings.currency);
      } catch (error) {
        console.error("Failed to load invoice defaults:", error);
      }
    }
    load();

    // Prefill from AI generator if redirected with ?from=ai
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get("from") === "ai") {
      const raw = sessionStorage.getItem("ai_prefill");
      if (raw) {
        try {
          const d = JSON.parse(raw);
          if (d.invoiceNumber) setInvoiceNumber(d.invoiceNumber);
          if (d.clientName)   setClientName(d.clientName);
          if (d.clientEmail)  setClientEmail(d.clientEmail);
          if (d.clientAddress) setClientAddress(d.clientAddress);
          if (d.businessName)  setBusinessName(d.businessName);
          if (d.businessEmail) setBusinessEmail(d.businessEmail);
          if (d.businessAddress) setBusinessAddress(d.businessAddress);
          if (d.issueDate)    setIssueDate(d.issueDate);
          if (d.dueDate)      setDueDate(d.dueDate);
          if (d.currency && isInvoiceCurrency(d.currency)) setCurrency(d.currency);
          if (d.notes)        setNotes(d.notes);
          if (d.taxRate != null) setTaxRate(d.taxRate);
          if (d.discountRate != null) setDiscountRate(d.discountRate);
          if (d.items && d.items.length > 0) {
            setItems(d.items.map((item: { description: string; quantity: number; unitPrice: number }, i: number) => ({
              id: String(i + 1),
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
            })));
          }
          sessionStorage.removeItem("ai_prefill");
        } catch (e) { /* ignore malformed prefill */ }
      }
    }
  }, []);

  const [invoiceNumber, setInvoiceNumber] = useState(`INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  
  const defaultDueDate = new Date();
  defaultDueDate.setDate(defaultDueDate.getDate() + 14);
  const [dueDate, setDueDate] = useState(defaultDueDate.toISOString().split("T")[0]);

  const [currency, setCurrency] = useState<InvoiceCurrency>("USD"); const [country, setCountry] = useState(""); const [taxLabel, setTaxLabel] = useState("");
  const status = "Draft" as const; const [invoiceLanguage, setInvoiceLanguage] = useState("en"); const [invoiceNote, setInvoiceNote] = useState(""); const L = getInvoiceLabels(invoiceLanguage); const noteLen = invoiceNote.trim().length; const noteInvalid = noteLen > 0 && (noteLen < 200 || noteLen > 300);

  const [selectedClientId, setSelectedClientId] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientAddress, setClientAddress] = useState("");

  const [businessName, setBusinessName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [businessAddress, setBusinessAddress] = useState(""); const [businessTaxId, setBusinessTaxId] = useState("");

  const [items, setItems] = useState<LineItem[]>([
    { id: "1", description: "", quantity: 1, unitPrice: 0 },
  ]);

  const [template, setTemplate] = useState("default");

  useEffect(() => {
    if (!templateInitialized.current) {
      templateInitialized.current = true;
      return;
    }
    if (template.startsWith("finance")) {
      setItems([
        { id: "1", description: "Accounting Consultation", quantity: 2, unitPrice: 150 },
        { id: "2", description: "Financial Reporting", quantity: 1, unitPrice: 500 },
      ]);
      setNotes("Payment due within 30 days. Late fees may apply.");
      setTaxRate(25);
    } else if (template.startsWith("law")) {
      setItems([
        { id: "1", description: "Legal Advisory Session", quantity: 3, unitPrice: 250 },
        { id: "2", description: "Contract Drafting", quantity: 1, unitPrice: 800 },
      ]);
      setNotes("Confidential. Please remit payment within 15 days.");
      setTaxRate(25);
    } else if (template.startsWith("consulting")) {
      setItems([
        { id: "1", description: "Strategy Workshop", quantity: 1, unitPrice: 1200 },
        { id: "2", description: "Implementation Support", quantity: 10, unitPrice: 95 },
      ]);
      setNotes("Thank you for your business!");
      setTaxRate(20);
    } else {
      setItems([{ id: "1", description: "", quantity: 1, unitPrice: 0 }]);
      setNotes("");
      setTaxRate(0);
    }
  }, [template]);

  const [taxRate, setTaxRate] = useState(0);
  const [discountRate, setDiscountRate] = useState(0);
  const [notes, setNotes] = useState("");

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    const found = availableClients.find((c) => c.id === clientId);
    if (found) {
      setClientName(found.name);
      setClientEmail(found.email);
      setClientAddress(found.address || "");
      if (found.currency && isInvoiceCurrency(found.currency)) setCurrency(found.currency);
    }
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      { id: Date.now().toString(), description: "", quantity: 1, unitPrice: 100 }
    ]);
  };

  const handleUpdateItem = (id: string, field: keyof LineItem, value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleRemoveItem = (id: string) => {
    if (items.length === 1) return;
    setItems(items.filter(item => item.id !== id));
  };

  const getSymbol = (curr: string) => {
    switch (curr) {
      case "EUR": return "€";
      case "GBP": return "£";
      case "JPY": return "¥";
      case "NOK":
      case "SEK":
      case "DKK": return "kr";
      default: return "$";
    }
  };

  const symbol = currencySymbol(currency);

  const totals = calculateInvoiceTotals(items, Number(taxRate), Number(discountRate), currency);
  const { subtotal, discountAmount, taxAmount, total } = totals;

  const pdfProps = {
    invoiceNumber,
    issueDate,
    dueDate,
    currency,
    businessName,
    businessEmail,
    businessAddress, businessTaxId,
    clientName,
    clientEmail,
    clientAddress,
    items,
    taxRate: Number(taxRate),
    discountRate: Number(discountRate), language: invoiceLanguage, notes: [notes, invoiceNote.trim()].filter(Boolean).join(" / ")
  };

  const handleSaveInvoice = async () => {
    if (noteInvalid) { alert("Note must be empty or 200–300 characters."); return; } if (!clientName || !clientEmail) {
      alert("Please provide client name and email.");
      return;
    }

    setSaving(true);
    try {
      let clientId = selectedClientId;
      if (!clientId) {
        const { createClient } = await import("@/lib/actions/clients");
        const newClient = await createClient({
          name: clientName,
          email: clientEmail,
          address: clientAddress,
          currency,
        });
        clientId = newClient.id;
      }

      await createInvoice({
        invoiceNumber,
        clientId,
        clientName,
        clientEmail,
        clientAddress,
        businessName,
        businessEmail,
        businessAddress,
        issueDate,
        dueDate,
        currency,
        status,
        items,
        taxRate: Number(taxRate),
        discountRate: Number(discountRate), language: invoiceLanguage, notes: withTemplateMarker([notes, invoiceNote.trim()].filter(Boolean).join(" / "), template) + " [zen-lang:" + invoiceLanguage + "]",
      } as any);

      router.push("/invoices");
    } catch (err) {
      console.error("Failed to save invoice:", err);
      alert(err instanceof Error ? err.message : "Failed to save invoice. Please check all fields.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar currentPath="/invoices" />

      <main className="flex-1 md:ml-64 p-4 md:p-8 flex flex-col h-screen overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <Link 
              href="/invoices"
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>{L.create}</span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {invoiceNumber}
                </span>
              </h1>
              <p className="text-xs text-slate-400">Real-time editor and PDF preview · {getInvoiceTemplate(template).name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isClient && (
              <PDFDownloadLink
                document={<InvoicePdfDocument {...pdfProps} templateId={template} />}
                fileName={`${invoiceNumber}.pdf`}
                className="flex items-center gap-2 py-2 px-3.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-semibold transition-colors"
              >
                {/* @ts-ignore */}
                {({ loading }) => (
                  <>
                    <Download size={15} />
                    <span>{loading ? "Preparing PDF..." : "Download PDF"}</span>
                  </>
                )}
              </PDFDownloadLink>
            )}

            <button 
              onClick={handleSaveInvoice}
              disabled={saving}
              className="flex items-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all hover:scale-[1.02]"
            >
              <Save size={15} />
                  <span>{saving ? "Saving to Database..." : "Save Draft"}</span>
            </button>
          </div>
        </div>

        {/* Split Screen Container */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4 overflow-hidden">
          
          {/* Left Panel: Invoice Form */}
          <div className="lg:col-span-6 xl:col-span-7 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 overflow-y-auto space-y-6">
            
            {/* Template Gallery */}
            <div id="pick-a-design" className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 mb-3 scroll-mt-6">
              <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-3">Pick a template · {INVOICE_TEMPLATES.length} designs</label><div className="text-[10px] text-slate-400 mb-3" data-testid="template-counts">{INVOICE_TEMPLATE_CATEGORIES.map((c) => c.label + ": " + INVOICE_TEMPLATES.filter((t) => t.category === c.id).length).join(" · ")}</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ...INVOICE_TEMPLATES,
                   
                   
                   
                ].map(t => (
                  <button key={t.id} aria-pressed={template === t.id} data-template-id={t.id} data-template-category={t.category} style={{ background: t.palette.bg, color: t.palette.ink, borderColor: template === t.id ? t.palette.accent : t.palette.border, borderTopWidth: t.layout === "band" ? 6 : undefined, borderLeftWidth: t.layout === "sidebar" ? 6 : undefined }} onClick={()=>{ setTemplate(t.id); setNotes(t.notes); }} className={`p-3 rounded-xl border text-left transition ${template===t.id ? 'bg-indigo-600/20 border-indigo-500/50' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}`}>
                    <div className="text-xs font-semibold">{t.name}{t.premium ? " ★" : ""}</div>
                    <div className="text-[10px] mt-0.5" style={{ color: t.palette.muted }}>{t.category} · {t.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Metadata & Currency */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Invoice #</label>
                <input 
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">{L.language}</label><select aria-label="Invoice language" value={invoiceLanguage} onChange={(e) => setInvoiceLanguage(e.target.value)} className="w-full bg-[#12121a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white mb-4">{INVOICE_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select><label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as InvoiceCurrency)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-indigo-500"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="AUD">AUD ($)</option>
                  <option value="JPY">JPY (¥)</option>
                  <option value="NOK">NOK (kr)</option>
                  <option value="SEK">SEK (kr)</option>
                  <option value="DKK">DKK (kr)</option><option value="CHF">CHF - Swiss Franc</option><option value="NZD">NZD - New Zealand Dollar</option><option value="CNY">CNY - Chinese Yuan</option><option value="INR">INR - Indian Rupee</option><option value="ISK">ISK - Icelandic Krona</option><option value="PLN">PLN - Polish Zloty</option><option value="HKD">HKD - Hong Kong Dollar</option><option value="SGD">SGD - Singapore Dollar</option><option value="KRW">KRW - South Korean Won</option><option value="MXN">MXN - Mexican Peso</option><option value="BRL">BRL - Brazilian Real</option><option value="ZAR">ZAR - South African Rand</option><option value="AED">AED - UAE Dirham</option><option value="TRY">TRY - Turkish Lira</option><option value="CZK">CZK - Czech Koruna</option><option value="HUF">HUF - Hungarian Forint</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Issue Date</label>
                <input 
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Due Date</label>
                <input 
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Client Selector Quick-Fill */}
            {availableClients.length > 0 && (
              <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-indigo-300 font-medium">
                  <Users size={15} />
                  <span>Choose Existing Client:</span>
                </div>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="bg-slate-900 border border-indigo-500/30 rounded-lg px-3 py-1 text-xs text-white focus:outline-hidden"
                >
                  <option value="">-- Or enter custom client --</option>
                  {availableClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Client & Business Info Split */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block mb-1">Client Details (Billed To)</span>
                <input 
                  type="text" 
                  placeholder="Client Name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-medium"
                />
                <input 
                  type="email" 
                  placeholder="Client Email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300"
                />
                <input 
                  type="text" 
                  placeholder="Client Address"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Your Business (Billed From)</span>
                <input 
                  type="text" 
                  placeholder="Business Name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-medium"
                />
                <input 
                  type="email" 
                  placeholder="Business Email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300"
                />
                <input 
                  type="text" 
                  placeholder="Business Address"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300"
                />
              </div>
            </div>

            {/* Dynamic Line Items Editor */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Line Items</h3>
                <button 
                  onClick={handleAddItem}
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                >
                  <Plus size={14} /> Add Item
                </button>
              </div>

              <div className="space-y-2">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <input 
                      type="text"
                      placeholder="Item description"
                      value={item.description}
                      onChange={(e) => handleUpdateItem(item.id, "description", e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <input 
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => handleUpdateItem(item.id, "quantity", Number(e.target.value))}
                      className="w-16 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-center text-white"
                    />
                    <div className="relative w-24">
                      <span className="absolute left-2.5 top-1.5 text-xs text-slate-500">{symbol}</span>
                      <input 
                        type="number"
                        min="0"
                        step={currency === "JPY" ? "1" : "0.01"}
                        placeholder="Price"
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateItem(item.id, "unitPrice", Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-6 pr-2 py-1.5 text-xs text-white"
                      />
                    </div>
                    <span className="w-20 text-right text-xs font-mono font-bold text-white">
                      {formatCurrency(item.quantity * item.unitPrice, currency)}
                    </span>
                    <button 
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-4"><label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Country{taxLabel ? ` (${taxLabel})` : ""}</label><select aria-label="Country" value={country} onChange={(e) => { setCountry(e.target.value); const info = countryInfo(e.target.value); if (info) { setCurrency(info.currency as InvoiceCurrency); setInvoiceLanguage(info.language); setTaxLabel(info.taxLabel); } }} className="w-full bg-[#12121a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white"><option value="">Select country</option>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.currency})</option>)}</select></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div><label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">{L.language}</label><select aria-label={L.language} value={invoiceLanguage} onChange={(e)=>setInvoiceLanguage(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white">{INVOICE_LANGUAGES.map((l)=>(<option key={l.code} value={l.code}>{l.name}</option>))}</select></div><div><label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">{L.note} (200–300)</label><textarea aria-label={L.note} rows={3} maxLength={300} value={invoiceNote} onChange={(e)=>setInvoiceNote(e.target.value)} placeholder="Optional — leave empty to hide" className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300" /><div className={noteInvalid?"text-xs text-red-400":"text-xs text-slate-500"}>{noteLen}/300 {L.characters}{noteInvalid?" — 0 or 200–300":""}</div></div></div>{/* Calculations & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">{L.notes}</label>
                <textarea 
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 focus:border-indigo-500"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>{L.subtotal}:</span>
                  <span className="font-mono font-semibold text-white">{formatCurrency(subtotal, currency)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Discount (%):</span>
                  <input 
                    type="number"
                    min="0"
                    max="100"
                    value={discountRate}
                    onChange={(e) => setDiscountRate(Number(e.target.value))}
                    className="w-16 bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-xs text-right text-white"
                  />
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Tax (%):</span>
                  <input 
                    type="number"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-16 bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-xs text-right text-white"
                  />
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-sm text-white">
                  <span>Total Amount:</span>
                  <span className="text-indigo-400 font-mono">{formatCurrency(total, currency)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Live PDF Canvas Preview */}
          <div className="lg:col-span-6 xl:col-span-5 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex flex-col h-full overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 shrink-0">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Eye size={15} className="text-indigo-400" /> Live Real-Time PDF Canvas
              </span>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md font-mono">
                Real-Time Render
              </span>
            </div>

            <div className="flex-1 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
              {isClient ? (
                <PDFViewer width="100%" height="100%" className="border-0 rounded-xl">
                  <InvoicePdfDocument {...pdfProps} templateId={template} />
                </PDFViewer>
              ) : (
                <div className="text-xs text-slate-500 animate-pulse">Initializing Live Canvas Preview...</div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

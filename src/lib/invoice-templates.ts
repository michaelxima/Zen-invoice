export type InvoiceTemplateCategory = "blank" | "finance" | "law" | "consulting";
export type InvoiceTemplateLayout = "classic" | "band" | "sidebar" | "minimal" | "ledger";

export interface InvoiceTemplate {
  id: string;
  category: InvoiceTemplateCategory;
  name: string;
  description: string;
  notes: string;
  premium: boolean;
  layout: InvoiceTemplateLayout;
  fontFamily: "Helvetica" | "Times-Roman" | "Courier";
  palette: { bg: string; surface: string; ink: string; accent: string; muted: string; border: string };
}

export const INVOICE_TEMPLATE_CATEGORIES: { id: InvoiceTemplateCategory; label: string }[] = [
  { id: "blank", label: "Blank" },
  { id: "finance", label: "Finance" },
  { id: "law", label: "Law" },
  { id: "consulting", label: "Consulting" },
];

type P = InvoiceTemplate["palette"];
const t = (id: string, category: InvoiceTemplateCategory, name: string, description: string, notes: string, layout: InvoiceTemplateLayout, fontFamily: InvoiceTemplate["fontFamily"], palette: P, premium = true): InvoiceTemplate => ({ id, category, name, description, notes, layout, fontFamily, palette, premium });

const financeNotes = "Payment due within 14 days. Please reference the invoice number. Late payments may incur interest.";
const lawNotes = "Professional services rendered. Payment due within 30 days. Privileged & confidential.";
const consultingNotes = "Thank you for your business. Payment due within 14 days.";

export const INVOICE_TEMPLATES: InvoiceTemplate[] = [
  t("default", "blank", "Blank", "Start from scratch", "", "classic", "Helvetica", { bg: "#ffffff", surface: "#f9fafb", ink: "#111827", accent: "#111827", muted: "#6b7280", border: "#e5e7eb" }, false),
  t("finance", "finance", "Finance", "Net-14 terms, interest note", financeNotes, "classic", "Helvetica", { bg: "#ffffff", surface: "#ecfdf5", ink: "#064e3b", accent: "#059669", muted: "#52796f", border: "#a7f3d0" }, false),
  t("law", "law", "Law", "Net-30, confidential", lawNotes, "classic", "Times-Roman", { bg: "#ffffff", surface: "#eff6ff", ink: "#172554", accent: "#1d4ed8", muted: "#64748b", border: "#bfdbfe" }, false),
  t("consulting", "consulting", "Consulting", "Net-14, friendly note", consultingNotes, "classic", "Helvetica", { bg: "#ffffff", surface: "#f5f3ff", ink: "#2e1065", accent: "#7c3aed", muted: "#6d6a8a", border: "#ddd6fe" }, false),
  t("blank-beige-atelier", "blank", "Beige Atelier", "Warm beige, soft premium minimal", "", "minimal", "Helvetica", { bg: "#f7f0e3", surface: "#efe3cf", ink: "#433422", accent: "#b07d4f", muted: "#8a7358", border: "#ddc9a8" }),
  t("blank-sharp-khaki", "blank", "Sharp Khaki Edge", "Sharp khaki band, crisp edges", "", "band", "Helvetica", { bg: "#f4f4ec", surface: "#e3e4d2", ink: "#2f3320", accent: "#6b7245", muted: "#777a63", border: "#c9ccb0" }),
  t("blank-old-paper", "blank", "Old Paper Archive", "Aged paper, typewriter ledger", "", "ledger", "Courier", { bg: "#f3e9d2", surface: "#eadfc4", ink: "#4a3a22", accent: "#8a6d3b", muted: "#8d7c5c", border: "#d6c49a" }),
  t("blank-ivory-grid", "blank", "Ivory Grid Premium", "Ivory sidebar, quiet luxury", "", "sidebar", "Times-Roman", { bg: "#fffff8", surface: "#f3efe4", ink: "#26241d", accent: "#a08c5a", muted: "#7d7767", border: "#e3dcc8" }),
  t("blank-charcoal-silk", "blank", "Charcoal Silk", "Dark charcoal band, silk contrast", "", "band", "Helvetica", { bg: "#fafafa", surface: "#ececec", ink: "#18181b", accent: "#27272a", muted: "#71717a", border: "#d4d4d8" }),
  t("finance-beige-ledger", "finance", "Beige Ledger Pro", "Beige ledger, tabular calm", financeNotes, "ledger", "Helvetica", { bg: "#f8f1e5", surface: "#efe2cc", ink: "#3d2f1c", accent: "#9a6b2f", muted: "#857154", border: "#dec9a3" }),
  t("finance-sharp-khaki", "finance", "Sharp Khaki Capital", "Khaki capital band, decisive", financeNotes, "band", "Helvetica", { bg: "#f2f3e8", surface: "#dde0c8", ink: "#262b18", accent: "#59652f", muted: "#6f7458", border: "#c2c7a3" }),
  t("finance-old-paper", "finance", "Old Paper Treasury", "Treasury paper, serif heritage", financeNotes, "classic", "Times-Roman", { bg: "#f5ecd7", surface: "#ecdfc2", ink: "#42331d", accent: "#7c5a24", muted: "#87765a", border: "#d8c69c" }),
  t("finance-midnight-gold", "finance", "Midnight Gold", "Midnight sidebar, gold accent", financeNotes, "sidebar", "Helvetica", { bg: "#fbfaf7", surface: "#eef0f4", ink: "#101828", accent: "#b9975b", muted: "#667085", border: "#d8dce6" }),
  t("finance-emerald-statement", "finance", "Emerald Statement", "Emerald statement, premium depth", financeNotes, "minimal", "Helvetica", { bg: "#f4fbf7", surface: "#dcf2e5", ink: "#06392a", accent: "#047857", muted: "#4d7a68", border: "#a9dcc2" }),
  t("law-beige-counsel", "law", "Beige Counsel", "Beige counsel, composed serif", lawNotes, "classic", "Times-Roman", { bg: "#f8f2e7", surface: "#f0e4cf", ink: "#3a2d1d", accent: "#8f6a3d", muted: "#83735d", border: "#ddcba9" }),
  t("law-sharp-khaki", "law", "Sharp Khaki Brief", "Khaki brief band, sharp argument", lawNotes, "band", "Helvetica", { bg: "#f3f4ea", surface: "#e0e2cd", ink: "#2c301d", accent: "#626b3a", muted: "#73775e", border: "#c6caa8" }),
  t("law-old-paper", "law", "Old Paper Chambers", "Chambers paper, archival serif", lawNotes, "ledger", "Times-Roman", { bg: "#f4ead3", surface: "#ebdcbb", ink: "#46371f", accent: "#7a5a2e", muted: "#8a795c", border: "#d7c298" }),
  t("law-burgundy-seal", "law", "Burgundy Seal", "Burgundy seal sidebar, formal", lawNotes, "sidebar", "Times-Roman", { bg: "#fdf9f7", surface: "#f6e8e6", ink: "#3d1420", accent: "#7f1d2d", muted: "#7c6268", border: "#e5c7cb" }),
  t("law-slate-verdict", "law", "Slate Verdict", "Slate minimal, verdict clarity", lawNotes, "minimal", "Helvetica", { bg: "#f8fafc", surface: "#e8eef4", ink: "#16202e", accent: "#334155", muted: "#64748b", border: "#cbd5e1" }),
  t("consulting-beige-studio", "consulting", "Beige Strategy Studio", "Beige studio sidebar, warm strategy", consultingNotes, "sidebar", "Helvetica", { bg: "#f9f3e8", surface: "#f1e5d0", ink: "#40321f", accent: "#b07d4f", muted: "#8b7960", border: "#e0cdaa" }),
  t("consulting-sharp-khaki", "consulting", "Sharp Khaki Sprint", "Khaki sprint band, energetic", consultingNotes, "band", "Helvetica", { bg: "#f4f5eb", surface: "#e1e4cb", ink: "#2b301b", accent: "#68743a", muted: "#757a5d", border: "#c8cda9" }),
  t("consulting-old-paper", "consulting", "Old Paper Advisory", "Advisory paper, trusted serif", consultingNotes, "classic", "Times-Roman", { bg: "#f6edd9", surface: "#eee0c3", ink: "#443620", accent: "#8a6a35", muted: "#8b7a5d", border: "#dac69e" }),
  t("consulting-cobalt-boardroom", "consulting", "Cobalt Boardroom", "Cobalt boardroom, executive minimal", consultingNotes, "minimal", "Helvetica", { bg: "#f7f9ff", surface: "#e3ebff", ink: "#12245c", accent: "#2451d3", muted: "#5f6f95", border: "#bfd0f5" }),
  t("consulting-terracotta", "consulting", "Terracotta Insight", "Terracotta ledger, human insight", consultingNotes, "ledger", "Helvetica", { bg: "#fdf4ec", surface: "#f8e2d2", ink: "#472415", accent: "#b9552f", muted: "#8f6a58", border: "#ecc7ae" }),
];

export function getInvoiceTemplate(id?: string | null): InvoiceTemplate {
  return INVOICE_TEMPLATES.find((tpl) => tpl.id === id) ?? INVOICE_TEMPLATES[0];
}

const MARKER = /\[zen-template:([a-z0-9-]+)\]/i;
export function stripTemplateMarker(notes?: string | null): string {
  return (notes ?? "").replace(MARKER, "").trimEnd();
}
export function withTemplateMarker(notes: string, templateId: string): string {
  const clean = stripTemplateMarker(notes).trimEnd();
  return clean ? clean + "\n\n[zen-template:" + templateId + "]" : "[zen-template:" + templateId + "]";
}
export function templateIdFromNotes(notes?: string | null): string | undefined {
  return notes?.match(MARKER)?.[1];
}
INVOICE_TEMPLATES.push(t("blank-svensk-faktura","blank","Svensk Faktura","Scandinavian format: FAKTURA, Org.nr, VAT-nr, Bankgiro/Plusgiro/IBAN, OCR, F-skatt.","Betalningsvillkor 30 dagar netto. Ange fakturanummer/OCR vid betalning. Dröjsmålsränta enligt räntelagen. Godkänd för F-skatt.","ledger","Helvetica",P("#ffffff","#f4f7fa","#17324f","#1f6f9f","#5b7186","#c9d6e2")));

function P(bg: string, surface: string, ink: string, accent: string, muted: string, line: string) { return { bg, surface, ink, accent, muted, border: line }; }


"use client";

import React from "react";
import { getInvoiceTemplate, stripTemplateMarker, templateIdFromNotes } from "@/lib/invoice-templates";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 30,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#4f46e5",
    textTransform: "uppercase",
  },
  invoiceMeta: {
    textAlign: "right",
  },
  metaText: {
    fontSize: 9,
    color: "#64748b",
    marginBottom: 2,
  },
  metaBold: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#0f172a",
  },
  billingSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  block: {
    width: "48%",
  },
  blockTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  businessName: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 4,
  },
  clientName: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 4,
  },
  table: {
    width: "100%",
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f8fafc",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
    paddingVertical: 8,
    paddingHorizontal: 6,
    fontWeight: "bold",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  colDesc: { width: "50%" },
  colQty: { width: "15%", textAlign: "right" },
  colPrice: { width: "17.5%", textAlign: "right" },
  colAmount: { width: "17.5%", textAlign: "right" },
  totalsSection: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 30,
  },
  totalsTable: {
    width: "40%",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 2,
    borderTopColor: "#4f46e5",
    marginTop: 4,
  },
  grandTotalText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#4f46e5",
  },
  notesSection: {
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 15,
  },
  notesTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  notesText: {
    fontSize: 9,
    color: "#475569",
    lineHeight: 1.4,
  },
});

export interface PdfInvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface PdfInvoiceProps {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  {sv ? "Valuta:" : "Currency:"} string;
  businessName: string;
  businessEmail: string;
  businessAddress?: string; businessTaxId?: string; businessOrgNumber?: string; clientTaxId?: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  items: PdfInvoiceItem[];
  taxRate: number;
  discountRate: number;
  notes?: string;  templateId?: string;
}

export function InvoicePdfDocument({
  invoiceNumber,
  issueDate,
  dueDate,
  currency,
  businessName,
  businessEmail,
  businessAddress, businessTaxId, businessOrgNumber, clientTaxId,
  clientName,
  clientEmail,
  clientAddress,
  items,
  taxRate,
  discountRate,
  notes, templateId,
}: PdfInvoiceProps) {
  const getSymbol = (curr: string) => {
    switch (curr) {
      case "EUR": return "€";
      case "GBP": return "£";
      case "JPY": return "¥";
      default: return "$";
    }
  };

  const symbol = getSymbol(currency); const tpl = getInvoiceTemplate(templateId ?? templateIdFromNotes(notes)); const p = tpl.palette; const cleanNotes = stripTemplateMarker(notes);

  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const discountAmount = subtotal * (discountRate / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * (taxRate / 100);
  const total = taxableAmount + taxAmount; const sv = template.id.includes("svensk") || ["SEK","NOK","DKK","ISK"].includes(currency.toUpperCase()) || /^(SE|NO|DK|FI|IS)/i.test(businessTaxId || "") || /^(SE|NO|DK|FI|IS)/i.test(clientTaxId || "");

  return (
    <Document>
      <Page size="A4" style={[styles.page, { backgroundColor: p.bg, color: p.ink, fontFamily: tpl.fontFamily, borderTopWidth: tpl.layout === "band" ? 18 : tpl.layout === "sidebar" ? 0 : 6, borderTopColor: p.accent, borderLeftWidth: tpl.layout === "sidebar" ? 18 : 0, borderLeftColor: p.accent }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: tpl.layout === "minimal" ? "transparent" : p.surface, borderBottomColor: p.accent, borderBottomWidth: tpl.layout === "ledger" ? 2 : 1, padding: tpl.layout === "minimal" ? 0 : 14, borderRadius: tpl.layout === "ledger" ? 0 : 8 }]}>
          <View>
            <Text style={[styles.title, { color: p.accent, fontFamily: tpl.fontFamily }]}>{sv ? "FAKTURA" : "INVOICE"}</Text>
            <Text style={{ fontSize: 9, color: "#64748b", marginTop: 4 }}>
              #{invoiceNumber || "INV-0001"}
            </Text>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.metaText}>{sv ? "Fakturadatum:" : "Issue Date:"} <Text style={styles.metaBold}>{issueDate}</Text></Text>
            <Text style={styles.metaText}>{sv ? "Förfallodatum:" : "Due Date:"} <Text style={styles.metaBold}>{dueDate}</Text></Text>
            <Text style={styles.metaText}>{sv ? "Valuta:" : "Currency:"} <Text style={styles.metaBold}>{currency}</Text></Text>
          </View>
        </View>

        {/* Business & Client Billing Info */}
        <View style={styles.billingSection}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>{sv ? "Avsändare" : "Billed From"}</Text>
            <Text style={styles.businessName}>{businessName || "Your Business Name"}</Text>
            <Text style={styles.metaText}>{businessEmail}</Text>
            <Text style={styles.metaText}>{businessAddress}</Text> {businessOrgNumber ? <Text style={styles.metaText}>{sv ? "Org.nr:" : "Org. no:"} {businessOrgNumber}</Text> : null} {businessTaxId ? <Text style={styles.metaText}>{sv ? "VAT-nr:" : "VAT/Tax ID:"} {businessTaxId}</Text> : null}
          </View>

          <View style={styles.block}>
            <Text style={styles.blockTitle}>{sv ? "FAKTURAMOTTAGARE" : "Billed To"}</Text>
            <Text style={styles.clientName}>{clientName || "Client Name"}</Text>
            <Text style={styles.metaText}>{clientEmail}</Text>
            <Text style={styles.metaText}>{clientAddress}</Text> {clientTaxId ? <Text style={styles.metaText}>{sv ? "VAT-nr:" : "VAT/Tax ID:"} {clientTaxId}</Text> : null}
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={[styles.tableHeader, { backgroundColor: p.surface, borderBottomColor: p.accent, borderBottomWidth: 2 }]}>
            <Text style={styles.colDesc}>{sv ? "SPECIFIKATION — Beskrivning" : "Item Description"}</Text>
            <Text style={styles.colQty}>{sv ? "Antal" : "Qty"}</Text>
            <Text style={styles.colPrice}>{sv ? "À-pris" : "Unit Price"}</Text>
            <Text style={styles.colAmount}>{sv ? "Belopp" : "Amount"}</Text>
          </View>

          {items.map((item, idx) => {
            const lineAmount = item.quantity * item.unitPrice;
            return (
              <View key={idx} style={styles.tableRow}>
                <Text style={styles.colDesc}>{item.description || "Line Item"}</Text>
                <Text style={styles.colQty}>{item.quantity}</Text>
                <Text style={styles.colPrice}>{symbol}{item.unitPrice.toFixed(2)}</Text>
                <Text style={styles.colAmount}>{symbol}{lineAmount.toFixed(2)}</Text>
              </View>
            );
          })}
        </View>

        {/* Totals Summary */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsTable}>
            <View style={styles.totalRow}>
              <Text style={{ color: "#64748b" }}>{sv ? "Summa exkl. moms:" : "Subtotal:"}</Text>
              <Text style={{ fontWeight: "bold" }}>{symbol}{subtotal.toFixed(2)}</Text>
            </View>

            {discountRate > 0 && (
              <View style={styles.totalRow}>
                <Text style={{ color: "#64748b" }}>{sv ? "Rabatt" : "Discount"} ({discountRate}%):</Text>
                <Text style={{ color: "#ef4444" }}>-{symbol}{discountAmount.toFixed(2)}</Text>
              </View>
            )}

            {taxRate > 0 && (
              <View style={styles.totalRow}>
                <Text style={{ color: "#64748b" }}>{sv ? "Moms" : "Tax"} ({taxRate}%):</Text>
                <Text style={{ fontWeight: "bold" }}>+{symbol}{taxAmount.toFixed(2)}</Text>
              </View>
            )}

            <View style={[styles.grandTotalRow, { backgroundColor: p.surface, borderTopColor: p.accent }]}>
              <Text style={[styles.grandTotalText, { color: p.accent }]}>{sv ? "Att betala:" : "Total Due:"}</Text>
              <Text style={[styles.grandTotalText, { color: p.accent }]}>{symbol}{total.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* {sv ? "BETALNINGSINFORMATION" : "Notes & Payment Terms"} */}
        {cleanNotes && (
          <View style={[styles.notesSection, { backgroundColor: p.surface, borderColor: p.border }]}>
            <Text style={styles.notesTitle}>{sv ? "BETALNINGSINFORMATION" : "Notes & Payment Terms"}</Text>
            <Text style={styles.notesText}>{cleanNotes}</Text>
          </View>
        )}
      {sv ? (<View style={{marginTop:24,borderTopWidth:1,borderTopColor:template.palette.border,paddingTop:12}}><Text>Er referens: {clientName || "-"} · Betalningsvillkor: 30 dagar netto · OCR-referens: {invoiceNumber}</Text><Text>Bankgiro / Plusgiro / IBAN / BIC: se betalningsuppgifter i noteringar. Ange fakturanummer/OCR vid betalning.</Text><Text>Dröjsmålsränta debiteras enligt räntelagen.</Text><Text style={{marginTop:8}}>{businessName} · Org.nr: {businessOrgNumber || "-"} · VAT-nr: {businessTaxId || "-"} · Godkänd för F-skatt · Momsregistrerad</Text></View>) : null}</Page>
    </Document>
  );
}

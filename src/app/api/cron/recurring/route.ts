import { NextResponse } from "next/server";
import { processAllDueRecurringInvoices } from "@/lib/actions/recurring";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const secret = req.headers.get("x-cron-secret") || "";
  try {
    return NextResponse.json(await processAllDueRecurringInvoices(secret));
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  issueCreditOrDebitNote,
  issueInvoice,
  listInvoices,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_INVOICES_VIEW);
    const data = await listInvoices(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (body.noteType === "credit_note" || body.noteType === "debit_note") {
      const ctx = await requireFactoryContext(
        body.noteType === "credit_note"
          ? PERMISSION_CODES.FINANCE_CREDIT_NOTES_ISSUE
          : PERMISSION_CODES.FINANCE_DEBIT_NOTES_ISSUE
      );
      const result = await issueCreditOrDebitNote(ctx, body);
      return NextResponse.json(result, { status: 201 });
    }

    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_INVOICES_ISSUE);
    const invoice = await issueInvoice(ctx, body);
    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

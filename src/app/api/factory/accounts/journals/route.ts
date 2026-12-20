import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  listJournalEntries,
  postJournalEntry,
  reverseJournalEntry,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_JOURNALS_VIEW);
    const items = await listJournalEntries(ctx);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_JOURNALS_POST);
    const body = (await request.json()) as unknown;
    const entry = await postJournalEntry(ctx, body);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_JOURNALS_REVERSE);
    const body = (await request.json()) as {
      journalEntryId?: string;
      reversalDate?: string;
      reason?: string;
    };
    const entry = await reverseJournalEntry(ctx, body.journalEntryId ?? "", body);
    return NextResponse.json({ entry });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

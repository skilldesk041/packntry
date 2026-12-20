import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createExpense, listExpenses } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_VIEW);
    const items = await listExpenses(ctx);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { autoApproveAndPost?: boolean };
    const perm = body.autoApproveAndPost
      ? PERMISSION_CODES.FINANCE_EXPENSES_APPROVE
      : PERMISSION_CODES.FINANCE_EXPENSES_CREATE;
    const ctx = await requireFactoryContext(perm);
    const expense = await createExpense(ctx, body);
    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

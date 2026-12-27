import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { listHrEmployees } from "@/modules/manufacturing/hr-service";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const { items } = await listHrEmployees(ctx.organizationId, { page: 1, pageSize: 50 });

    const headers = [
      "Employee Code",
      "Full Name",
      "Email",
      "Contact",
      "Department",
      "Designation",
      "Employment Type",
      "Joining Date",
      "Salary Type",
      "Base Salary (INR)",
      "Status",
    ];
    const lines = [headers.join(",")];
    for (const row of items) {
      lines.push(
        [
          sanitizeCsvCell(row.employeeCode),
          sanitizeCsvCell(row.fullName),
          sanitizeCsvCell(row.workEmail),
          sanitizeCsvCell(row.contactNumber ?? ""),
          sanitizeCsvCell(row.departmentName ?? "Unassigned"),
          sanitizeCsvCell(row.designation ?? ""),
          sanitizeCsvCell(row.employmentType),
          sanitizeCsvCell(row.joiningDate ?? ""),
          sanitizeCsvCell(row.salaryType),
          sanitizeCsvCell(row.baseSalary),
          sanitizeCsvCell(row.employmentStatus),
        ].join(",")
      );
    }

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="packntry-hr-employees.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

import type { BulkImportType } from "@/server/db/schema/manufacturing/operations";

export interface CsvParseResult {
  headers: string[];
  rows: Array<Record<string, string>>;
  errors: Array<{ rowNumber: number; field: string; message: string }>;
}

const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

export function containsSpreadsheetFormula(value: string): boolean {
  const trimmed = value.trimStart();
  if (!trimmed) return false;
  return FORMULA_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

/**
 * Parses CSV text safely (RFC-4180 quotes) and rejects spreadsheet formula injection.
 */
export function parseSafeCsv(csvText: string): CsvParseResult {
  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]!;
    if (inQuotes) {
      if (ch === '"' && normalized[i + 1] === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        lines.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }
  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    lines.push(currentRow);
  }

  if (lines.length === 0) {
    return {
      headers: [],
      rows: [],
      errors: [{ rowNumber: 1, field: "file", message: "CSV file is empty." }],
    };
  }

  const headers = lines[0]!.map((h) => h.trim());
  const rows: Array<Record<string, string>> = [];
  const errors: Array<{ rowNumber: number; field: string; message: string }> = [];

  for (let r = 1; r < lines.length; r += 1) {
    const rawRow = lines[r]!;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const header = headers[c]!;
      const value = rawRow[c] ?? "";
      if (containsSpreadsheetFormula(value)) {
        errors.push({
          rowNumber: r + 1,
          field: header,
          message: "Spreadsheet formulas are not permitted in import cells.",
        });
      }
      obj[header] = value;
    }
    rows.push(obj);
  }

  return { headers, rows, errors };
}

export const IMPORT_TEMPLATES: Record<
  BulkImportType,
  { requiredColumns: string[]; sampleRow: Record<string, string> }
> = {
  products: {
    requiredColumns: [
      "sku",
      "name",
      "productType",
      "baseUnit",
      "retailPrice",
      "wholesalePrice",
      "moq",
    ],
    sampleRow: {
      sku: "CUP-250-WHT",
      name: "Paper Cup 250ml White",
      productType: "finished_good",
      baseUnit: "piece",
      retailPrice: "2.50",
      wholesalePrice: "1.90",
      moq: "1000",
    },
  },
  categories: {
    requiredColumns: ["code", "name"],
    sampleRow: { code: "PAPER_CUPS", name: "Paper Cups" },
  },
  raw_materials: {
    requiredColumns: ["sku", "name", "baseUnit", "reorderLevel"],
    sampleRow: {
      sku: "RM-PAPER-210",
      name: "210 GSM Food Grade Paper",
      baseUnit: "kilogram",
      reorderLevel: "500",
    },
  },
  suppliers: {
    requiredColumns: ["code", "name", "phone"],
    sampleRow: { code: "SUP-001", name: "Apex Paper Mills", phone: "9876543210" },
  },
  customers: {
    requiredColumns: ["code", "name", "customerType"],
    sampleRow: { code: "CUST-001", name: "Metro Cafe Supplies", customerType: "wholesale_buyer" },
  },
  employees: {
    requiredColumns: ["employeeCode", "fullName", "email"],
    sampleRow: { employeeCode: "EMP-101", fullName: "Aarav Sharma", email: "aarav@example.com" },
  },
  warehouses: {
    requiredColumns: ["code", "name", "warehouseType"],
    sampleRow: { code: "WH-MAIN", name: "Main Factory Warehouse", warehouseType: "factory" },
  },
  storage_locations: {
    requiredColumns: ["warehouseCode", "locationCode", "locationType"],
    sampleRow: { warehouseCode: "WH-MAIN", locationCode: "A1-R1-B1", locationType: "bin" },
  },
  opening_inventory: {
    requiredColumns: ["sku", "warehouseCode", "quantity", "unitCost"],
    sampleRow: { sku: "CUP-250-WHT", warehouseCode: "WH-MAIN", quantity: "5000", unitCost: "1.40" },
  },
  boms: {
    requiredColumns: ["bomCode", "productSku", "materialSku", "quantityPerUnit"],
    sampleRow: {
      bomCode: "BOM-CUP-250",
      productSku: "CUP-250-WHT",
      materialSku: "RM-PAPER-210",
      quantityPerUnit: "0.006",
    },
  },
  opening_finance: {
    requiredColumns: ["accountCode", "debitAmount", "creditAmount"],
    sampleRow: { accountCode: "1010", debitAmount: "50000.00", creditAmount: "0.00" },
  },
};

export function generateCsvTemplate(importType: BulkImportType): string {
  const tpl = IMPORT_TEMPLATES[importType];
  const header = tpl.requiredColumns.join(",");
  const row = tpl.requiredColumns.map((col) => tpl.sampleRow[col] ?? "").join(",");
  return `${header}\n${row}\n`;
}

export function validateImportRows(
  importType: BulkImportType,
  rows: Array<Record<string, string>>,
  uniqueKeyColumn?: string
): {
  validRows: Array<Record<string, string>>;
  errors: Array<{ rowNumber: number; field: string; message: string }>;
  duplicateCount: number;
} {
  const tpl = IMPORT_TEMPLATES[importType];
  const errors: Array<{ rowNumber: number; field: string; message: string }> = [];
  const validRows: Array<Record<string, string>> = [];
  const seenKeys = new Set<string>();
  let duplicateCount = 0;

  const keyCol = uniqueKeyColumn ?? tpl.requiredColumns[0]!;

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const rowNumber = i + 2;
    let rowValid = true;

    for (const col of tpl.requiredColumns) {
      const val = (row[col] ?? "").trim();
      if (!val) {
        errors.push({
          rowNumber,
          field: col,
          message: `Missing required field "${col}".`,
        });
        rowValid = false;
      } else if (containsSpreadsheetFormula(val)) {
        errors.push({
          rowNumber,
          field: col,
          message: `Formula injection rejected in "${col}".`,
        });
        rowValid = false;
      }
    }

    const keyVal = (row[keyCol] ?? "").trim().toUpperCase();
    if (keyVal) {
      if (seenKeys.has(keyVal)) {
        duplicateCount += 1;
        errors.push({
          rowNumber,
          field: keyCol,
          message: `Duplicate key "${keyVal}" in upload batch.`,
        });
        rowValid = false;
      } else {
        seenKeys.add(keyVal);
      }
    }

    if (rowValid) {
      validRows.push(row);
    }
  }

  return { validRows, errors, duplicateCount };
}

/**
 * Computes exact packaging conversions without floating-point rounding drift.
 * Example: 50 pieces/packet * 20 packets/carton = 1,000 pieces/carton.
 */
export function computePackagingUnits(params: {
  piecesPerPacket: number;
  packetsPerCarton: number;
  cartonsOrdered: number;
  pricePerPiecePaise: number;
}): {
  piecesPerCarton: number;
  totalPackets: number;
  totalPieces: number;
  totalAmountInr: string;
} {
  if (params.piecesPerPacket <= 0 || params.packetsPerCarton <= 0 || params.cartonsOrdered < 0) {
    throw new Error("Packaging conversion factors must be positive integers.");
  }
  const piecesPerCarton = params.piecesPerPacket * params.packetsPerCarton;
  const totalPackets = params.cartonsOrdered * params.packetsPerCarton;
  const totalPieces = params.cartonsOrdered * piecesPerCarton;
  const totalPaise = BigInt(totalPieces) * BigInt(params.pricePerPiecePaise);
  const whole = totalPaise / BigInt(100);
  const frac = (totalPaise % BigInt(100)).toString().padStart(2, "0");
  return {
    piecesPerCarton,
    totalPackets,
    totalPieces,
    totalAmountInr: `${whole.toString()}.${frac}`,
  };
}

export interface ReadinessItem {
  key: string;
  label: string;
  required: boolean;
  completed: boolean;
  count: number;
  href: string;
}

export function computeReadinessSummary(items: ReadinessItem[]) {
  const requiredItems = items.filter((i) => i.required);
  const completedRequired = requiredItems.filter((i) => i.completed).length;
  const completedTotal = items.filter((i) => i.completed).length;
  const percent = items.length === 0 ? 0 : Math.round((completedTotal / items.length) * 100);
  const operationallyReady = requiredItems.length > 0 && completedRequired === requiredItems.length;

  return {
    totalSteps: items.length,
    completedSteps: completedTotal,
    requiredSteps: requiredItems.length,
    completedRequiredSteps: completedRequired,
    completionPercent: percent,
    operationallyReady,
    pendingRequired: requiredItems.filter((i) => !i.completed),
  };
}

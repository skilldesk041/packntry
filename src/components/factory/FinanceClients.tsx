"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ACCOUNT_CATEGORIES,
  EXPENSE_CATEGORIES,
  INVOICE_TYPES,
  type AccountCategory,
  type ExpenseCategory,
  type InvoiceType,
} from "@/server/db/schema/manufacturing/finance";

interface AccountRow {
  id: string;
  accountCode: string;
  name: string;
  category: AccountCategory;
  subType: string;
  currentBalance: string;
  isSystem: boolean;
  isActive: boolean;
}

interface PeriodRow {
  id: string;
  periodCode: string;
  fiscalYear: string;
  startDate: string;
  endDate: string;
  status: string;
}

interface JournalRow {
  id: string;
  entryNumber: string;
  postingDate: string;
  sourceModule: string;
  narration: string;
  totalDebit: string;
  totalCredit: string;
  status: string;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  invoiceType: string;
  invoiceDate: string;
  buyerName: string;
  isInterState: boolean;
  taxableValue: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  totalAmount: string;
  status: string;
}

interface TaxConfigRow {
  id: string;
  legalName: string;
  gstin: string;
  stateCode: string;
  registeredAddress: string;
  defaultGstRatePercent: string;
  effectiveFrom: string;
  isActive: boolean;
}

interface PaymentTxRow {
  id: string;
  paymentNumber: string;
  gateway: string;
  sourceOrderNumber: string;
  amount: string;
  status: string;
  settlementStatus: string;
}

interface CodRemittanceRow {
  id: string;
  remittedAmount: string;
  bankReference: string;
}

interface CommissionRuleRow {
  id: string;
  name: string;
  commissionType: string;
  rateValue: string;
  calculationBasis: string;
  effectiveFrom: string;
}

interface SettlementRow {
  id: string;
  settlementNumber: string;
  periodStartDate: string;
  periodEndDate: string;
  grossEligibleAmount: string;
  commissionDeduction: string;
  refundDeduction: string;
  netPayableAmount: string;
  status: string;
}

interface ReceivableRow {
  id: string;
  totalAmount: string;
  receivedAmount: string;
  outstandingAmount: string;
  status: string;
}

interface PayableRow {
  id: string;
  billReference: string;
  totalAmount: string;
  paidAmount: string;
  outstandingAmount: string;
  status: string;
}

interface ExpenseRow {
  id: string;
  expenseNumber: string;
  category: string;
  amount: string;
  expenseDate: string;
  description: string;
  status: string;
}

interface RefundRow {
  id: string;
  refundNumber: string;
  refundAmount: string;
  reason: string;
  status: string;
}

async function postJson(url: string, method: "POST" | "PATCH", payload: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

function StatusAlert({ error, ok }: { error: string | null; ok: string | null }) {
  if (!error && !ok) return null;
  return (
    <div
      className={`rounded-lg border px-4 py-2.5 text-sm ${
        error
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {error ?? ok}
    </div>
  );
}

export function ChartOfAccountsClient({ initialAccounts }: { initialAccounts: AccountRow[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<AccountCategory>("asset");
  const [subCategory, setSubCategory] = useState("bank");
  const [openingBalance, setOpeningBalance] = useState("0.00");

  const [fromId, setFromId] = useState(initialAccounts[0]?.id ?? "");
  const [toId, setToId] = useState(initialAccounts[1]?.id ?? "");
  const [transferAmt, setTransferAmt] = useState("0.00");
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [transferDesc, setTransferDesc] = useState("Internal treasury transfer");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const normalBalance =
        category === "asset" ||
        category === "cogs" ||
        category === "operating_expense" ||
        category === "other_expense"
          ? "debit"
          : "credit";
      await postJson("/api/factory/accounts/accounts", "POST", {
        code,
        name,
        category,
        subCategory,
        normalBalance,
        openingBalance,
      });
      setCode("");
      setName("");
      setOk("Financial account created.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/transfers", "POST", {
        fromAccountId: fromId,
        toAccountId: toId,
        amount: transferAmt,
        transferDate,
        description: transferDesc,
      });
      setOk("Internal transfer posted to ledger.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateAccount}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <h3 className="font-semibold text-foreground">Create Ledger Account</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Account Code (e.g. 1015)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Account Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AccountCategory)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {ACCOUNT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              placeholder="Sub-type (bank, cash, expense...)"
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="Opening Balance"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            disabled={busy}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Add Account
          </button>
        </form>

        <form
          onSubmit={handleTransfer}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <h3 className="font-semibold text-foreground">Internal Bank / Cash Transfer</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {initialAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  From: {a.accountCode} - {a.name}
                </option>
              ))}
            </select>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {initialAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  To: {a.accountCode} - {a.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Amount"
              value={transferAmt}
              onChange={(e) => setTransferAmt(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              type="date"
              value={transferDate}
              onChange={(e) => setTransferDate(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <input
            required
            placeholder="Description"
            value={transferDesc}
            onChange={(e) => setTransferDesc(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            disabled={busy}
            className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Post Transfer
          </button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Account Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Sub-Type</th>
              <th className="px-4 py-3 text-right">Balance (INR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialAccounts.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{a.accountCode}</td>
                <td className="px-4 py-2.5 font-medium">{a.name}</td>
                <td className="px-4 py-2.5 capitalize">{a.category.replace("_", " ")}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{a.subType}</td>
                <td className="px-4 py-2.5 text-right font-mono">{a.currentBalance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function JournalsClient({
  accounts,
  initialEntries,
}: {
  accounts: AccountRow[];
  initialEntries: JournalRow[];
}) {
  const router = useRouter();
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [debitAccountId, setDebitAccountId] = useState(accounts[0]?.id ?? "");
  const [creditAccountId, setCreditAccountId] = useState(accounts[1]?.id ?? "");
  const [amount, setAmount] = useState("100.00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/journals", "POST", {
        entryDate,
        referenceType: "manual_journal",
        description,
        lines: [
          { accountId: debitAccountId, debitAmount: amount, creditAmount: "0.00" },
          { accountId: creditAccountId, debitAmount: "0.00", creditAmount: amount },
        ],
      });
      setDescription("");
      setOk("Balanced journal entry posted.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post journal.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReverse(journalEntryId: string) {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/journals", "PATCH", {
        journalEntryId,
        reversalDate: entryDate,
        reason: "Authorized journal reversal",
      });
      setOk("Reversal journal posted.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reverse journal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handlePost}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Post Double-Entry Journal</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="date"
            required
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <select
            value={debitAccountId}
            onChange={(e) => setDebitAccountId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                DR: {a.accountCode} - {a.name}
              </option>
            ))}
          </select>
          <select
            value={creditAccountId}
            onChange={(e) => setCreditAccountId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                CR: {a.accountCode} - {a.name}
              </option>
            ))}
          </select>
        </div>
        <input
          required
          placeholder="Narration / Audit Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Post Balanced Journal
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Entry #</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Module</th>
              <th className="px-4 py-3">Narration</th>
              <th className="px-4 py-3 text-right">Debit</th>
              <th className="px-4 py-3 text-right">Credit</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialEntries.map((j) => (
              <tr key={j.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{j.entryNumber}</td>
                <td className="px-4 py-2.5">{j.postingDate}</td>
                <td className="px-4 py-2.5">{j.sourceModule}</td>
                <td className="px-4 py-2.5">{j.narration}</td>
                <td className="px-4 py-2.5 text-right font-mono">{j.totalDebit}</td>
                <td className="px-4 py-2.5 text-right font-mono">{j.totalCredit}</td>
                <td className="px-4 py-2.5 capitalize">{j.status}</td>
                <td className="px-4 py-2.5">
                  {j.status === "posted" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReverse(j.id)}
                      className="text-xs font-medium text-amber-700 hover:underline"
                    >
                      Reverse
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function InvoicesClient({ initialInvoices }: { initialInvoices: InvoiceRow[] }) {
  const router = useRouter();
  const [invoiceType, setInvoiceType] = useState<InvoiceType>("tax_invoice");
  const [buyerName, setBuyerName] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [sellerStateCode, setSellerStateCode] = useState("27");
  const [buyerStateCode, setBuyerStateCode] = useState("27");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [itemDesc, setItemDesc] = useState("Paper Cups 250ml");
  const [quantity, setQuantity] = useState("100");
  const [unitPrice, setUnitPrice] = useState("2.50");
  const [gstRatePercent, setGstRatePercent] = useState("18.00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/invoices", "POST", {
        invoiceType,
        buyerName,
        buyerGstin: buyerGstin || undefined,
        sellerStateCode,
        buyerStateCode,
        issueDate,
        issueImmediately: true,
        lines: [
          {
            description: itemDesc,
            quantity,
            unitPrice,
            gstRatePercent,
            taxTreatment: "taxable",
          },
        ],
      });
      setBuyerName("");
      setOk("GST Invoice issued and posted to ledger.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to issue invoice.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleIssue}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Issue GST Tax Invoice</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={invoiceType}
            onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {INVOICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Buyer Name"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="Buyer GSTIN (optional)"
            value={buyerGstin}
            onChange={(e) => setBuyerGstin(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Seller State Code (e.g. 27)"
            value={sellerStateCode}
            onChange={(e) => setSellerStateCode(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Place of Supply State Code"
            value={buyerStateCode}
            onChange={(e) => setBuyerStateCode(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Line Description"
            value={itemDesc}
            onChange={(e) => setItemDesc(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Quantity"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Unit Price (INR)"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="GST Rate %"
            value={gstRatePercent}
            onChange={(e) => setGstRatePercent(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Issue GST Invoice
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Buyer</th>
              <th className="px-4 py-3">Supply</th>
              <th className="px-4 py-3 text-right">Taxable</th>
              <th className="px-4 py-3 text-right">CGST/SGST</th>
              <th className="px-4 py-3 text-right">IGST</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialInvoices.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{inv.invoiceNumber}</td>
                <td className="px-4 py-2.5">{inv.invoiceDate}</td>
                <td className="px-4 py-2.5 font-medium">{inv.buyerName}</td>
                <td className="px-4 py-2.5">{inv.isInterState ? "Inter-State" : "Intra-State"}</td>
                <td className="px-4 py-2.5 text-right font-mono">{inv.taxableValue}</td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {inv.cgstAmount} / {inv.sgstAmount}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{inv.igstAmount}</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold">
                  {inv.totalAmount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TaxConfigClient({ initialConfigs }: { initialConfigs: TaxConfigRow[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [hsnSacCode, setHsnSacCode] = useState("4823");
  const [gstRatePercent, setGstRatePercent] = useState("18.00");
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/tax", "POST", {
        code,
        name,
        hsnSacCode,
        gstRatePercent,
        effectiveFrom,
      });
      setCode("");
      setName("");
      setOk("GST tax rule saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save tax rule.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Add GST Tax Rate Rule</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            required
            placeholder="Code (e.g. GST_18)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Rule Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="HSN/SAC Code"
            value={hsnSacCode}
            onChange={(e) => setHsnSacCode(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="GST Rate %"
            value={gstRatePercent}
            onChange={(e) => setGstRatePercent(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={effectiveFrom}
            onChange={(e) => setEffectiveFrom(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Save Tax Rule
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Rule</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Rate %</th>
              <th className="px-4 py-3">Effective From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialConfigs.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5 font-medium">{c.legalName}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{c.gstin}</td>
                <td className="px-4 py-2.5 font-mono">{c.defaultGstRatePercent}%</td>
                <td className="px-4 py-2.5">{c.effectiveFrom}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaymentsClient({ initialTransactions }: { initialTransactions: PaymentTxRow[] }) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [amount, setAmount] = useState("1000.00");
  const [gatewayPaymentId, setGatewayPaymentId] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => `pay_${Date.now()}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/payments", "POST", {
        paymentMethod,
        amount,
        gatewayPaymentId: gatewayPaymentId || undefined,
        idempotencyKey,
        status: "captured",
      });
      setIdempotencyKey(`pay_${Date.now()}`);
      setOk("Payment recorded and posted to clearing/bank.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleRecord}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Record Payment Transaction</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="razorpay">Razorpay</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
          </select>
          <input
            required
            placeholder="Amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="Gateway Payment ID"
            value={gatewayPaymentId}
            onChange={(e) => setGatewayPaymentId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Idempotency Key"
            value={idempotencyKey}
            onChange={(e) => setIdempotencyKey(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Record Payment
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Payment #</th>
              <th className="px-4 py-3">Gateway</th>
              <th className="px-4 py-3">Order Ref</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialTransactions.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{t.paymentNumber}</td>
                <td className="px-4 py-2.5 capitalize">{t.gateway}</td>
                <td className="px-4 py-2.5">{t.sourceOrderNumber}</td>
                <td className="px-4 py-2.5 text-right font-mono">{t.amount}</td>
                <td className="px-4 py-2.5 capitalize">{t.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CodRemittanceClient({
  initialRemittances,
}: {
  initialRemittances: CodRemittanceRow[];
}) {
  const router = useRouter();
  const [partner, setPartner] = useState("Local Courier Partner");
  const [amount, setAmount] = useState("500.00");
  const [utr, setUtr] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleRemit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/cod", "POST", {
        deliveryPartnerName: partner,
        collectedAmount: amount,
        remittedAmount: amount,
        collectionDate: date,
        remittanceDate: date,
        utrReference: utr || undefined,
      });
      setOk("COD remittance recorded and bank account debited.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "COD remittance failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleRemit}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Record COD Bank Remittance</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            required
            placeholder="Delivery Partner"
            value={partner}
            onChange={(e) => setPartner(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Remitted Amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="Bank UTR Reference"
            value={utr}
            onChange={(e) => setUtr(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Record Remittance
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Remittance ID</th>
              <th className="px-4 py-3">Bank Reference</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialRemittances.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{r.id}</td>
                <td className="px-4 py-2.5">{r.bankReference}</td>
                <td className="px-4 py-2.5 text-right font-mono">{r.remittedAmount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CommissionsClient({ initialRules }: { initialRules: CommissionRuleRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [ratePercent, setRatePercent] = useState("10.00");
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/commissions", "POST", {
        name,
        ratePercent,
        effectiveFrom,
      });
      setName("");
      setOk("Commission rule created.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create rule.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Create Platform Commission Rule</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            required
            placeholder="Rule Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Rate %"
            value={ratePercent}
            onChange={(e) => setRatePercent(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={effectiveFrom}
            onChange={(e) => setEffectiveFrom(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Save Commission Rule
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Rule</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Rate</th>
              <th className="px-4 py-3">Basis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialRules.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 font-medium">{r.name}</td>
                <td className="px-4 py-2.5 capitalize">{r.commissionType}</td>
                <td className="px-4 py-2.5 font-mono">{r.rateValue}%</td>
                <td className="px-4 py-2.5 text-muted-foreground">{r.calculationBasis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettlementsClient({ initialSettlements }: { initialSettlements: SettlementRow[] }) {
  const router = useRouter();
  const [periodStart, setPeriodStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodEnd, setPeriodEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [grossSalesAmount, setGrossSalesAmount] = useState("10000.00");
  const [commissionAmount, setCommissionAmount] = useState("1000.00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/settlements", "POST", {
        periodStart,
        periodEnd,
        grossSalesAmount,
        commissionAmount,
      });
      setOk("Manufacturer settlement statement drafted.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to draft settlement.");
    } finally {
      setBusy(false);
    }
  }

  async function handleStatus(settlementId: string, status: "approved" | "paid") {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/settlements", "PATCH", {
        settlementId,
        status,
        payoutReference:
          status === "paid" ? `UTR-${settlementId.slice(0, 8).toUpperCase()}` : undefined,
      });
      setOk(`Settlement marked as ${status}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Settlement update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Create Manufacturer Settlement Statement</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="date"
            required
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Gross Eligible Sales"
            value={grossSalesAmount}
            onChange={(e) => setGrossSalesAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Commission Deduction"
            value={commissionAmount}
            onChange={(e) => setCommissionAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Draft Settlement
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Settlement #</th>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3 text-right">Gross</th>
              <th className="px-4 py-3 text-right">Commission</th>
              <th className="px-4 py-3 text-right">Net Payable</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialSettlements.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{s.settlementNumber}</td>
                <td className="px-4 py-2.5">
                  {s.periodStartDate} to {s.periodEndDate}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{s.grossEligibleAmount}</td>
                <td className="px-4 py-2.5 text-right font-mono">{s.commissionDeduction}</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold">
                  {s.netPayableAmount}
                </td>
                <td className="px-4 py-2.5 capitalize">{s.status.replace("_", " ")}</td>
                <td className="px-4 py-2.5 space-x-2">
                  {s.status === "draft_statement" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatus(s.id, "approved")}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Approve
                    </button>
                  )}
                  {s.status === "approved" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatus(s.id, "paid")}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReceivablesPayablesClient({
  mode,
  receivables,
  payables,
}: {
  mode: "receivables" | "payables";
  receivables?: ReceivableRow[];
  payables?: PayableRow[];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-3">{mode === "receivables" ? "Receivable ID" : "Bill Ref"}</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3 text-right">{mode === "receivables" ? "Received" : "Paid"}</th>
            <th className="px-4 py-3 text-right">Outstanding</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {mode === "receivables"
            ? (receivables ?? []).map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{r.id}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.totalAmount}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.receivedAmount}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">
                    {r.outstandingAmount}
                  </td>
                  <td className="px-4 py-2.5 capitalize">{r.status}</td>
                </tr>
              ))
            : (payables ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{p.billReference}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{p.totalAmount}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{p.paidAmount}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold">
                    {p.outstandingAmount}
                  </td>
                  <td className="px-4 py-2.5 capitalize">{p.status}</td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}

export function ExpensesClient({ initialExpenses }: { initialExpenses: ExpenseRow[] }) {
  const router = useRouter();
  const [category, setCategory] = useState<ExpenseCategory>("electricity");
  const [vendorName, setVendorName] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [taxableAmount, setTaxableAmount] = useState("500.00");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/expenses", "POST", {
        category,
        vendorName,
        expenseDate,
        taxableAmount,
        description,
        autoApproveAndPost: true,
      });
      setVendorName("");
      setDescription("");
      setOk("Expense approved and posted to ledger.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record expense.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Record Operating Expense</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace("_", " ")}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Vendor Name"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Amount (INR)"
            value={taxableAmount}
            onChange={(e) => setTaxableAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <input
          required
          placeholder="Expense Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Approve &amp; Post Expense
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Expense #</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialExpenses.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{e.expenseNumber}</td>
                <td className="px-4 py-2.5">{e.expenseDate}</td>
                <td className="px-4 py-2.5 capitalize">{e.category.replace("_", " ")}</td>
                <td className="px-4 py-2.5">{e.description}</td>
                <td className="px-4 py-2.5 text-right font-mono">{e.amount}</td>
                <td className="px-4 py-2.5 capitalize">{e.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RefundsClient({ initialRefunds }: { initialRefunds: RefundRow[] }) {
  const router = useRouter();
  const [paymentTransactionId, setPaymentTransactionId] = useState("");
  const [amount, setAmount] = useState("100.00");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleRefund(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/refunds", "POST", {
        paymentTransactionId,
        refundType: "partial",
        refundMethod: "razorpay",
        amount,
        reason,
        autoApproveAndProcess: true,
      });
      setReason("");
      setOk("Refund processed and posted to accounting ledger.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refund failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleRefund}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Process Customer Refund</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            required
            placeholder="Payment Transaction UUID"
            value={paymentTransactionId}
            onChange={(e) => setPaymentTransactionId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Refund Amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Process Refund
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Refund #</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialRefunds.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{r.refundNumber}</td>
                <td className="px-4 py-2.5">{r.reason}</td>
                <td className="px-4 py-2.5 text-right font-mono">{r.refundAmount}</td>
                <td className="px-4 py-2.5 capitalize">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PeriodsClient({ initialPeriods }: { initialPeriods: PeriodRow[] }) {
  const router = useRouter();
  const [code, setCode] = useState("2026-12");
  const [name, setName] = useState("December 2026");
  const [fiscalYear, setFiscalYear] = useState("2026-27");
  const [startDate, setStartDate] = useState("2026-12-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/periods", "POST", {
        code,
        name,
        fiscalYear,
        startDate,
        endDate,
      });
      setOk("Financial period created.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create period.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(periodId: string, action: "close" | "reopen") {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await postJson("/api/factory/accounts/periods", "PATCH", {
        periodId,
        action,
        notes: action === "reopen" ? "Authorized reopen" : "Month-end close",
      });
      setOk(`Period ${action === "close" ? "closed" : "reopened"}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update period.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <StatusAlert error={error} ok={ok} />
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Create Financial Period</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            required
            placeholder="Code (e.g. 2026-12)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Period Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Fiscal Year"
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Create Period
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Period Code</th>
              <th className="px-4 py-3">Fiscal Year</th>
              <th className="px-4 py-3">Start</th>
              <th className="px-4 py-3">End</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialPeriods.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2.5 font-mono text-xs">{p.periodCode}</td>
                <td className="px-4 py-2.5">{p.fiscalYear}</td>
                <td className="px-4 py-2.5">{p.startDate}</td>
                <td className="px-4 py-2.5">{p.endDate}</td>
                <td className="px-4 py-2.5 capitalize">{p.status}</td>
                <td className="px-4 py-2.5">
                  {p.status === "open" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggle(p.id, "close")}
                      className="text-xs font-medium text-amber-700 hover:underline"
                    >
                      Close Period
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggle(p.id, "reopen")}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Reopen
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

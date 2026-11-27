import * as XLSX from "xlsx";
import type { ContributionWithRelations, PurchaseComputed } from "./types";
import {
  formatAmountOrItems,
  formatContributionStatus,
  formatContributionType,
  formatDate,
  formatPaymentStatus,
  formatPhone,
} from "./format";

export const CONTRIBUTION_EXPORT_COLUMNS = [
  "Date",
  "Contributor Name",
  "Phone Number",
  "Contribution Type",
  "Status",
  "Amount / Item Details",
  "Amount",
  "Notes",
] as const;

export type ExportRow = {
  Date: string;
  "Contributor Name": string;
  "Phone Number": string;
  "Contribution Type": string;
  Status: string;
  "Amount / Item Details": string;
  Amount: number | "";
  Notes: string;
};

export const PURCHASE_EXPORT_COLUMNS = [
  "Item",
  "Vendor",
  "Purchase Date",
  "Due Date",
  "Total Amount",
  "Amount Paid",
  "Pending Amount",
  "Status",
  "Notes",
] as const;

export type PurchaseExportRow = {
  Item: string;
  Vendor: string;
  "Purchase Date": string;
  "Due Date": string;
  "Total Amount": number;
  "Amount Paid": number;
  "Pending Amount": number;
  Status: string;
  Notes: string;
};

export function contributionsToRows(
  contributions: ContributionWithRelations[]
): ExportRow[] {
  return contributions.map((c) => ({
    Date: formatDate(c.contribution_date),
    "Contributor Name": c.contributors.name,
    "Phone Number": formatPhone(c.contributors.phone),
    "Contribution Type": formatContributionType(c.contribution_type),
    Status: formatContributionStatus(c.status ?? "paid"),
    "Amount / Item Details": formatAmountOrItems(
      c.contribution_type,
      c.amount != null ? Number(c.amount) : null,
      c.contribution_items ?? []
    ),
    Amount:
      c.contribution_type === "money" && c.amount != null
        ? Number(c.amount)
        : "",
    Notes: c.notes ?? "",
  }));
}

export function purchasesToRows(
  purchases: PurchaseComputed[]
): PurchaseExportRow[] {
  return purchases.map((p) => ({
    Item: p.item_name,
    Vendor: p.vendor_name,
    "Purchase Date": formatDate(p.purchase_date),
    "Due Date": p.due_date ? formatDate(p.due_date) : "",
    "Total Amount": Number(p.total_amount),
    "Amount Paid": Number(p.amount_paid),
    "Pending Amount": Number(p.pending_amount),
    Status: formatPaymentStatus(p.status),
    Notes: p.notes ?? "",
  }));
}

function colWidth(header: string, rows: Record<string, unknown>[]): number {
  let max = header.length;
  for (const row of rows) {
    const value = row[header];
    const len = value == null || value === "" ? 0 : String(value).length;
    if (len > max) max = len;
  }
  return Math.min(Math.max(max + 2, 12), 48);
}

/** Build a worksheet with fixed header columns, widths, and Excel autofilter. */
function rowsToSheet(
  rows: Record<string, unknown>[],
  columns: readonly string[]
): XLSX.WorkSheet {
  const headerRow = [...columns];
  const dataRows = rows.map((row) =>
    columns.map((col) => {
      const value = row[col];
      return value === undefined || value === null ? "" : value;
    })
  );
  const worksheet = XLSX.utils.aoa_to_sheet([headerRow, ...dataRows]);
  const lastCol = XLSX.utils.encode_col(columns.length - 1);
  const lastRow = Math.max(rows.length, 0) + 1; // include header
  const range = `A1:${lastCol}${lastRow}`;
  worksheet["!ref"] = range;
  worksheet["!autofilter"] = { ref: range };
  worksheet["!cols"] = columns.map((col) => ({
    wch: colWidth(col, rows),
  }));
  return worksheet;
}

function sheetToWorkbook(
  worksheet: XLSX.WorkSheet,
  sheetName: string
): Buffer {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const buf = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  return Buffer.from(buf);
}

export function toCSV(rows: ExportRow[]): string {
  const worksheet = rowsToSheet(rows, CONTRIBUTION_EXPORT_COLUMNS);
  return XLSX.utils.sheet_to_csv(worksheet);
}

export function toXLSXBuffer(
  rows: ExportRow[],
  sheetName = "Contributions"
): Buffer {
  return sheetToWorkbook(
    rowsToSheet(rows, CONTRIBUTION_EXPORT_COLUMNS),
    sheetName
  );
}

export function purchasesToCSV(rows: PurchaseExportRow[]): string {
  const worksheet = rowsToSheet(rows, PURCHASE_EXPORT_COLUMNS);
  return XLSX.utils.sheet_to_csv(worksheet);
}

export function purchasesToXLSXBuffer(
  rows: PurchaseExportRow[],
  sheetName = "Purchases"
): Buffer {
  return sheetToWorkbook(rowsToSheet(rows, PURCHASE_EXPORT_COLUMNS), sheetName);
}

export function sortNameWise(
  contributions: ContributionWithRelations[]
): ContributionWithRelations[] {
  return [...contributions].sort((a, b) => {
    const nameCmp = a.contributors.name.localeCompare(b.contributors.name);
    if (nameCmp !== 0) return nameCmp;
    return b.contribution_date.localeCompare(a.contribution_date);
  });
}

export function sortDateWise(
  contributions: ContributionWithRelations[]
): ContributionWithRelations[] {
  return [...contributions].sort((a, b) =>
    b.contribution_date.localeCompare(a.contribution_date)
  );
}

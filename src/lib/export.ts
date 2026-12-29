import fs from "fs";
import path from "path";
import ExcelJS from "exceljs";
import * as XLSX from "xlsx";
import { BRAND_NAME, BRAND_SHORT } from "@/lib/brand";
import type { ContributionWithRelations, PurchaseComputed } from "./types";
import type { GoodsTrackingRow } from "./types";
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

export const GOODS_LINE_EXPORT_COLUMNS = [
  "Date",
  "Contributor",
  "Phone",
  "Item",
  "Quantity",
  "Unit",
  "Status",
  "Notes",
] as const;

export type GoodsLineExportRow = {
  Date: string;
  Contributor: string;
  Phone: string;
  Item: string;
  Quantity: number | string;
  Unit: string;
  Status: string;
  Notes: string;
};

export const GOODS_TARGET_EXPORT_COLUMNS = [
  "Item",
  "Unit",
  "Target quantity",
  "Received quantity",
  "Pending quantity",
] as const;

export type GoodsTargetExportRow = {
  Item: string;
  Unit: string;
  "Target quantity": number;
  "Received quantity": number;
  "Pending quantity": number;
};

/** Target vs received vs remaining (all contributions, catalog items only). */
export function goodsTargetProgressToRows(
  rows: GoodsTrackingRow[]
): GoodsTargetExportRow[] {
  return rows.map((row) => ({
    Item: row.goodsItem.name,
    Unit: row.unit,
    "Target quantity": row.targetQuantity,
    "Received quantity": row.totalContributed,
    "Pending quantity": row.remaining,
  }));
}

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

export type ExportMeta = {
  website?: string | null;
  scopeLabel?: string;
  fromDate?: string;
  toDate?: string;
  year?: string;
  month?: string;
  status?: string;
  /** ISO date strings from the exported rows, used when filters omit a range */
  dataDates?: string[];
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** One row per goods line item (includes pending and paid). */
export function goodsLinesToRows(
  contributions: ContributionWithRelations[]
): GoodsLineExportRow[] {
  const lines: GoodsLineExportRow[] = [];

  for (const c of contributions) {
    if (c.contribution_type !== "goods") continue;
    const status = formatContributionStatus(c.status ?? "paid");
    for (const item of c.contribution_items ?? []) {
      lines.push({
        Date: formatDate(c.contribution_date),
        Contributor: c.contributors.name,
        Phone: formatPhone(c.contributors.phone),
        Item: item.item_name,
        Quantity: item.quantity != null ? Number(item.quantity) : "",
        Unit: item.unit?.trim() ?? "",
        Status: status,
        Notes: c.notes ?? "",
      });
    }
  }

  return lines.sort((a, b) => b.Date.localeCompare(a.Date));
}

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

export function buildExportTimeframe(meta: ExportMeta = {}): string {
  if (meta.fromDate || meta.toDate) {
    const from = meta.fromDate ? formatDate(meta.fromDate) : "Start";
    const to = meta.toDate ? formatDate(meta.toDate) : "Present";
    return `${from} – ${to}`;
  }

  if (meta.year && meta.month) {
    const monthIndex = Number(meta.month) - 1;
    const monthName = MONTH_NAMES[monthIndex] ?? meta.month;
    return `${monthName} ${meta.year}`;
  }

  if (meta.year) return `Year ${meta.year}`;

  if (meta.month) {
    const monthIndex = Number(meta.month) - 1;
    const monthName = MONTH_NAMES[monthIndex] ?? meta.month;
    return monthName;
  }

  const dates = (meta.dataDates ?? []).filter(Boolean).sort();
  if (dates.length === 0) return "All available records";
  if (dates.length === 1) return formatDate(dates[0]);
  return `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}`;
}

function logoPath(): string {
  return path.join(process.cwd(), "public", "brand", "logo.jpg");
}

async function addBrandedSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  columns: readonly string[],
  rows: Record<string, unknown>[],
  meta: ExportMeta = {}
) {
  const worksheet = workbook.addWorksheet(sheetName.slice(0, 31), {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  const timeframe = buildExportTimeframe(meta);
  const generatedAt = formatDate(new Date().toISOString().slice(0, 10));

  // Reserve space for logo + title block
  worksheet.getRow(1).height = 18;
  worksheet.getRow(2).height = 18;
  worksheet.getRow(3).height = 18;
  worksheet.getRow(4).height = 14;

  worksheet.mergeCells("B1", "F1");
  worksheet.getCell("B1").value = BRAND_NAME;
  worksheet.getCell("B1").font = { bold: true, size: 14, name: "Calibri" };
  worksheet.getCell("B1").alignment = { vertical: "middle", wrapText: true };

  worksheet.mergeCells("B2", "F2");
  worksheet.getCell("B2").value = `Timeframe: ${timeframe}`;
  worksheet.getCell("B2").font = { size: 11 };

  if (meta.status) {
    worksheet.mergeCells("B3", "F3");
    worksheet.getCell("B3").value = `Status filter: ${meta.status}`;
    worksheet.getCell("B3").font = { size: 10, color: { argb: "FF555555" } };
  }

  worksheet.mergeCells("B4", "F4");
  worksheet.getCell("B4").value = `Generated on: ${generatedAt}`;
  worksheet.getCell("B4").font = { size: 10, color: { argb: "FF777777" } };

  try {
    if (fs.existsSync(logoPath())) {
      const imageId = workbook.addImage({
        filename: logoPath(),
        extension: "jpeg",
      });
      worksheet.addImage(imageId, {
        tl: { col: 0, row: 0 },
        ext: { width: 88, height: 88 },
        editAs: "oneCell",
      });
    }
  } catch {
    // Logo is optional — continue without it if unavailable
  }

  const headerRowIndex = 6;
  const headerRow = worksheet.getRow(headerRowIndex);
  columns.forEach((col, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = col;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFC45C26" },
    };
    cell.alignment = { vertical: "middle", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFDDDDDD" } },
      left: { style: "thin", color: { argb: "FFDDDDDD" } },
      bottom: { style: "thin", color: { argb: "FFDDDDDD" } },
      right: { style: "thin", color: { argb: "FFDDDDDD" } },
    };
  });
  headerRow.height = 20;

  rows.forEach((row, rowOffset) => {
    const excelRow = worksheet.getRow(headerRowIndex + 1 + rowOffset);
    columns.forEach((col, colIndex) => {
      const value = row[col];
      excelRow.getCell(colIndex + 1).value =
        value === undefined || value === null ? "" : (value as ExcelJS.CellValue);
    });
  });

  const lastDataRow = headerRowIndex + Math.max(rows.length, 0);
  if (rows.length > 0) {
    worksheet.autoFilter = {
      from: { row: headerRowIndex, column: 1 },
      to: { row: lastDataRow, column: columns.length },
    };
  }

  columns.forEach((col, index) => {
    let max = col.length;
    for (const row of rows) {
      const value = row[col];
      const len = value == null || value === "" ? 0 : String(value).length;
      if (len > max) max = len;
    }
    worksheet.getColumn(index + 1).width = Math.min(Math.max(max + 2, 12), 40);
  });
  // Keep first column wide enough under the logo block
  if ((worksheet.getColumn(1).width ?? 12) < 14) {
    worksheet.getColumn(1).width = 14;
  }
}

async function buildBrandedWorkbook(
  sheetName: string,
  columns: readonly string[],
  rows: Record<string, unknown>[],
  meta: ExportMeta = {},
  extraSheets: Array<{
    name: string;
    columns: readonly string[];
    rows: Record<string, unknown>[];
  }> = []
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRAND_SHORT;
  workbook.created = new Date();

  await addBrandedSheet(workbook, sheetName, columns, rows, meta);
  for (const sheet of extraSheets) {
    await addBrandedSheet(workbook, sheet.name, sheet.columns, sheet.rows, meta);
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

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
  const lastRow = Math.max(rows.length, 0) + 1;
  const range = `A1:${lastCol}${lastRow}`;
  worksheet["!ref"] = range;
  worksheet["!autofilter"] = { ref: range };
  return worksheet;
}

export function toCSV(rows: ExportRow[]): string {
  const worksheet = rowsToSheet(rows, CONTRIBUTION_EXPORT_COLUMNS);
  return XLSX.utils.sheet_to_csv(worksheet);
}

export function goodsTargetToCSV(rows: GoodsTargetExportRow[]): string {
  const worksheet = rowsToSheet(
    rows as unknown as Record<string, unknown>[],
    GOODS_TARGET_EXPORT_COLUMNS
  );
  return XLSX.utils.sheet_to_csv(worksheet);
}

export async function toGoodsTargetXLSXBuffer(
  rows: GoodsTargetExportRow[],
  meta: ExportMeta = {}
): Promise<Buffer> {
  return buildBrandedWorkbook(
    "Goods targets",
    GOODS_TARGET_EXPORT_COLUMNS,
    rows as unknown as Record<string, unknown>[],
    meta
  );
}

export async function toXLSXBuffer(
  rows: ExportRow[],
  sheetName = "Contributions",
  meta: ExportMeta = {},
  options: {
    goodsLineRows?: GoodsLineExportRow[];
    goodsTargetRows?: GoodsTargetExportRow[];
  } = {}
): Promise<Buffer> {
  const extraSheets: Array<{
    name: string;
    columns: readonly string[];
    rows: Record<string, unknown>[];
  }> = [];

  if ((options.goodsTargetRows?.length ?? 0) > 0) {
    extraSheets.push({
      name: "Goods targets",
      columns: GOODS_TARGET_EXPORT_COLUMNS,
      rows: options.goodsTargetRows as unknown as Record<string, unknown>[],
    });
  }
  if ((options.goodsLineRows?.length ?? 0) > 0) {
    extraSheets.push({
      name: "Goods lines",
      columns: GOODS_LINE_EXPORT_COLUMNS,
      rows: options.goodsLineRows as unknown as Record<string, unknown>[],
    });
  }

  return buildBrandedWorkbook(
    sheetName,
    CONTRIBUTION_EXPORT_COLUMNS,
    rows,
    meta,
    extraSheets
  );
}

export function purchasesToCSV(rows: PurchaseExportRow[]): string {
  const safeRows = rows.map((row) => ({
    ...row,
    Item: escapePurchaseCSVText(row.Item),
    Vendor: escapePurchaseCSVText(row.Vendor),
    Notes: escapePurchaseCSVText(row.Notes),
  }));
  const worksheet = rowsToSheet(safeRows, PURCHASE_EXPORT_COLUMNS);
  return "\uFEFF" + XLSX.utils.sheet_to_csv(worksheet);
}

function escapePurchaseCSVText(value: string): string {
  // Keep user-entered text from being interpreted as a spreadsheet formula.
  return /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u.test(value) ? `'${value}` : value;
}

export async function purchasesToXLSXBuffer(
  rows: PurchaseExportRow[],
  sheetName = "Purchases",
  meta: ExportMeta = {}
): Promise<Buffer> {
  return buildBrandedWorkbook(sheetName, PURCHASE_EXPORT_COLUMNS, rows, meta);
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

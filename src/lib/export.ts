import * as XLSX from "xlsx";
import type { ContributionWithRelations } from "./types";
import {
  formatAmountOrItems,
  formatContributionType,
  formatDate,
  formatPhone,
} from "./format";

export type ExportRow = {
  Date: string;
  "Contributor Name": string;
  "Phone Number": string;
  "Contribution Type": string;
  "Amount / Item Details": string;
  Amount: number | "";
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

export function toCSV(rows: ExportRow[]): string {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  return XLSX.utils.sheet_to_csv(worksheet);
}

export function toXLSXBuffer(rows: ExportRow[], sheetName = "Contributions"): Buffer {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  const buf = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  return Buffer.from(buf);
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

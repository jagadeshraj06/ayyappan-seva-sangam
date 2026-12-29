import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, verifyAccessToken } from "@/lib/auth";
import { getPurchasesForExport } from "@/lib/purchases";
import {
  purchasesToCSV,
  purchasesToRows,
  purchasesToXLSXBuffer,
} from "@/lib/export";
import type { PaymentStatus, PurchaseFilters } from "@/lib/types";

async function assertAccess() {
  const jar = await cookies();
  return verifyAccessToken(jar.get(ACCESS_COOKIE)?.value);
}

export async function GET(request: NextRequest) {
  if (!(await assertAccess())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const format = searchParams.get("format") || "xlsx";
  const scope = searchParams.get("scope") || "pending";

  const quick = searchParams.get("quick") || undefined;
  const filters: PurchaseFilters = {
    item: searchParams.get("item") || undefined,
    vendor: searchParams.get("vendor") || undefined,
    status: (searchParams.get("status") as PaymentStatus | undefined) || undefined,
    fromDate: searchParams.get("fromDate") || undefined,
    toDate: searchParams.get("toDate") || undefined,
    dueFrom: searchParams.get("dueFrom") || undefined,
    dueTo: searchParams.get("dueTo") || undefined,
    pendingOnly: false,
    overdueOnly: false,
  };

  if (scope === "pending") {
    filters.pendingOnly = true;
    filters.status = undefined;
  } else if (scope === "overdue") {
    filters.overdueOnly = true;
    filters.status = undefined;
  } else if (scope === "paid" || scope === "partially_paid") {
    filters.status = scope;
  } else if (scope === "filtered") {
    filters.pendingOnly = quick === "pending";
    filters.overdueOnly = quick === "overdue";
    if (filters.pendingOnly || filters.overdueOnly) filters.status = undefined;
  }

  try {
    const purchases = await getPurchasesForExport(filters);
    const rows = purchasesToRows(purchases);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `sangam-purchases-${scope}-${stamp}`;

    if (format === "csv") {
      const csv = purchasesToCSV(rows);
      return new NextResponse(csv, {
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}.csv"`,
        },
      });
    }

    const buffer = await purchasesToXLSXBuffer(
      rows,
      scope === "pending" ? "Pending" : "Purchases",
      {
        website: request.nextUrl.origin,
        scopeLabel: scope === "pending" ? "Pending purchases" : scope,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        status: filters.status,
        dataDates: purchases.map((p) => p.purchase_date),
      }
    );

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

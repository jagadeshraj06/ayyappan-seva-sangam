import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, verifyAccessToken } from "@/lib/auth";
import { getPurchases } from "@/lib/purchases";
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
  const format = (searchParams.get("format") || "xlsx") as "xlsx" | "csv";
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
    page: 1,
    pageSize: 10000,
  };

  if (scope === "pending") {
    filters.pendingOnly = true;
    filters.status = undefined;
  } else if (scope === "overdue") {
    filters.overdueOnly = true;
    filters.status = undefined;
  } else if (scope === "filtered") {
    filters.pendingOnly = quick === "pending";
    filters.overdueOnly = quick === "overdue";
  }

  try {
    const result = await getPurchases(filters);
    const rows = purchasesToRows(result.data);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `sangam-purchases-${scope}-${stamp}`;

    if (format === "csv") {
      const csv = purchasesToCSV(rows);
      return new NextResponse(csv, {
        headers: {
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
        dataDates: result.data.map((p) => p.purchase_date),
      }
    );

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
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

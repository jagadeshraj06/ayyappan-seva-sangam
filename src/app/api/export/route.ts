import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, verifyAccessToken } from "@/lib/auth";
import {
  getContributions,
  getContributorById,
  getGoodsTargetProgress,
} from "@/lib/queries";
import {
  contributionsToRows,
  goodsLinesToRows,
  goodsTargetProgressToRows,
  goodsTargetToCSV,
  sortDateWise,
  sortNameWise,
  toCSV,
  toGoodsTargetXLSXBuffer,
  toXLSXBuffer,
} from "@/lib/export";
import type {
  ContributionFilters,
  ContributionStatus,
  ContributionType,
} from "@/lib/types";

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
  const scope = searchParams.get("scope") || "all";

  const filters: ContributionFilters = {
    name: searchParams.get("name") || undefined,
    phone: searchParams.get("phone") || undefined,
    type: (searchParams.get("type") as ContributionType) || undefined,
    status: (searchParams.get("status") as ContributionStatus) || undefined,
    month: searchParams.get("month") || undefined,
    year: searchParams.get("year") || undefined,
    fromDate: searchParams.get("fromDate") || undefined,
    toDate: searchParams.get("toDate") || undefined,
    page: 1,
    pageSize: 10000,
  };

  try {
    if (scope === "goods-targets") {
      const goodsTargetRows = goodsTargetProgressToRows(
        await getGoodsTargetProgress()
      );
      const stamp = new Date().toISOString().slice(0, 10);
      const filename = `sri-sabari-giri-vasan-ayyappan-seva-sangam-goods-targets-${stamp}`;

      if (format === "csv") {
        const csv = goodsTargetToCSV(goodsTargetRows);
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="${filename}.csv"`,
          },
        });
      }

      const buffer = await toGoodsTargetXLSXBuffer(goodsTargetRows, {
        website: request.nextUrl.origin,
        scopeLabel: "goods-targets",
      });

      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
        },
      });
    }

    let contributions;

    if (scope === "contributor") {
      const contributorId = searchParams.get("contributorId");
      if (!contributorId) {
        return NextResponse.json(
          { error: "contributorId required" },
          { status: 400 }
        );
      }
      const data = await getContributorById(contributorId);
      if (!data) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      contributions = data.contributions;
    } else if (scope === "all") {
      const result = await getContributions({ page: 1, pageSize: 10000 });
      contributions = result.data;
    } else if (scope === "filtered") {
      const result = await getContributions({
        ...filters,
        page: 1,
        pageSize: 10000,
      });
      contributions = result.data;
    } else if (scope === "pending-goods") {
      const result = await getContributions({
        ...filters,
        type: "goods",
        status: "pending",
        page: 1,
        pageSize: 10000,
      });
      contributions = result.data;
    } else if (scope === "pending" || scope === "paid") {
      const result = await getContributions({
        ...filters,
        status: scope,
        page: 1,
        pageSize: 10000,
      });
      contributions = result.data;
    } else {
      let typeFilter = filters.type;
      if (scope === "money") typeFilter = "money";
      if (scope === "goods") typeFilter = "goods";

      const result = await getContributions({
        ...filters,
        type: typeFilter,
        page: 1,
        pageSize: 10000,
      });
      contributions = result.data;

      if (scope === "date") {
        contributions = sortDateWise(contributions);
      } else if (scope === "name") {
        contributions = sortNameWise(contributions);
      }
    }

    const rows = contributionsToRows(contributions);
    const goodsLineRows = goodsLinesToRows(contributions);
    const goodsTargetRows = goodsTargetProgressToRows(
      await getGoodsTargetProgress()
    );
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `sri-sabari-giri-vasan-ayyappan-seva-sangam-${scope}-${stamp}`;

    if (format === "csv") {
      const csv = toCSV(rows);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}.csv"`,
        },
      });
    }

    const exportStatus =
      filters.status ||
      (scope === "pending" || scope === "paid"
        ? scope
        : scope === "pending-goods"
          ? "pending"
          : undefined);

    const buffer = await toXLSXBuffer(
      rows,
      "Contributions",
      {
        website: request.nextUrl.origin,
        scopeLabel: scope,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        year: filters.year,
        month: filters.month,
        status: exportStatus,
        dataDates: contributions.map((c) => c.contribution_date),
      },
      { goodsLineRows, goodsTargetRows }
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

import { getSupabaseAdmin } from "@/lib/supabase/server";
import type {
  ContributionFilters,
  ContributionStatus,
  ContributionWithRelations,
  Contributor,
  ContributorSummary,
  DashboardStats,
  PaginatedResult,
} from "@/lib/types";
import { digitsOnly } from "@/lib/format";
import { isGoodsTrackingSchemaError } from "@/lib/goods-schema";
import { selectGoodsTracking } from "@/lib/goods-tracking";
import type { GoodsCatalogItem, GoodsTrackingRow } from "@/lib/types";

const CONTRIBUTION_SELECT = `
  *,
  contributors (*),
  contribution_items (*)
`;

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = getSupabaseAdmin();

  const [contributorsRes, moneyRes, goodsRes, pendingRes] = await Promise.all([
    supabase.from("contributors").select("id", { count: "exact", head: true }),
    supabase
      .from("contributions")
      .select("amount")
      .eq("contribution_type", "money"),
    supabase
      .from("contributions")
      .select("id", { count: "exact", head: true })
      .eq("contribution_type", "goods"),
    supabase
      .from("contributions")
      .select("amount, contribution_type")
      .eq("status", "pending"),
  ]);

  if (contributorsRes.error) throw new Error(contributorsRes.error.message);
  if (moneyRes.error) throw new Error(moneyRes.error.message);
  if (goodsRes.error) throw new Error(goodsRes.error.message);
  if (pendingRes.error) throw new Error(pendingRes.error.message);

  const totalCashAmount = (moneyRes.data ?? []).reduce(
    (sum, row) => sum + Number(row.amount ?? 0),
    0
  );
  const pendingRows = pendingRes.data ?? [];
  const pendingMoney = pendingRows.filter(
    (row) => row.contribution_type === "money"
  );
  const pendingGoodsCount = pendingRows.filter(
    (row) => row.contribution_type === "goods"
  ).length;
  const pendingMoneyAmount = pendingMoney.reduce(
    (sum, row) => sum + Number(row.amount ?? 0),
    0
  );

  return {
    totalAmountReceived: totalCashAmount,
    totalContributors: contributorsRes.count ?? 0,
    totalCashAmount,
    totalCashCount: moneyRes.data?.length ?? 0,
    totalGoodsCount: goodsRes.count ?? 0,
    pendingMoneyAmount,
    pendingCount: pendingRows.length,
    pendingMoneyCount: pendingMoney.length,
    pendingGoodsCount,
  };
}

export async function getRecentContributions(
  limit = 8
): Promise<ContributionWithRelations[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("contributions")
    .select(CONTRIBUTION_SELECT)
    .order("contribution_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as ContributionWithRelations[];
}

function applyContributionFilters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
  filters: ContributionFilters
) {
  if (filters.type) {
    query = query.eq("contribution_type", filters.type);
  }
  if (filters.status) {
    query = query.eq("status", filters.status);
  }
  if (filters.fromDate) {
    query = query.gte("contribution_date", filters.fromDate);
  }
  if (filters.toDate) {
    query = query.lte("contribution_date", filters.toDate);
  }
  if (filters.year) {
    const y = filters.year;
    query = query.gte("contribution_date", `${y}-01-01`).lte("contribution_date", `${y}-12-31`);
  }
  if (filters.month && filters.year) {
    const m = filters.month.padStart(2, "0");
    const y = filters.year;
    const lastDay = new Date(Number(y), Number(m), 0).getDate();
    query = query
      .gte("contribution_date", `${y}-${m}-01`)
      .lte("contribution_date", `${y}-${m}-${String(lastDay).padStart(2, "0")}`);
  } else if (filters.month && !filters.year) {
    const m = filters.month.padStart(2, "0");
    // Filter by month across years using like pattern on date string is awkward;
    // use extracted month via filter on date range isn't possible simply — fetch and filter client-side fallback
    // Prefer requiring year when month set; still support by using RPC or post-filter.
    // We'll post-filter month-only in getContributions.
  }
  return query;
}

export async function getContributions(
  filters: ContributionFilters = {}
): Promise<PaginatedResult<ContributionWithRelations>> {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(10000, Math.max(1, filters.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // If name/phone search, first find matching contributor ids
  let contributorIds: string[] | null = null;
  if (filters.name || filters.phone) {
    let cQuery = supabase.from("contributors").select("id");
    if (filters.name) {
      cQuery = cQuery.ilike("name", `%${filters.name.trim()}%`);
    }
    if (filters.phone) {
      const digits = digitsOnly(filters.phone);
      cQuery = cQuery.ilike("phone", `%${digits || filters.phone.trim()}%`);
    }
    const { data: contributors, error } = await cQuery;
    if (error) throw new Error(error.message);
    contributorIds = (contributors ?? []).map((c) => c.id);
    if (contributorIds.length === 0) {
      return { data: [], total: 0, page, pageSize, totalPages: 0 };
    }
  }

  let query = supabase
    .from("contributions")
    .select(CONTRIBUTION_SELECT, { count: "exact" });

  query = applyContributionFilters(query, filters);

  if (contributorIds) {
    query = query.in("contributor_id", contributorIds);
  }

  // Month-only without year: filter in SQL via date parts is limited; use gte/lte per year not possible.
  // Use filter after if needed — for month+year already handled.
  if (filters.month && !filters.year) {
    // Fetch all matching then filter — for correctness on private small datasets
    const { data, error } = await query
      .order("contribution_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const month = filters.month.padStart(2, "0");
    const filtered = ((data ?? []) as ContributionWithRelations[]).filter((row) =>
      row.contribution_date.slice(5, 7) === month
    );
    const total = filtered.length;
    const pageData = filtered.slice(from, from + pageSize);
    return {
      data: pageData,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 0,
    };
  }

  const { data, error, count } = await query
    .order("contribution_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw new Error(error.message);

  const total = count ?? 0;
  return {
    data: (data ?? []) as ContributionWithRelations[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 0,
  };
}

export async function getContributionById(
  id: string
): Promise<ContributionWithRelations | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("contributions")
    .select(CONTRIBUTION_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as ContributionWithRelations | null;
}

export async function searchContributors(query: string): Promise<
  (Contributor & { contribution_count: number })[]
> {
  const supabase = getSupabaseAdmin();
  const q = query.trim();
  if (!q) return [];

  const { data, error } = await supabase
    .from("contributors")
    .select("*, contributions(id)")
    .or(`name.ilike.%${q}%,phone.ilike.%${digitsOnly(q) || q}%`)
    .order("name")
    .limit(10);

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const { contributions, ...rest } = row as Contributor & {
      contributions: { id: string }[];
    };
    return {
      ...rest,
      contribution_count: contributions?.length ?? 0,
    };
  });
}

export async function getContributors(
  search?: string,
  page = 1,
  pageSize = 20
): Promise<PaginatedResult<ContributorSummary>> {
  const supabase = getSupabaseAdmin();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("contributors")
    .select(
      "*, contributions(id, contribution_type, amount, contribution_date, status)",
      { count: "exact" }
    );

  if (search?.trim()) {
    const s = search.trim();
    query = query.or(`name.ilike.%${s}%,phone.ilike.%${digitsOnly(s) || s}%`);
  }

  const { data, error, count } = await query
    .order("name")
    .range(from, to);

  if (error) throw new Error(error.message);

  const summaries: ContributorSummary[] = (data ?? []).map((row) => {
    const contributions = (row.contributions ?? []) as {
      id: string;
      contribution_type: string;
      amount: number | null;
      contribution_date: string;
      status?: string | null;
    }[];
    const money = contributions.filter((c) => c.contribution_type === "money");
    const goods = contributions.filter((c) => c.contribution_type === "goods");
    const pending_count = contributions.filter(
      (c) => (c.status ?? "paid") === "pending"
    ).length;
    const paid_count = contributions.length - pending_count;
    const dates = contributions.map((c) => c.contribution_date).sort();
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      created_at: row.created_at,
      updated_at: row.updated_at,
      total_money: money.reduce((s, c) => s + Number(c.amount ?? 0), 0),
      contribution_count: contributions.length,
      goods_count: goods.length,
      paid_count,
      pending_count,
      status: (pending_count > 0 ? "pending" : "paid") as ContributionStatus,
      first_contribution_date: dates[0] ?? null,
      latest_contribution_date: dates[dates.length - 1] ?? null,
    };
  });

  const total = count ?? 0;
  return {
    data: summaries,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 0,
  };
}

export async function getContributorById(id: string): Promise<{
  contributor: Contributor;
  contributions: ContributionWithRelations[];
  totalMoney: number;
  goodsLabels: string[];
} | null> {
  const supabase = getSupabaseAdmin();
  const { data: contributor, error } = await supabase
    .from("contributors")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!contributor) return null;

  const { data: contributions, error: cErr } = await supabase
    .from("contributions")
    .select(CONTRIBUTION_SELECT)
    .eq("contributor_id", id)
    .order("contribution_date", { ascending: false });

  if (cErr) throw new Error(cErr.message);

  const list = (contributions ?? []) as ContributionWithRelations[];
  const totalMoney = list
    .filter((c) => c.contribution_type === "money")
    .reduce((s, c) => s + Number(c.amount ?? 0), 0);
  const goodsLabels = Array.from(
    new Set(
      list
        .flatMap((c) => c.contribution_items ?? [])
        .map((i) => i.item_name)
        .filter(Boolean)
    )
  );

  return {
    contributor: contributor as Contributor,
    contributions: list,
    totalMoney,
    goodsLabels,
  };
}

export interface ReportFilters {
  fromDate?: string;
  toDate?: string;
  year?: string;
  month?: string;
  status?: "pending" | "paid" | "";
}

function reportDateBounds(filters: ReportFilters) {
  let from = filters.fromDate;
  let to = filters.toDate;
  if (filters.year && filters.month) {
    const m = filters.month.padStart(2, "0");
    const y = filters.year;
    const lastDay = new Date(Number(y), Number(m), 0).getDate();
    from = `${y}-${m}-01`;
    to = `${y}-${m}-${String(lastDay).padStart(2, "0")}`;
  } else if (filters.year) {
    from = `${filters.year}-01-01`;
    to = `${filters.year}-12-31`;
  }
  return { from, to };
}

/** Catalog targets with received / remaining from all goods contributions. */
export async function getGoodsTargetProgress(): Promise<GoodsTrackingRow[]> {
  const supabase = getSupabaseAdmin();
  const [goodsRes, contribRes] = await Promise.all([
    supabase.from("goods_items").select("*").order("name", { ascending: true }),
    getContributions({ page: 1, pageSize: 10000 }),
  ]);

  if (goodsRes.error && isGoodsTrackingSchemaError(goodsRes.error)) {
    return [];
  }
  if (goodsRes.error) throw new Error(goodsRes.error.message);

  const catalog = (goodsRes.data ?? []).map((row) => ({
    ...row,
    target_quantity: Number(row.target_quantity),
  })) as GoodsCatalogItem[];

  return selectGoodsTracking(catalog, contribRes.data);
}

export async function getReportData(filters: ReportFilters = {}) {
  const supabase = getSupabaseAdmin();
  const { from, to } = reportDateBounds(filters);

  let query = supabase.from("contributions").select(CONTRIBUTION_SELECT);
  if (from) query = query.gte("contribution_date", from);
  if (to) query = query.lte("contribution_date", to);
  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query
    .order("contribution_date", { ascending: false });

  if (error) throw new Error(error.message);

  const contributions = (data ?? []) as ContributionWithRelations[];

  const totalMoney = contributions
    .filter((c) => c.contribution_type === "money")
    .reduce((s, c) => s + Number(c.amount ?? 0), 0);

  const contributorMap = new Map<
    string,
    { name: string; phone: string | null; total: number; count: number }
  >();
  for (const c of contributions.filter((x) => x.contribution_type === "money")) {
    const id = c.contributor_id;
    const existing = contributorMap.get(id) ?? {
      name: c.contributors.name,
      phone: c.contributors.phone,
      total: 0,
      count: 0,
    };
    existing.total += Number(c.amount ?? 0);
    existing.count += 1;
    contributorMap.set(id, existing);
  }

  const dateMap = new Map<
    string,
    { money: number; goodsCount: number; count: number }
  >();
  for (const c of contributions) {
    const d = c.contribution_date;
    const existing = dateMap.get(d) ?? { money: 0, goodsCount: 0, count: 0 };
    existing.count += 1;
    if (c.contribution_type === "money") {
      existing.money += Number(c.amount ?? 0);
    } else {
      existing.goodsCount += c.contribution_items?.length ?? 0;
    }
    dateMap.set(d, existing);
  }

  const goodsItems = contributions
    .filter((c) => c.contribution_type === "goods")
    .flatMap((c) =>
      (c.contribution_items ?? []).map((item) => ({
        date: c.contribution_date,
        contributor: c.contributors.name,
        phone: c.contributors.phone,
        item_name: item.item_name,
        quantity: item.quantity,
        unit: item.unit ?? null,
        status: c.status ?? "paid",
        contribution_id: c.id,
        notes: c.notes,
      }))
    );

  const monthMap = new Map<
    string,
    { money: number; goodsCount: number; count: number }
  >();
  for (const c of contributions) {
    const key = c.contribution_date.slice(0, 7);
    const existing = monthMap.get(key) ?? { money: 0, goodsCount: 0, count: 0 };
    existing.count += 1;
    if (c.contribution_type === "money") {
      existing.money += Number(c.amount ?? 0);
    } else {
      existing.goodsCount += c.contribution_items?.length ?? 0;
    }
    monthMap.set(key, existing);
  }

  return {
    contributions,
    totalMoney,
    contributorWise: Array.from(contributorMap.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.total - a.total),
    dateWise: Array.from(dateMap.entries())
      .map(([date, v]) => ({ date, ...v }))
      .sort((a, b) => b.date.localeCompare(a.date)),
    goodsItems,
    monthly: Array.from(monthMap.entries())
      .map(([month, v]) => ({ month, ...v }))
      .sort((a, b) => b.month.localeCompare(a.month)),
  };
}

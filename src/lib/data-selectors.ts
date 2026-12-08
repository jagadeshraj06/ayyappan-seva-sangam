import { digitsOnly } from "@/lib/format";
import type {
  ContributionFilters,
  ContributionStatus,
  ContributionWithRelations,
  Contributor,
  ContributorSummary,
  DashboardStats,
  PaginatedResult,
  PurchaseComputed,
  PurchaseFilters,
  PurchaseDashboardStats,
} from "@/lib/types";
import type { ReportFilters } from "@/lib/queries";

function paginate<T>(
  items: T[],
  page = 1,
  pageSize = 20
): PaginatedResult<T> {
  const size = Math.max(1, pageSize);
  const total = items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / size);
  const requested = Number.isFinite(page) ? Math.floor(page) : 1;
  const safePage =
    totalPages === 0 ? 1 : Math.min(Math.max(1, requested), totalPages);
  const start = (safePage - 1) * size;
  return {
    data: items.slice(start, start + size),
    total,
    page: safePage,
    pageSize: size,
    totalPages,
  };
}

export function selectDashboardStats(
  contributions: ContributionWithRelations[],
  _contributors?: Contributor[]
): DashboardStats {
  const money = contributions.filter((c) => c.contribution_type === "money");
  const goods = contributions.filter((c) => c.contribution_type === "goods");
  const pending = contributions.filter(
    (c) => (c.status ?? "paid") === "pending"
  );
  const pendingMoney = pending.filter((c) => c.contribution_type === "money");
  const pendingGoods = pending.filter((c) => c.contribution_type === "goods");
  const totalCashAmount = money.reduce(
    (s, c) => s + Number(c.amount ?? 0),
    0
  );
  const pendingMoneyAmount = pendingMoney.reduce(
    (s, c) => s + Number(c.amount ?? 0),
    0
  );
  const activeContributorIds = new Set(
    contributions.map((c) => c.contributor_id).filter(Boolean)
  );
  return {
    totalAmountReceived: totalCashAmount,
    totalContributors: activeContributorIds.size,
    totalCashAmount,
    totalCashCount: money.length,
    totalGoodsCount: goods.length,
    pendingMoneyAmount,
    pendingCount: pending.length,
    pendingMoneyCount: pendingMoney.length,
    pendingGoodsCount: pendingGoods.length,
  };
}

export function selectRecentContributions(
  contributions: ContributionWithRelations[],
  limit = 8
) {
  return contributions.slice(0, limit);
}

export function filterContributions(
  contributions: ContributionWithRelations[],
  filters: ContributionFilters = {}
): PaginatedResult<ContributionWithRelations> {
  let rows = [...contributions];

  if (filters.type) {
    rows = rows.filter((c) => c.contribution_type === filters.type);
  }
  if (filters.status) {
    rows = rows.filter((c) => (c.status ?? "paid") === filters.status);
  }
  if (filters.name?.trim()) {
    const q = filters.name.trim().toLowerCase();
    rows = rows.filter((c) =>
      c.contributors.name.toLowerCase().includes(q)
    );
  }
  if (filters.phone?.trim()) {
    const q = digitsOnly(filters.phone) || filters.phone.trim();
    rows = rows.filter((c) =>
      digitsOnly(c.contributors.phone ?? "").includes(q)
    );
  }
  if (filters.fromDate) {
    rows = rows.filter((c) => c.contribution_date >= filters.fromDate!);
  }
  if (filters.toDate) {
    rows = rows.filter((c) => c.contribution_date <= filters.toDate!);
  }
  if (filters.year && filters.month) {
    const prefix = `${filters.year}-${filters.month.padStart(2, "0")}`;
    rows = rows.filter((c) => c.contribution_date.startsWith(prefix));
  } else if (filters.year) {
    rows = rows.filter((c) => c.contribution_date.startsWith(filters.year!));
  } else if (filters.month) {
    const month = filters.month.padStart(2, "0");
    rows = rows.filter((c) => c.contribution_date.slice(5, 7) === month);
  }

  return paginate(rows, filters.page, filters.pageSize ?? 20);
}

export function selectContributorSummaries(
  contributors: Contributor[],
  contributions: ContributionWithRelations[],
  search?: string,
  page = 1,
  pageSize = 20
): PaginatedResult<ContributorSummary> {
  const q = search?.trim().toLowerCase() ?? "";
  const qDigits = search ? digitsOnly(search) : "";

  let list = contributors.filter((c) => {
    if (!q) return true;
    const nameMatch = c.name.toLowerCase().includes(q);
    const phoneMatch = qDigits
      ? digitsOnly(c.phone ?? "").includes(qDigits)
      : (c.phone ?? "").toLowerCase().includes(q);
    return nameMatch || phoneMatch;
  });

  const summaries: ContributorSummary[] = list
    .map((c) => {
      const theirs = contributions.filter((x) => x.contributor_id === c.id);
      const money = theirs.filter((x) => x.contribution_type === "money");
      const goods = theirs.filter((x) => x.contribution_type === "goods");
      const pending_count = theirs.filter(
        (x) => (x.status ?? "paid") === "pending"
      ).length;
      const paid_count = theirs.length - pending_count;
      const dates = theirs.map((x) => x.contribution_date).sort();
      return {
        ...c,
        total_money: money.reduce((s, x) => s + Number(x.amount ?? 0), 0),
        contribution_count: theirs.length,
        goods_count: goods.length,
        paid_count,
        pending_count,
        status: (pending_count > 0 ? "pending" : "paid") as ContributionStatus,
        first_contribution_date: dates[0] ?? null,
        latest_contribution_date: dates[dates.length - 1] ?? null,
      };
    })
    // Hide people with no remaining contributions (e.g. after delete)
    .filter((c) => c.contribution_count > 0);

  summaries.sort((a, b) => a.name.localeCompare(b.name));
  return paginate(summaries, page, pageSize);
}

export function selectContributorDetail(
  id: string,
  contributors: Contributor[],
  contributions: ContributionWithRelations[]
) {
  const contributor = contributors.find((c) => c.id === id);
  if (!contributor) return null;
  const list = contributions.filter((c) => c.contributor_id === id);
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
  return { contributor, contributions: list, totalMoney, goodsLabels };
}

export function selectPurchaseStats(
  purchases: PurchaseComputed[]
): PurchaseDashboardStats {
  return {
    totalPurchases: purchases.length,
    totalPurchaseValue: purchases.reduce((s, p) => s + p.total_amount, 0),
    totalAmountPaid: purchases.reduce((s, p) => s + p.amount_paid, 0),
    totalPendingAmount: purchases.reduce((s, p) => s + p.pending_amount, 0),
    overdueCount: purchases.filter((p) => p.status === "overdue").length,
    dueSoonCount: purchases.filter((p) => p.is_due_soon).length,
  };
}

export function filterPurchases<T extends PurchaseComputed>(
  purchases: T[],
  filters: PurchaseFilters = {}
): PaginatedResult<T> {
  let rows = [...purchases];

  if (filters.item?.trim()) {
    const q = filters.item.trim().toLowerCase();
    rows = rows.filter((p) => p.item_name.toLowerCase().includes(q));
  }
  if (filters.vendor?.trim()) {
    const q = filters.vendor.trim().toLowerCase();
    rows = rows.filter((p) => p.vendor_name.toLowerCase().includes(q));
  }
  if (filters.fromDate) {
    rows = rows.filter((p) => p.purchase_date >= filters.fromDate!);
  }
  if (filters.toDate) {
    rows = rows.filter((p) => p.purchase_date <= filters.toDate!);
  }
  if (filters.dueFrom) {
    rows = rows.filter(
      (p) => p.due_date != null && p.due_date >= filters.dueFrom!
    );
  }
  if (filters.dueTo) {
    rows = rows.filter(
      (p) => p.due_date != null && p.due_date <= filters.dueTo!
    );
  }
  if (filters.overdueOnly) {
    rows = rows.filter((p) => p.status === "overdue");
  } else if (filters.pendingOnly) {
    rows = rows.filter((p) => p.pending_amount > 0);
  } else if (filters.status) {
    rows = rows.filter((p) => p.status === filters.status);
  }

  return paginate(rows, filters.page, filters.pageSize ?? 20);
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

export function selectReportData(
  all: ContributionWithRelations[],
  filters: ReportFilters = {}
) {
  const { from, to } = reportDateBounds(filters);
  let contributions = [...all];
  if (from) contributions = contributions.filter((c) => c.contribution_date >= from);
  if (to) contributions = contributions.filter((c) => c.contribution_date <= to);
  if (filters.status) {
    contributions = contributions.filter(
      (c) => (c.status ?? "paid") === filters.status
    );
  }

  const totalMoney = contributions
    .filter((c) => c.contribution_type === "money")
    .reduce((s, c) => s + Number(c.amount ?? 0), 0);

  const contributorMap = new Map<
    string,
    { name: string; phone: string | null; total: number; count: number }
  >();
  for (const c of contributions.filter((x) => x.contribution_type === "money")) {
    const existing = contributorMap.get(c.contributor_id) ?? {
      name: c.contributors.name,
      phone: c.contributors.phone,
      total: 0,
      count: 0,
    };
    existing.total += Number(c.amount ?? 0);
    existing.count += 1;
    contributorMap.set(c.contributor_id, existing);
  }

  const dateMap = new Map<
    string,
    { money: number; goodsCount: number; count: number }
  >();
  for (const c of contributions) {
    const existing = dateMap.get(c.contribution_date) ?? {
      money: 0,
      goodsCount: 0,
      count: 0,
    };
    existing.count += 1;
    if (c.contribution_type === "money") {
      existing.money += Number(c.amount ?? 0);
    } else {
      existing.goodsCount += c.contribution_items?.length ?? 0;
    }
    dateMap.set(c.contribution_date, existing);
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
        status: (c.status ?? "paid") as ContributionStatus,
        contribution_id: c.id,
        notes: c.notes,
      }))
    );

  const pendingGoodsLines = goodsItems.filter((g) => g.status === "pending");

  const monthMap = new Map<
    string,
    { money: number; goodsCount: number; count: number }
  >();
  for (const c of contributions) {
    const key = c.contribution_date.slice(0, 7);
    const existing = monthMap.get(key) ?? {
      money: 0,
      goodsCount: 0,
      count: 0,
    };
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
    pendingGoodsLines,
    pendingGoodsContributions: contributions.filter(
      (c) =>
        c.contribution_type === "goods" && (c.status ?? "paid") === "pending"
    ).length,
    monthly: Array.from(monthMap.entries())
      .map(([month, v]) => ({ month, ...v }))
      .sort((a, b) => b.month.localeCompare(a.month)),
  };
}

export function searchContributorsLocal(
  contributors: Contributor[],
  contributions: ContributionWithRelations[],
  query: string
) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const qDigits = digitsOnly(query);

  return contributors
    .filter((c) => {
      const nameMatch = c.name.toLowerCase().includes(q);
      const phoneMatch = qDigits
        ? digitsOnly(c.phone ?? "").includes(qDigits)
        : (c.phone ?? "").toLowerCase().includes(q);
      return nameMatch || phoneMatch;
    })
    .slice(0, 10)
    .map((c) => ({
      ...c,
      contribution_count: contributions.filter((x) => x.contributor_id === c.id)
        .length,
    }));
}

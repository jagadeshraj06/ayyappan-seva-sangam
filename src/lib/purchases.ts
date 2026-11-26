import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  computePaymentStatus,
  isDueSoon,
} from "@/lib/format";
import type {
  PaginatedResult,
  PaymentStatus,
  Purchase,
  PurchaseComputed,
  PurchaseDashboardStats,
  PurchaseFilters,
  PurchasePayment,
  PurchaseWithPayments,
} from "@/lib/types";

const RECEIPT_BUCKET = "purchase-receipts";
const DUE_SOON_DAYS = 7;

type PurchaseRow = Purchase & {
  purchase_payments?: PurchasePayment[] | null;
};

function sumPayments(payments: PurchasePayment[] | null | undefined): number {
  return (payments ?? []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
}

export function enrichPurchase(row: PurchaseRow): PurchaseComputed {
  const payments = row.purchase_payments ?? [];
  const amount_paid = sumPayments(payments);
  const total = Number(row.total_amount) || 0;
  const pending_amount = Math.max(0, total - amount_paid);
  const status = computePaymentStatus(total, amount_paid, row.due_date);

  return {
    ...row,
    total_amount: total,
    amount_paid,
    pending_amount,
    status,
    is_due_soon:
      status !== "paid" && isDueSoon(row.due_date, DUE_SOON_DAYS),
    purchase_payments: payments,
  };
}

function matchesStatusFilter(
  purchase: PurchaseComputed,
  status?: PaymentStatus | "",
  pendingOnly?: boolean,
  overdueOnly?: boolean
): boolean {
  if (overdueOnly) return purchase.status === "overdue";
  if (pendingOnly) return purchase.pending_amount > 0;
  if (status) return purchase.status === status;
  return true;
}

async function signedUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error) return null;
  return data.signedUrl;
}

export async function uploadPurchaseFile(
  file: File,
  folder: "bills" | "receipts"
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const safeExt = ["jpg", "jpeg", "png", "webp", "gif", "pdf"].includes(ext)
    ? ext
    : "bin";
  const path = `${folder}/${crypto.randomUUID()}.${safeExt}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .upload(path, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) throw new Error(error.message);
  return path;
}

export async function deletePurchaseFile(path: string | null | undefined) {
  if (!path) return;
  const supabase = getSupabaseAdmin();
  await supabase.storage.from(RECEIPT_BUCKET).remove([path]);
}

export async function getPurchaseDashboardStats(): Promise<PurchaseDashboardStats> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("purchases")
    .select("*, purchase_payments(*)");

  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as PurchaseRow[]).map(enrichPurchase);

  return {
    totalPurchases: rows.length,
    totalPurchaseValue: rows.reduce((s, p) => s + p.total_amount, 0),
    totalAmountPaid: rows.reduce((s, p) => s + p.amount_paid, 0),
    totalPendingAmount: rows.reduce((s, p) => s + p.pending_amount, 0),
    overdueCount: rows.filter((p) => p.status === "overdue").length,
    dueSoonCount: rows.filter((p) => p.is_due_soon).length,
  };
}

export async function getPurchases(
  filters: PurchaseFilters = {}
): Promise<PaginatedResult<PurchaseComputed>> {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(10000, Math.max(1, filters.pageSize ?? 20));

  let query = supabase
    .from("purchases")
    .select("*, purchase_payments(*)")
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters.item?.trim()) {
    query = query.ilike("item_name", `%${filters.item.trim()}%`);
  }
  if (filters.vendor?.trim()) {
    query = query.ilike("vendor_name", `%${filters.vendor.trim()}%`);
  }
  if (filters.fromDate) {
    query = query.gte("purchase_date", filters.fromDate);
  }
  if (filters.toDate) {
    query = query.lte("purchase_date", filters.toDate);
  }
  if (filters.dueFrom) {
    query = query.gte("due_date", filters.dueFrom);
  }
  if (filters.dueTo) {
    query = query.lte("due_date", filters.dueTo);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = ((data ?? []) as PurchaseRow[]).map(enrichPurchase);
  rows = rows.filter((p) =>
    matchesStatusFilter(
      p,
      filters.status,
      filters.pendingOnly,
      filters.overdueOnly
    )
  );

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    data: rows.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages: total === 0 ? 0 : totalPages,
  };
}

export async function getPurchaseById(
  id: string
): Promise<PurchaseWithPayments | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("purchases")
    .select("*, purchase_payments(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const enriched = enrichPurchase(data as PurchaseRow);
  const payments = [...(enriched.purchase_payments ?? [])].sort((a, b) =>
    a.payment_date < b.payment_date
      ? 1
      : a.payment_date > b.payment_date
        ? -1
        : a.created_at < b.created_at
          ? 1
          : -1
  );

  const bill_url = await signedUrl(enriched.bill_path);
  const payment_receipt_urls: Record<string, string | null> = {};
  await Promise.all(
    payments.map(async (p) => {
      payment_receipt_urls[p.id] = await signedUrl(p.receipt_path);
    })
  );

  return {
    ...enriched,
    purchase_payments: payments,
    bill_url,
    payment_receipt_urls,
  };
}

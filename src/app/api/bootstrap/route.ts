import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, verifyAccessToken } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { enrichPurchase } from "@/lib/purchases";
import { isGoodsTrackingSchemaError } from "@/lib/goods-schema";
import type {
  ContributionWithRelations,
  Contributor,
  GoodsCatalogItem,
  Purchase,
  PurchasePayment,
  PurchaseWithPayments,
} from "@/lib/types";

const CONTRIBUTION_SELECT = `
  *,
  contributors (*),
  contribution_items (*)
`;

const RECEIPT_BUCKET = "purchase-receipts";

async function signedUrl(path: string | null | undefined) {
  if (!path) return null;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error) return null;
  return data.signedUrl;
}

export async function GET() {
  const jar = await cookies();
  if (!verifyAccessToken(jar.get(ACCESS_COOKIE)?.value)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();

    const [contributionsRes, contributorsRes, purchasesRes, goodsItemsRes] =
      await Promise.all([
        supabase
          .from("contributions")
          .select(CONTRIBUTION_SELECT)
          .order("contribution_date", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase.from("contributors").select("*").order("name"),
        supabase
          .from("purchases")
          .select("*, purchase_payments(*)")
          .order("purchase_date", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("goods_items")
          .select("*")
          .order("name", { ascending: true }),
      ]);

    if (contributionsRes.error) throw new Error(contributionsRes.error.message);
    if (contributorsRes.error) throw new Error(contributorsRes.error.message);
    if (purchasesRes.error) throw new Error(purchasesRes.error.message);

    if (goodsItemsRes.error && !isGoodsTrackingSchemaError(goodsItemsRes.error)) {
      throw new Error(goodsItemsRes.error.message);
    }
    const goodsTrackingReady = !goodsItemsRes.error;

    // Drop contributors with no remaining contributions (orphans after deletes)
    const activeContributorIds = new Set(
      (contributionsRes.data ?? []).map((c) => c.contributor_id).filter(Boolean)
    );
    const orphanIds = (contributorsRes.data ?? [])
      .filter((c) => !activeContributorIds.has(c.id))
      .map((c) => c.id);
    if (orphanIds.length > 0) {
      await supabase.from("contributors").delete().in("id", orphanIds);
    }
    const contributors = (contributorsRes.data ?? []).filter((c) =>
      activeContributorIds.has(c.id)
    );

    const purchases: PurchaseWithPayments[] = await Promise.all(
      (purchasesRes.data ?? []).map(async (row) => {
        const enriched = enrichPurchase(
          row as Purchase & { purchase_payments?: PurchasePayment[] | null }
        );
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
      })
    );

    const goodsItems = goodsItemsRes.error
      ? ([] as GoodsCatalogItem[])
      : ((goodsItemsRes.data ?? []).map((row) => ({
          ...row,
          target_quantity: Number(row.target_quantity),
        })) as GoodsCatalogItem[]);

    return NextResponse.json({
      contributions: (contributionsRes.data ?? []) as ContributionWithRelations[],
      contributors: contributors as Contributor[],
      purchases,
      goodsItems,
      goodsTrackingReady,
      fetchedAt: new Date().toISOString(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

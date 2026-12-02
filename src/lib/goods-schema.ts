/** True when goods tracking tables/columns are not on the database yet (migration 004). */
export function isGoodsTrackingSchemaError(
  error: { message?: string; code?: string } | null | undefined
): boolean {
  if (!error?.message) return false;
  const msg = error.message.toLowerCase();
  if (msg.includes("goods_items") && msg.includes("schema cache")) return true;
  if (msg.includes("goods_items") && msg.includes("does not exist")) return true;
  if (msg.includes("could not find") && msg.includes("goods_items")) return true;
  if (msg.includes("goods_item_id") && msg.includes("schema cache")) return true;
  if (msg.includes("column") && msg.includes("goods_item_id")) return true;
  return false;
}
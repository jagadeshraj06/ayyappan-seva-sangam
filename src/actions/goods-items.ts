"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { goodsCatalogItemSchema } from "@/lib/validations";
import type { ActionResult } from "@/lib/types";
import { isGoodsTrackingSchemaError } from "@/lib/goods-schema";

const GOODS_SETUP_MSG =
  "Goods tracking is not enabled on this database yet. Apply migration supabase/migrations/004_goods_tracking.sql in the Supabase SQL editor.";

function revalidateGoodsPaths() {
  revalidatePath("/");
  revalidatePath("/goods-tracking");
  revalidatePath("/contributions");
  revalidatePath("/contributions/new");
}

export async function createGoodsCatalogItem(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const parsed = goodsCatalogItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: dupCheck, error: dupErr } = await supabase
      .from("goods_items")
      .select("id, name");
    if (dupErr && isGoodsTrackingSchemaError(dupErr)) {
      return { success: false, error: GOODS_SETUP_MSG };
    }
    if (dupErr) {
      return { success: false, error: dupErr.message };
    }

    const nameTaken = (dupCheck ?? []).some(
      (r) => r.name.trim().toLowerCase() === data.name.trim().toLowerCase()
    );
    if (nameTaken) {
      return {
        success: false,
        error: "An item with this name already exists",
      };
    }

    const { data: row, error } = await supabase
      .from("goods_items")
      .insert({
        name: data.name.trim(),
        target_quantity: data.target_quantity,
        unit: data.unit.trim(),
      })
      .select("id")
      .single();

    if (error || !row) {
      if (error && isGoodsTrackingSchemaError(error)) {
        return { success: false, error: GOODS_SETUP_MSG };
      }
      return {
        success: false,
        error: error?.message ?? "Failed to create item",
      };
    }

    revalidateGoodsPaths();
    return { success: true, data: { id: row.id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error",
    };
  }
}

export async function updateGoodsCatalogItem(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const parsed = goodsCatalogItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: others } = await supabase
      .from("goods_items")
      .select("id, name")
      .neq("id", id);

    const nameTaken = (others ?? []).some(
      (r) => r.name.trim().toLowerCase() === data.name.trim().toLowerCase()
    );
    if (nameTaken) {
      return {
        success: false,
        error: "Another item already uses this name",
      };
    }

    const { error } = await supabase
      .from("goods_items")
      .update({
        name: data.name.trim(),
        target_quantity: data.target_quantity,
        unit: data.unit.trim(),
      })
      .eq("id", id);

    if (error) {
      if (isGoodsTrackingSchemaError(error)) {
        return { success: false, error: GOODS_SETUP_MSG };
      }
      return { success: false, error: error.message };
    }

    const { data: linked } = await supabase
      .from("contribution_items")
      .select("id")
      .eq("goods_item_id", id)
      .limit(1);

    if (linked?.length) {
      await supabase
        .from("contribution_items")
        .update({
          item_name: data.name.trim(),
          unit: data.unit.trim(),
        })
        .eq("goods_item_id", id);
    }

    revalidateGoodsPaths();
    return { success: true, data: { id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error",
    };
  }
}

export async function deleteGoodsCatalogItem(
  id: string
): Promise<ActionResult> {
  try {
    await requireAuth();
    const supabase = getSupabaseAdmin();

    const { count, error: countErr } = await supabase
      .from("contribution_items")
      .select("id", { count: "exact", head: true })
      .eq("goods_item_id", id);

    if (countErr) {
      if (isGoodsTrackingSchemaError(countErr)) {
        return { success: false, error: GOODS_SETUP_MSG };
      }
      return { success: false, error: countErr.message };
    }
    if ((count ?? 0) > 0) {
      return {
        success: false,
        error:
          "Cannot delete — contributions are linked to this item. Edit the target instead.",
      };
    }

    const { error } = await supabase.from("goods_items").delete().eq("id", id);
    if (error) {
      if (isGoodsTrackingSchemaError(error)) {
        return { success: false, error: GOODS_SETUP_MSG };
      }
      return { success: false, error: error.message };
    }

    revalidateGoodsPaths();
    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error",
    };
  }
}
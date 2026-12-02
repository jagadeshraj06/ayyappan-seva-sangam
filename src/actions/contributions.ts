"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { contributionSchema } from "@/lib/validations";
import { digitsOnly } from "@/lib/format";
import type { ActionResult, GoodsItemInput } from "@/lib/types";
import { searchContributors } from "@/lib/queries";
import { isGoodsTrackingSchemaError } from "@/lib/goods-schema";

type ContributionItemInsert = {
  contribution_id: string;
  item_name: string;
  quantity: number | null;
  estimated_value: null;
  goods_item_id?: string | null;
  unit?: string | null;
};

async function insertContributionItems(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  items: ContributionItemInsert[]
) {
  const { error } = await supabase.from("contribution_items").insert(items);
  if (error && isGoodsTrackingSchemaError(error)) {
    const legacy = items.map(
      ({ contribution_id, item_name, quantity, estimated_value }) => ({
        contribution_id,
        item_name,
        quantity,
        estimated_value,
      })
    );
    const { error: retry } = await supabase
      .from("contribution_items")
      .insert(legacy);
    if (retry) throw new Error(retry.message);
    return;
  }
  if (error) throw new Error(error.message);
}

async function findOrCreateContributor(
  name: string,
  phone: string | null,
  contributorId?: string | null
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const trimmedName = name.trim();
  const normalizedPhone = phone ? digitsOnly(phone) || phone : null;

  if (contributorId) {
    const { data, error } = await supabase
      .from("contributors")
      .select("id")
      .eq("id", contributorId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) {
      await supabase
        .from("contributors")
        .update({ name: trimmedName, phone: normalizedPhone })
        .eq("id", contributorId);
      return data.id;
    }
  }

  const { data: candidates, error: searchErr } = await supabase
    .from("contributors")
    .select("id, name, phone")
    .ilike("name", trimmedName);

  if (searchErr) throw new Error(searchErr.message);

  const exact = (candidates ?? []).find((c) => {
    const sameName = c.name.trim().toLowerCase() === trimmedName.toLowerCase();
    const samePhone =
      digitsOnly(c.phone ?? "") === digitsOnly(normalizedPhone ?? "");
    return sameName && samePhone;
  });

  if (exact) return exact.id;

  if (normalizedPhone) {
    const { data: byPhone } = await supabase
      .from("contributors")
      .select("id, name, phone")
      .ilike("phone", `%${normalizedPhone}%`);

    const phoneMatch = (byPhone ?? []).find(
      (c) =>
        digitsOnly(c.phone ?? "") === normalizedPhone &&
        c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (phoneMatch) return phoneMatch.id;
  }

  const { data: created, error: createErr } = await supabase
    .from("contributors")
    .insert({
      name: trimmedName,
      phone: normalizedPhone,
    })
    .select("id")
    .single();

  if (createErr) {
    const { data: retry } = await supabase
      .from("contributors")
      .select("id, name, phone")
      .ilike("name", trimmedName);
    const found = (retry ?? []).find(
      (c) =>
        c.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
        digitsOnly(c.phone ?? "") === digitsOnly(normalizedPhone ?? "")
    );
    if (found) return found.id;
    throw new Error(createErr.message);
  }

  return created.id;
}

function revalidateContributionPaths(contributorId?: string, id?: string) {
  revalidatePath("/");
  revalidatePath("/contributions");
  revalidatePath("/contributors");
  revalidatePath("/reports");
  revalidatePath("/goods-tracking");
  if (id) revalidatePath(`/contributions/${id}`);
  if (contributorId) revalidatePath(`/contributors/${contributorId}`);
}

async function buildContributionItemRows(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  items: GoodsItemInput[]
) {
  const ids = [
    ...new Set(
      items
        .map((i) => i.goods_item_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  const catalogById = new Map<string, { name: string; unit: string }>();
  let catalogAvailable = true;
  if (ids.length > 0) {
    const { data, error } = await supabase
      .from("goods_items")
      .select("id, name, unit")
      .in("id", ids);
    if (error && isGoodsTrackingSchemaError(error)) {
      catalogAvailable = false;
    } else if (error) {
      throw new Error(error.message);
    } else {
      for (const row of data ?? []) {
        catalogById.set(row.id, { name: row.name, unit: row.unit });
      }
    }
  }

  return items.map((item) => {
    const catalog = item.goods_item_id
      ? catalogById.get(item.goods_item_id)
      : undefined;
    if (item.goods_item_id && !catalog && catalogAvailable) {
      throw new Error("Selected goods item was not found");
    }
    const row = {
      item_name: catalog?.name ?? item.item_name.trim(),
      quantity: item.quantity ?? null,
      estimated_value: null as null,
    };
    if (!catalogAvailable) return row;
    return {
      ...row,
      goods_item_id: item.goods_item_id ?? null,
      unit: catalog?.unit ?? null,
    };
  });
}

export async function createContribution(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const parsed = contributionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const contributorId = await findOrCreateContributor(
      data.contributor_name,
      data.phone,
      data.contributor_id
    );

    const supabase = getSupabaseAdmin();

    const { data: contribution, error } = await supabase
      .from("contributions")
      .insert({
        contributor_id: contributorId,
        contribution_type: data.contribution_type,
        amount: data.contribution_type === "money" ? data.amount : null,
        contribution_date: data.contribution_date,
        notes: data.notes,
        status: data.status ?? "paid",
      })
      .select("id")
      .single();

    if (error || !contribution) {
      return {
        success: false,
        error: error?.message ?? "Failed to save contribution",
      };
    }

    if (data.contribution_type === "goods" && data.items?.length) {
      const rows = await buildContributionItemRows(supabase, data.items);
      const items: ContributionItemInsert[] = rows.map((row) => ({
        contribution_id: contribution.id,
        ...row,
      }));

      try {
        await insertContributionItems(supabase, items);
      } catch (itemsError) {
        await supabase.from("contributions").delete().eq("id", contribution.id);
        return {
          success: false,
          error:
            itemsError instanceof Error
              ? itemsError.message
              : "Failed to save items",
        };
      }
    }

    revalidateContributionPaths(contributorId, contribution.id);
    return { success: true, data: { id: contribution.id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while saving",
    };
  }
}

export async function updateContribution(
  id: string,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const parsed = contributionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const contributorId = await findOrCreateContributor(
      data.contributor_name,
      data.phone,
      data.contributor_id
    );

    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from("contributions")
      .update({
        contributor_id: contributorId,
        contribution_type: data.contribution_type,
        amount: data.contribution_type === "money" ? data.amount : null,
        contribution_date: data.contribution_date,
        notes: data.notes,
        status: data.status ?? "paid",
      })
      .eq("id", id);

    if (error) {
      return { success: false, error: error.message };
    }

    await supabase.from("contribution_items").delete().eq("contribution_id", id);

    if (data.contribution_type === "goods" && data.items?.length) {
      const rows = await buildContributionItemRows(supabase, data.items);
      const items: ContributionItemInsert[] = rows.map((row) => ({
        contribution_id: id,
        ...row,
      }));
      try {
        await insertContributionItems(supabase, items);
      } catch (itemsError) {
        return {
          success: false,
          error:
            itemsError instanceof Error
              ? itemsError.message
              : "Failed to save items",
        };
      }
    }

    revalidateContributionPaths(contributorId, id);
    return { success: true, data: { id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while updating",
    };
  }
}

export async function updateContributionStatus(
  id: string,
  status: "pending" | "paid"
): Promise<ActionResult> {
  try {
    await requireAuth();
    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("contributions")
      .select("id, contributor_id")
      .eq("id", id)
      .maybeSingle();
    if (fetchErr) return { success: false, error: fetchErr.message };
    if (!existing) return { success: false, error: "Contribution not found" };

    const { error } = await supabase
      .from("contributions")
      .update({ status })
      .eq("id", id);
    if (error) return { success: false, error: error.message };

    revalidateContributionPaths(existing.contributor_id, id);
    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while updating",
    };
  }
}

export async function deleteContribution(id: string): Promise<ActionResult> {
  try {
    await requireAuth();
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("contributions")
      .select("id, contributor_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return { success: false, error: fetchErr.message };
    if (!existing) return { success: false, error: "Contribution not found" };

    const { error } = await supabase.from("contributions").delete().eq("id", id);
    if (error) return { success: false, error: error.message };

    // Remove contributor if they have no contributions left
    if (existing.contributor_id) {
      const { count, error: countErr } = await supabase
        .from("contributions")
        .select("id", { count: "exact", head: true })
        .eq("contributor_id", existing.contributor_id);

      if (!countErr && (count ?? 0) === 0) {
        await supabase
          .from("contributors")
          .delete()
          .eq("id", existing.contributor_id);
      }
    }

    revalidateContributionPaths(existing.contributor_id, id);
    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while deleting",
    };
  }
}

export async function searchContributorsAction(query: string) {
  await requireAuth();
  return searchContributors(query);
}

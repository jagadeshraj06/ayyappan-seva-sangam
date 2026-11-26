"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { contributorUpdateSchema } from "@/lib/validations";
import { digitsOnly } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

export async function updateContributor(
  id: string,
  input: unknown
): Promise<ActionResult> {
  try {
    await requireAuth();
    const parsed = contributorUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const supabase = getSupabaseAdmin();
    const phone = parsed.data.phone
      ? digitsOnly(parsed.data.phone) || parsed.data.phone
      : null;

    const { error } = await supabase
      .from("contributors")
      .update({
        name: parsed.data.name.trim(),
        phone,
      })
      .eq("id", id);

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: "A contributor with this name and phone already exists",
        };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/contributors");
    revalidatePath(`/contributors/${id}`);
    revalidatePath("/contributions");
    revalidatePath("/");

    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error",
    };
  }
}

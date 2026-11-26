"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  purchasePaymentSchema,
  purchaseSchema,
  purchaseUpdateSchema,
} from "@/lib/validations";
import {
  deletePurchaseFile,
  enrichPurchase,
  uploadPurchaseFile,
} from "@/lib/purchases";
import type { ActionResult, PurchasePayment } from "@/lib/types";

function revalidatePurchasePaths(id?: string) {
  revalidatePath("/");
  revalidatePath("/purchases");
  if (id) revalidatePath(`/purchases/${id}`);
}

function isAllowedReceipt(file: File | null | undefined): file is File {
  if (!file || file.size === 0) return false;
  const allowed = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
  ];
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("File must be 10 MB or smaller");
  }
  if (file.type && !allowed.includes(file.type)) {
    throw new Error("Only images or PDF receipts are allowed");
  }
  return true;
}

export async function createPurchase(
  input: unknown,
  billFile?: File | null
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const parsed = purchaseSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const supabase = getSupabaseAdmin();

    let bill_path: string | null = null;
    const bill = billFile ?? null;
    if (isAllowedReceipt(bill)) {
      bill_path = await uploadPurchaseFile(bill, "bills");
    }

    const { data: purchase, error } = await supabase
      .from("purchases")
      .insert({
        item_name: data.item_name.trim(),
        vendor_name: data.vendor_name.trim(),
        total_amount: data.total_amount,
        purchase_date: data.purchase_date,
        due_date: data.due_date,
        notes: data.notes,
        bill_path,
      })
      .select("id")
      .single();

    if (error || !purchase) {
      if (bill_path) await deletePurchaseFile(bill_path);
      return {
        success: false,
        error: error?.message ?? "Failed to save purchase",
      };
    }

    const initialPaid = data.amount_paid ?? 0;
    if (initialPaid > 0 && data.payment_method) {
      const { error: payErr } = await supabase.from("purchase_payments").insert({
        purchase_id: purchase.id,
        amount: initialPaid,
        payment_date: data.purchase_date,
        payment_method: data.payment_method,
        notes: "Initial payment",
      });

      if (payErr) {
        await supabase.from("purchases").delete().eq("id", purchase.id);
        if (bill_path) await deletePurchaseFile(bill_path);
        return { success: false, error: payErr.message };
      }
    }

    revalidatePurchasePaths(purchase.id);
    return { success: true, data: { id: purchase.id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while saving",
    };
  }
}

export async function updatePurchase(
  id: string,
  input: unknown,
  billFile?: File | null,
  removeBill?: boolean
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();
    const parsed = purchaseUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("purchases")
      .select("*, purchase_payments(*)")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return { success: false, error: fetchErr.message };
    if (!existing) return { success: false, error: "Purchase not found" };

    const enriched = enrichPurchase(existing);
    if (data.total_amount < enriched.amount_paid) {
      return {
        success: false,
        error: `Total amount cannot be less than amount already paid (${enriched.amount_paid})`,
      };
    }

    let bill_path = existing.bill_path as string | null;
    const oldBill = bill_path;

    if (removeBill && bill_path) {
      await deletePurchaseFile(bill_path);
      bill_path = null;
    }

    const bill = billFile ?? null;
    if (isAllowedReceipt(bill)) {
      const newPath = await uploadPurchaseFile(bill, "bills");
      if (oldBill) await deletePurchaseFile(oldBill);
      bill_path = newPath;
    }

    const { error } = await supabase
      .from("purchases")
      .update({
        item_name: data.item_name.trim(),
        vendor_name: data.vendor_name.trim(),
        total_amount: data.total_amount,
        purchase_date: data.purchase_date,
        due_date: data.due_date,
        notes: data.notes,
        bill_path,
      })
      .eq("id", id);

    if (error) return { success: false, error: error.message };

    revalidatePurchasePaths(id);
    return { success: true, data: { id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while updating",
    };
  }
}

export async function deletePurchase(id: string): Promise<ActionResult> {
  try {
    await requireAuth();
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("purchases")
      .select("id, bill_path, purchase_payments(receipt_path)")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return { success: false, error: fetchErr.message };
    if (!existing) return { success: false, error: "Purchase not found" };

    const paths: string[] = [];
    if (existing.bill_path) paths.push(existing.bill_path);
    for (const p of (existing.purchase_payments as { receipt_path: string | null }[]) ?? []) {
      if (p.receipt_path) paths.push(p.receipt_path);
    }

    const { error } = await supabase.from("purchases").delete().eq("id", id);
    if (error) return { success: false, error: error.message };

    await Promise.all(paths.map((path) => deletePurchaseFile(path)));

    revalidatePurchasePaths(id);
    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while deleting",
    };
  }
}

export async function addPurchasePayment(
  input: unknown,
  receiptFile?: File | null
): Promise<
  ActionResult<{ id: string; requiresOverpayConfirm?: boolean; requiresDuplicateConfirm?: boolean }>
> {
  try {
    await requireAuth();
    const parsed = purchasePaymentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Validation failed",
      };
    }

    const data = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("purchases")
      .select("*, purchase_payments(*)")
      .eq("id", data.purchase_id)
      .maybeSingle();

    if (fetchErr) return { success: false, error: fetchErr.message };
    if (!existing) return { success: false, error: "Purchase not found" };

    const enriched = enrichPurchase(existing);
    const payments = (existing.purchase_payments as PurchasePayment[]) ?? [];

    const duplicate = payments.find(
      (p) =>
        Number(p.amount) === data.amount &&
        p.payment_date === data.payment_date &&
        p.payment_method === data.payment_method
    );

    if (duplicate && !data.confirm_duplicate) {
      return {
        success: false,
        error:
          "A payment with the same amount, date, and method already exists. Confirm to save anyway.",
        data: { id: "", requiresDuplicateConfirm: true },
      };
    }

    if (data.amount > enriched.pending_amount + 0.001 && !data.allow_overpay) {
      return {
        success: false,
        error: `Payment exceeds pending balance of ${enriched.pending_amount}. Confirm to allow overpayment.`,
        data: { id: "", requiresOverpayConfirm: true },
      };
    }

    let receipt_path: string | null = null;
    const receipt = receiptFile ?? null;
    if (isAllowedReceipt(receipt)) {
      receipt_path = await uploadPurchaseFile(receipt, "receipts");
    }

    const { data: created, error } = await supabase
      .from("purchase_payments")
      .insert({
        purchase_id: data.purchase_id,
        amount: data.amount,
        payment_date: data.payment_date,
        payment_method: data.payment_method,
        notes: data.notes,
        receipt_path,
      })
      .select("id")
      .single();

    if (error || !created) {
      if (receipt_path) await deletePurchaseFile(receipt_path);
      return {
        success: false,
        error: error?.message ?? "Failed to save payment",
      };
    }

    revalidatePurchasePaths(data.purchase_id);
    return { success: true, data: { id: created.id } };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while saving payment",
    };
  }
}

export async function deletePurchasePayment(
  paymentId: string
): Promise<ActionResult> {
  try {
    await requireAuth();
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("purchase_payments")
      .select("id, purchase_id, receipt_path")
      .eq("id", paymentId)
      .maybeSingle();

    if (fetchErr) return { success: false, error: fetchErr.message };
    if (!existing) return { success: false, error: "Payment not found" };

    const { error } = await supabase
      .from("purchase_payments")
      .delete()
      .eq("id", paymentId);

    if (error) return { success: false, error: error.message };

    if (existing.receipt_path) {
      await deletePurchaseFile(existing.receipt_path);
    }

    revalidatePurchasePaths(existing.purchase_id);
    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unexpected error while deleting payment",
    };
  }
}

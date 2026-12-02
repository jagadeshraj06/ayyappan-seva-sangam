import { z } from "zod";

/** Empty/null → null; if provided must be exactly 10 digits */
export const phoneSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => (v == null ? "" : String(v).trim().replace(/\D/g, "")))
  .refine((v) => v.length === 0 || v.length === 10, {
    message: "Phone number must be exactly 10 digits",
  })
  .transform((v) => (v.length === 0 ? null : v));

export const goodsItemSchema = z.object({
  goods_item_id: z.string().uuid().optional().nullable(),
  item_name: z.string().trim().min(1, "Item name is required"),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
});

export const goodsCatalogItemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required"),
  target_quantity: z.coerce
    .number()
    .positive("Target must be greater than 0"),
  unit: z.string().trim().min(1, "Unit is required (e.g. kg, packets, liters)"),
});

export const contributionSchema = z
  .object({
    contributor_id: z.string().uuid().optional().nullable(),
    contributor_name: z.string().trim().min(1, "Contributor name is required"),
    phone: phoneSchema,
    contribution_type: z.enum(["money", "goods"]),
    status: z.enum(["pending", "paid"]).default("paid"),
    amount: z.coerce.number().positive().nullable().optional(),
    contribution_date: z.string().min(1, "Contribution date is required"),
    notes: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    items: z.array(goodsItemSchema).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.contribution_type === "money") {
      if (data.amount == null || data.amount <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["amount"],
          message: "Amount is required for money contributions",
        });
      }
    }
    if (data.contribution_type === "goods") {
      if (!data.items || data.items.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["items"],
          message: "Add at least one item for goods contributions",
        });
      } else {
        data.items.forEach((item, i) => {
          if (item.quantity == null || item.quantity <= 0) {
            ctx.addIssue({
              code: "custom",
              path: ["items", i, "quantity"],
              message: "Enter a quantity for each item",
            });
          }
        });
      }
    }
  });

export const contributorUpdateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: phoneSchema,
});

export const unlockSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export const paymentMethodSchema = z.enum([
  "cash",
  "upi",
  "bank_transfer",
  "other",
]);

export const purchaseSchema = z.object({
  item_name: z.string().trim().min(1, "Item / product name is required"),
  vendor_name: z.string().trim().min(1, "Vendor / shop name is required"),
  total_amount: z.coerce.number().positive("Total amount must be greater than 0"),
  amount_paid: z.coerce.number().min(0).optional().default(0),
  payment_method: paymentMethodSchema.optional().nullable(),
  purchase_date: z.string().min(1, "Purchase date is required"),
  due_date: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? v : null)),
  notes: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
}).superRefine((data, ctx) => {
  if ((data.amount_paid ?? 0) > data.total_amount) {
    ctx.addIssue({
      code: "custom",
      path: ["amount_paid"],
      message: "Amount paid cannot exceed total purchase amount",
    });
  }
  if ((data.amount_paid ?? 0) > 0 && !data.payment_method) {
    ctx.addIssue({
      code: "custom",
      path: ["payment_method"],
      message: "Select a payment method for the initial payment",
    });
  }
});

export const purchaseUpdateSchema = z.object({
  item_name: z.string().trim().min(1, "Item / product name is required"),
  vendor_name: z.string().trim().min(1, "Vendor / shop name is required"),
  total_amount: z.coerce.number().positive("Total amount must be greater than 0"),
  purchase_date: z.string().min(1, "Purchase date is required"),
  due_date: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? v : null)),
  notes: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

export const purchasePaymentSchema = z.object({
  purchase_id: z.string().uuid(),
  amount: z.coerce.number().positive("Payment amount must be greater than 0"),
  payment_date: z.string().min(1, "Payment date is required"),
  payment_method: paymentMethodSchema,
  notes: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  allow_overpay: z.boolean().optional().default(false),
  confirm_duplicate: z.boolean().optional().default(false),
});

export type ContributionInput = z.infer<typeof contributionSchema>;
export type ContributorUpdateInput = z.infer<typeof contributorUpdateSchema>;
export type PurchaseInput = z.infer<typeof purchaseSchema>;
export type PurchaseUpdateInput = z.infer<typeof purchaseUpdateSchema>;
export type PurchasePaymentInput = z.infer<typeof purchasePaymentSchema>;
export type GoodsCatalogItemInput = z.infer<typeof goodsCatalogItemSchema>;

import { format, parseISO, isValid, differenceInCalendarDays, startOfDay } from "date-fns";
import type {
  ContributionItem,
  ContributionType,
  PaymentMethod,
  PaymentStatus,
} from "./types";

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatCurrencyExact(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return "—";
  const d = parseISO(date.length === 10 ? `${date}T00:00:00` : date);
  if (!isValid(d)) return date;
  return format(d, "d MMM yyyy");
}

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

export function formatContributionType(type: ContributionType): string {
  return type === "money" ? "Money" : "Goods";
}

export function formatContributionStatus(
  status: "pending" | "paid" | null | undefined
): string {
  return status === "pending" ? "Pending" : "Paid";
}

export function formatItemsSummary(items: ContributionItem[]): string {
  if (!items?.length) return "—";
  return items
    .map((item) => {
      const qty =
        item.quantity != null && Number(item.quantity) !== 0
          ? ` × ${item.quantity}`
          : "";
      return `${item.item_name}${qty}`;
    })
    .join(", ");
}

export function formatAmountOrItems(
  type: ContributionType,
  amount: number | null,
  items: ContributionItem[]
): string {
  if (type === "money") return formatCurrency(amount);
  return formatItemsSummary(items);
}

export function todayISODate(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatPaymentMethod(method: PaymentMethod): string {
  switch (method) {
    case "cash":
      return "Cash";
    case "upi":
      return "UPI";
    case "bank_transfer":
      return "Bank Transfer";
    case "other":
      return "Other";
    default:
      return method;
  }
}

export function formatPaymentStatus(status: PaymentStatus): string {
  switch (status) {
    case "paid":
      return "Paid";
    case "partially_paid":
      return "Partially Paid";
    case "pending":
      return "Pending";
    case "overdue":
      return "Overdue";
    default:
      return status;
  }
}

export function parseDateOnly(date: string): Date {
  return parseISO(date.length === 10 ? `${date}T00:00:00` : date);
}

export function isDueSoon(dueDate: string | null | undefined, withinDays = 7): boolean {
  if (!dueDate) return false;
  const due = parseDateOnly(dueDate);
  if (!isValid(due)) return false;
  const days = differenceInCalendarDays(startOfDay(due), startOfDay(new Date()));
  return days >= 0 && days <= withinDays;
}

export function isPastDue(dueDate: string | null | undefined): boolean {
  if (!dueDate) return false;
  const due = parseDateOnly(dueDate);
  if (!isValid(due)) return false;
  return differenceInCalendarDays(startOfDay(new Date()), startOfDay(due)) > 0;
}

export function computePaymentStatus(
  totalAmount: number,
  amountPaid: number,
  dueDate: string | null | undefined
): PaymentStatus {
  const paid = Number(amountPaid) || 0;
  const total = Number(totalAmount) || 0;
  if (paid >= total && total > 0) return "paid";
  if (paid <= 0) {
    return isPastDue(dueDate) ? "overdue" : "pending";
  }
  return isPastDue(dueDate) ? "overdue" : "partially_paid";
}

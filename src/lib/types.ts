export type ContributionType = "money" | "goods";

export type ContributionStatus = "pending" | "paid";

export interface Contributor {
  id: string;
  name: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContributionItem {
  id: string;
  contribution_id: string;
  item_name: string;
  quantity: number | null;
  estimated_value: number | null;
  goods_item_id?: string | null;
  unit?: string | null;
  created_at: string;
}

/** User-defined goods with a target quantity (e.g. Rice 300 kg). */
export interface GoodsCatalogItem {
  id: string;
  name: string;
  target_quantity: number;
  unit: string;
  created_at: string;
  updated_at: string;
}

export interface GoodsContributorLine {
  contributorId: string;
  contributorName: string;
  quantity: number;
}

/** One contribution line tied to a goods item (for detail tables). */
export interface GoodsContributionLineDetail {
  lineId: string;
  contributionId: string;
  contributionDate: string;
  contributorName: string;
  quantity: number | null;
  status: ContributionStatus;
}

export interface GoodsTrackingRow {
  goodsItem: GoodsCatalogItem;
  targetQuantity: number;
  unit: string;
  totalContributed: number;
  /** Quantity from contributions marked paid */
  paidContributed: number;
  /** Quantity from contributions still pending */
  pendingContributed: number;
  remaining: number;
  contributors: GoodsContributorLine[];
}

export interface Contribution {
  id: string;
  contributor_id: string;
  contribution_type: ContributionType;
  amount: number | null;
  contribution_date: string;
  notes: string | null;
  status: ContributionStatus;
  created_at: string;
  updated_at: string;
}

export interface ContributionWithRelations extends Contribution {
  contributors: Contributor;
  contribution_items: ContributionItem[];
}

export interface ContributorSummary extends Contributor {
  total_money: number;
  contribution_count: number;
  goods_count: number;
  paid_count: number;
  pending_count: number;
  /** Overall: pending if any contribution is pending, otherwise paid */
  status: ContributionStatus;
  first_contribution_date: string | null;
  latest_contribution_date: string | null;
}

export interface DashboardStats {
  totalAmountReceived: number;
  totalContributors: number;
  totalCashAmount: number;
  totalCashCount: number;
  totalGoodsCount: number;
  /** Money marked pending (not yet paid) */
  pendingMoneyAmount: number;
  /** All pending contributions (money + goods) */
  pendingCount: number;
  pendingMoneyCount: number;
  pendingGoodsCount: number;
}

export interface ContributionFilters {
  name?: string;
  phone?: string;
  type?: ContributionType | "";
  status?: ContributionStatus | "";
  month?: string;
  year?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ActionResult<T = void> {
  success: boolean;
  error?: string;
  data?: T;
}

export interface GoodsItemInput {
  goods_item_id?: string | null;
  item_name: string;
  quantity?: number | null;
}

export type PaymentMethod = "cash" | "upi" | "bank_transfer" | "other";

export type PaymentStatus =
  | "paid"
  | "partially_paid"
  | "pending"
  | "overdue";

export interface Purchase {
  id: string;
  item_name: string;
  vendor_name: string;
  total_amount: number;
  purchase_date: string;
  due_date: string | null;
  notes: string | null;
  bill_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchasePayment {
  id: string;
  purchase_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  notes: string | null;
  receipt_path: string | null;
  created_at: string;
}

export interface PurchaseComputed extends Purchase {
  amount_paid: number;
  pending_amount: number;
  status: PaymentStatus;
  is_due_soon: boolean;
  purchase_payments?: PurchasePayment[];
}

export interface PurchaseWithPayments extends PurchaseComputed {
  purchase_payments: PurchasePayment[];
  bill_url?: string | null;
  payment_receipt_urls?: Record<string, string | null>;
}

export interface PurchaseFilters {
  item?: string;
  vendor?: string;
  status?: PaymentStatus | "";
  fromDate?: string;
  toDate?: string;
  dueFrom?: string;
  dueTo?: string;
  pendingOnly?: boolean;
  overdueOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface PurchaseDashboardStats {
  totalPurchases: number;
  totalPurchaseValue: number;
  totalAmountPaid: number;
  totalPendingAmount: number;
  overdueCount: number;
  dueSoonCount: number;
}

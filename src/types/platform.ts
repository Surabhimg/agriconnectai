export type PlatformRole =
  | 'farmer'
  | 'buyer'
  | 'logistics_partner'
  | 'trading_centre'
  | 'admin';

export type SupportedLang =
  | 'en'
  | 'kn'
  | 'hi'
  | 'ta'
  | 'te'
  | 'mr'
  | 'ml'
  | 'gu'
  | 'bn'
  | 'pa'
  | 'or'
  | 'ur'
  | 'as'
  | 'kok'
  | 'ks'
  | 'mni'
  | 'ne'
  | 'sa'
  | 'sd'
  | 'mai'
  | 'doi'
  | 'brx'
  | 'sat';

export interface PlatformUser {
  id: string;
  role: PlatformRole;
  fullName: string;
  mobile: string;
  email: string;
  preferredLanguage: SupportedLang;
  location: string;
  verified: boolean;
  status: 'active' | 'suspended';
}

export interface DemoAccountRow {
  id: string;
  role: PlatformRole;
  full_name: string;
  mobile: string;
  preferred_language: SupportedLang;
  location: string;
}

export interface CropListingRow {
  id: string;
  farmer_id: string;
  farmer_name: string;
  crop_name: string;
  category: string;
  quantity: number;
  unit: string;
  grade: string;
  harvest_date: string;
  expected_price: number;
  min_price: number;
  location: string;
  description: string;
  image_url: string;
  is_perishable: number;
  highest_bid: number;
  bid_count: number;
  auction_ends_at: string;
  status: 'available' | 'bidding' | 'sold' | 'closed' | 'removed';
  created_at: string;
}

export interface BidRow {
  id: string;
  listing_id: string;
  farmer_id: string;
  buyer_id: string;
  buyer_name: string;
  buyer_location: string;
  amount: number;
  quantity: number;
  note: string;
  status: 'pending' | 'accepted' | 'rejected' | 'outbid';
  created_at: string;
}

export interface EarlyOrderRow {
  id: string;
  listing_id: string;
  crop_name: string;
  farmer_id: string;
  farmer_name: string;
  buyer_id: string;
  buyer_name: string;
  quantity: number;
  unit: string;
  locked_price: number;
  total_value: number;
  advance_amount: number;
  harvest_date: string;
  status:
    | 'pending_farmer'
    | 'confirmed'
    | 'rejected_refunded'
    | 'harvest_failed_refunded'
    | 'completed';
  created_at: string;
}

export interface TransactionRow {
  id: string;
  listing_id: string;
  bid_id: string | null;
  early_order_id: string | null;
  farmer_id: string;
  farmer_name: string;
  buyer_id: string;
  buyer_name: string;
  crop_name: string;
  quantity: number;
  unit: string;
  agreed_price: number;
  total_value: number;
  payment_status: 'pending' | 'paid_sandbox' | 'refunded';
  status: 'confirmed' | 'in_transit' | 'completed' | 'cancelled';
  created_at: string;
}

export interface WalletRow {
  user_id: string;
  balance: number;
  low_balance_threshold: number;
  is_demo: number;
  updated_at: string;
}

export interface WalletTxRow {
  id: string;
  user_id: string;
  tx_type: 'sandbox_topup' | 'advance_hold' | 'purchase_debit' | 'advance_refund';
  amount: number;
  description: string;
  receipt_code: string;
  reference_id: string;
  is_demo: number;
  created_at: string;
}

export interface RewardsRow {
  user_id: string;
  points: number;
  tier: string;
  updated_at: string;
}

export interface RewardTxRow {
  id: string;
  user_id: string;
  points_delta: number;
  action_type: string;
  description: string;
  reference_id: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  body: string;
  category: string;
  reference_id: string;
  is_read: number;
  created_at: string;
}

export interface AggregatedEarlyOrder {
  crop_name: string;
  unit: string;
  order_count: number;
  total_booked_qty: number;
  earliest_harvest: string;
  total_value: number;
}

export interface InvoiceRow {
  id: string;
  invoice_number: string;
  transaction_id: string | null;
  early_order_id: string | null;
  farmer_id: string;
  farmer_name: string;
  farmer_location: string;
  buyer_id: string;
  buyer_name: string;
  buyer_location: string;
  crop_name: string;
  category: string;
  grade: string;
  hsn_code: string;
  quantity: number;
  unit: string;
  unit_price: number;
  subtotal: number;
  platform_fee: number;
  gst_rate: number;
  tax_amount: number;
  advance_paid: number;
  net_payable: number;
  farmer_net_payout: number;
  middleman_savings: number;
  settlement_status: 'pending' | 'advance_paid' | 'paid_sandbox' | 'refunded';
  receipt_code: string;
  verification_hash: string;
  issued_at: string;
  paid_at: string | null;
}

export interface ReportCropBreakdown {
  crop_name: string;
  invoice_count: number;
  total_quantity: number;
  unit: string;
  gross_value: number;
  avg_rate: number;
}

export interface TransactionReportData {
  generatedAt: string;
  scopeLabel: string;
  summary: {
    totalInvoices: number;
    paidCount: number;
    pendingCount: number;
    advanceCount: number;
    refundedCount: number;
    grossTradeVolume: number;
    settledVolume: number;
    pendingBalance: number;
    advanceHeldVolume: number;
    estimatedMiddlemanSavings: number;
    farmerCommissionTotal: number;
    totalQuantity: number;
  };
  cropBreakdown: ReportCropBreakdown[];
  invoices: InvoiceRow[];
}


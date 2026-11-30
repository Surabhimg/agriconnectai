import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'farmer' | 'buyer' | 'admin';
export type Language = 'en' | 'kn';

export type CropType =
  | 'Grains & Millets'
  | 'Spices'
  | 'Coffee & Plantation'
  | 'Vegetables'
  | 'Pulses & Oilseeds'
  | 'Fruits';

export type MeasurementUnit = 'Quintal' | 'Kg' | 'Ton' | 'Bag (50kg)';
export type ListingStatus = 'available' | 'bidding' | 'sold' | 'inactive';
export type BidStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';
export type TransactionStatus = 'confirmed' | 'in_transit' | 'completed' | 'cancelled';

export interface UserProfile {
  uid: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string;
  villageDistrict?: string;
  state?: string;
  location?: string;
  preferredLanguage: Language;
  status: 'active' | 'suspended';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface CropListing {
  id: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  cropType: CropType;
  quantity: number;
  unit: MeasurementUnit;
  expectedPrice: number;
  location: string;
  description: string;
  imageUrl: string;
  status: ListingStatus;
  highestBid: number;
  bidCount: number;
  isSample: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface Bid {
  id: string;
  listingId: string;
  cropName: string;
  farmerId: string;
  buyerId: string;
  buyerName: string;
  buyerLocation: string;
  amount: number;
  quantity: number;
  unit: MeasurementUnit;
  note: string;
  status: BidStatus;
  isSampleBid: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface TradeTransaction {
  id: string;
  listingId: string;
  bidId: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  cropName: string;
  quantity: number;
  unit: MeasurementUnit;
  agreedPrice: number;
  totalValue: number;
  status: TransactionStatus;
  isSample: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface Wallet {
  userId: string;
  balance: number;
  currency: 'INR';
  isDemo: boolean;
  lastTxId: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'demo_credit' | 'bid_hold' | 'purchase_debit' | 'demo_refund';
  amount: number;
  description: string;
  referenceId: string;
  isDemo: boolean;
  createdAt?: Timestamp | string;
}

export interface RewardAccount {
  farmerId: string;
  points: number;
  tier: 'Seedling' | 'Harvester' | 'Gold Grower';
  lastTxId: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface RewardTransaction {
  id: string;
  farmerId: string;
  points: number;
  actionType: 'welcome_bonus' | 'listing_bonus' | 'sale_completed' | 'profile_verified';
  description: string;
  referenceId: string;
  createdAt?: Timestamp | string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: 'Sensors & IoT' | 'Irrigation' | 'Sprayers' | 'Soil & Tillage' | 'Harvesting';
  description: string;
  samplePrice: number;
  sellerName: string;
  sellerLocation: string;
  imageUrl: string;
  isActive: boolean;
  isSample: boolean;
  createdAt?: Timestamp | string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'bid_received' | 'bid_accepted' | 'bid_rejected' | 'transaction_created' | 'reward_earned';
  read: boolean;
  referenceId: string;
  createdAt?: Timestamp | string;
}

export type WorkspaceTab =
  | 'dashboard'
  | 'marketplace'
  | 'my-listings'
  | 'transactions'
  | 'market-intel'
  | 'rewards'
  | 'wallet'
  | 'equipment'
  | 'assistant'
  | 'admin';

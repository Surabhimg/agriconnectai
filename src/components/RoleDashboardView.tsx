import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Gavel,
  TrendingUp,
  Award,
  Clock,
  Truck,
  Wallet,
  Building2,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  AggregatedEarlyOrder,
  BidRow,
  CropListingRow,
  EarlyOrderRow,
  PlatformUser,
  RewardsRow,
  TransactionRow,
  WalletRow,
} from '../types/platform.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface RoleDashboardViewProps {
  user: PlatformUser;
  listings: CropListingRow[];
  bids: BidRow[];
  earlyOrders: EarlyOrderRow[];
  transactions: TransactionRow[];
  wallet: WalletRow | null;
  rewards: RewardsRow | null;
  aggregatedDemand: AggregatedEarlyOrder[];
  coldChainLoadCount: number;
  openShipmentCount: number;
}

interface StatCardItem {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const RoleDashboardView: React.FC<RoleDashboardViewProps> = ({
  user,
  listings,
  bids,
  earlyOrders,
  transactions,
  wallet,
  rewards,
  aggregatedDemand,
  coldChainLoadCount,
  openShipmentCount,
}) => {
  const { t } = useTranslation();

  const myListings = listings.filter((l) => l.farmer_id === user.id);
  const activeListings = listings.filter((l) => ['available', 'bidding'].includes(l.status));
  const myBids = bids.filter((b) => b.buyer_id === user.id);
  const farmerBids = bids.filter((b) => b.farmer_id === user.id);
  const farmerHighestBid = myListings.reduce((max, l) => Math.max(max, l.highest_bid), 0);
  const farmerEarnings = transactions
    .filter((tx) => tx.farmer_id === user.id)
    .reduce((sum, tx) => sum + tx.total_value, 0);
  const myEarlyOrders = earlyOrders.filter(
    (eo) => eo.farmer_id === user.id || eo.buyer_id === user.id,
  );
  const pendingEarlyOrders = myEarlyOrders.filter((eo) => eo.status === 'pending_farmer');

  let stats: StatCardItem[] = [];
  if (user.role === 'farmer') {
    stats = [
      {
        label: 'My Crops Listed',
        value: String(myListings.length),
        sub: `${myListings.filter((l) => l.is_perishable).length} perishable`,
        icon: Sprout,
      },
      {
        label: 'Live Bids Received',
        value: String(farmerBids.filter((b) => b.status === 'pending').length),
        sub: `Highest: ₹${farmerHighestBid}/unit`,
        icon: Gavel,
      },
      {
        label: 'Completed Sales Value',
        value: `₹${farmerEarnings.toLocaleString('en-IN')}`,
        sub: `${transactions.filter((tx) => tx.farmer_id === user.id).length} direct deals`,
        icon: TrendingUp,
      },
      {
        label: 'Farmer Reward Points',
        value: String(rewards?.points ?? 0),
        sub: `${rewards?.tier || 'Seedling'} Tier · Loyalty Credits`,
        icon: Award,
      },
      {
        label: 'Pending Early Orders',
        value: String(pendingEarlyOrders.length),
        sub: `${myEarlyOrders.filter((e) => e.status === 'confirmed').length} confirmed`,
        icon: Clock,
      },
      {
        label: 'Active Shipments',
        value: String(openShipmentCount),
        sub: 'Auto-created on bid accept',
        icon: Truck,
      },
    ];
  } else if (user.role === 'buyer') {
    stats = [
      {
        label: 'Available Market Lots',
        value: String(activeListings.length),
        sub: `${activeListings.filter((l) => l.is_perishable).length} perishable early-order open`,
        icon: Sprout,
      },
      {
        label: 'My Active Bids',
        value: String(myBids.filter((b) => b.status === 'pending').length),
        sub: `${myBids.filter((b) => b.status === 'accepted').length} accepted`,
        icon: Gavel,
      },
      {
        label: 'Sandbox Wallet Balance',
        value: `₹${(wallet?.balance ?? 0).toLocaleString('en-IN')}`,
        sub: 'Simulated Demo Currency',
        icon: Wallet,
      },
      {
        label: 'Perishable Early Orders',
        value: String(myEarlyOrders.length),
        sub: `${myEarlyOrders.filter((e) => e.status === 'confirmed').length} farmer-confirmed`,
        icon: Clock,
      },
    ];
  } else if (user.role === 'logistics_partner') {
    stats = [
      {
        label: 'Confirmed Cold-Chain Loads',
        value: String(coldChainLoadCount),
        sub: 'From confirmed perishable early orders',
        icon: Clock,
      },
      {
        label: 'Open Shipment Queue',
        value: String(openShipmentCount),
        sub: 'Ready for pickup dispatch',
        icon: Truck,
      },
      {
        label: 'Perishable Crops Active',
        value: String(activeListings.filter((l) => l.is_perishable).length),
        sub: 'Refrigerated van recommended',
        icon: Sprout,
      },
      {
        label: 'Platform Deals Tracked',
        value: String(transactions.length),
        sub: 'Direct farm-to-buyer routes',
        icon: TrendingUp,
      },
    ];
  } else if (user.role === 'trading_centre') {
    const totalAggQty = aggregatedDemand.reduce((s, r) => s + r.total_booked_qty, 0);
    stats = [
      {
        label: 'Aggregated Early Demand',
        value: `${totalAggQty.toLocaleString('en-IN')} kg`,
        sub: `${aggregatedDemand.length} crop groups`,
        icon: Building2,
      },
      {
        label: 'Active Market Lots',
        value: String(activeListings.length),
        sub: 'Open for bulk hub bidding',
        icon: Sprout,
      },
      {
        label: 'Sandbox Hub Wallet',
        value: `₹${(wallet?.balance ?? 0).toLocaleString('en-IN')}`,
        sub: 'Simulated bulk trading wallet',
        icon: Wallet,
      },
      {
        label: 'Total Hub Deals',
        value: String(transactions.length),
        sub: 'Verified platform settlements',
        icon: TrendingUp,
      },
    ];
  } else {
    stats = [
      {
        label: 'Active Crop Listings',
        value: String(activeListings.length),
        sub: `${listings.length} total listings`,
        icon: Sprout,
      },
      {
        label: 'Total Platform Bids',
        value: String(bids.length),
        sub: `${bids.filter((b) => b.status === 'pending').length} active pending`,
        icon: Gavel,
      },
      {
        label: 'Perishable Early Orders',
        value: String(earlyOrders.length),
        sub: `${earlyOrders.filter((e) => e.status === 'confirmed').length} confirmed`,
        icon: Clock,
      },
      {
        label: 'Total Transactions',
        value: String(transactions.length),
        sub: `${openShipmentCount} shipments queued`,
        icon: TrendingUp,
      },
    ];
  }

  const lowWallet =
    wallet && wallet.balance < wallet.low_balance_threshold && ['buyer', 'trading_centre'].includes(user.role);

  return (
    <div className="space-y-6">
      {/* Role Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#16452d] via-[#1c5538] to-[#2e8b57] dark:from-[#102b1d] dark:to-[#1a432d] text-[#fffef9] p-6 sm:p-7 shadow-lg border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e8b24a]">
              {t(`roles.${user.role}`)} Portal · {user.location}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Welcome, {user.fullName}
            </h1>
            <p className="text-sm text-[#dce6d1] max-w-2xl">
              {t(`roleDesc.${user.role}`)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {user.role === 'farmer' && (
              <Link
                to="/my-crops"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#d99a1e] to-[#e8b24a] text-[#14392a] text-sm font-semibold shadow-md hover:brightness-105 transition-all"
              >
                <Sprout className="w-4 h-4" />
                <span>{t('actions.listCrop')}</span>
              </Link>
            )}
            <Link
              to={user.role === 'logistics_partner' ? '/logistics' : '/marketplace'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[#fffef9] text-sm font-semibold transition-all"
            >
              <span>
                {user.role === 'logistics_partner'
                  ? 'View Cold-Chain Loads'
                  : 'Explore Live Marketplace'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {lowWallet && (
        <div className="rounded-2xl bg-[#d99a1e]/15 border border-[#d99a1e]/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 text-[#d99a1e] shrink-0" />
            <span>
              Low Sandbox Wallet balance (
              <strong className="tabular-nums">
                ₹{wallet.balance.toLocaleString('en-IN')}
              </strong>
              ). Top up before placing perishable early orders or settling invoices.
            </span>
          </div>
          <Link
            to="/wallet"
            className="px-4 py-1.5 rounded-full bg-[#16452d] text-[#fffef9] text-xs font-semibold"
          >
            Open Sandbox Wallet
          </Link>
        </div>
      )}

      {/* Gold-Accent Stat Cards */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#667060] dark:text-[#a8b5a0]">
                    {stat.label}
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#1c2b1f] dark:text-[#efe9d6] mt-1 tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-xs text-[#2e8b57] dark:text-[#6cc08a] mt-1 font-medium">
                    {stat.sub}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#f3efe0] dark:bg-[#102417] border border-[#d99a1e]/40 flex items-center justify-center text-[#d99a1e] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Live Marketplace Snapshot & Early Orders Snapshot */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Live Crop Auctions</h2>
            <Link
              to="/marketplace"
              className="text-xs font-semibold text-[#16452d] dark:text-[#6cc08a] hover:underline"
            >
              View all lots →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {activeListings.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#e3dac0] dark:border-[#2b3a2c] overflow-hidden bg-[#f3efe0]/40 dark:bg-[#111b13] flex flex-col"
              >
                <div className="h-32 w-full">
                  <ResilientImage src={item.image_url} alt={item.crop_name} />
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="font-display font-bold text-sm truncate">{item.crop_name}</div>
                  <div className="text-xs text-[#667060] dark:text-[#a8b5a0] truncate">
                    {item.quantity} {item.unit} · {item.grade} · {item.location}
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[#16452d] dark:text-[#6cc08a]">
                      Highest: ₹{item.highest_bid || item.min_price}/{item.unit}
                    </span>
                    <span className="text-[#d99a1e] font-medium">
                      {item.is_perishable ? 'Perishable · Early Order' : `${item.bid_count} bids`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Perishable Early Orders</h2>
            <Link
              to="/early-orders"
              className="text-xs font-semibold text-[#16452d] dark:text-[#6cc08a] hover:underline"
            >
              Manage →
            </Link>
          </div>
          <div className="space-y-3">
            {earlyOrders.length === 0 ? (
              <p className="text-xs text-[#667060] dark:text-[#a8b5a0]">
                No perishable early orders recorded yet.
              </p>
            ) : (
              earlyOrders.slice(0, 4).map((eo) => (
                <div
                  key={eo.id}
                  className="rounded-xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{eo.crop_name}</span>
                    <span className="tabular-nums text-[#16452d] dark:text-[#6cc08a]">
                      {eo.quantity} {eo.unit} · ₹{eo.locked_price}/{eo.unit}
                    </span>
                  </div>
                  <div className="text-[#667060] dark:text-[#a8b5a0] flex items-center justify-between">
                    <span>
                      {eo.buyer_name} → {eo.farmer_name}
                    </span>
                    <span className="capitalize font-medium text-[#d99a1e]">
                      {eo.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

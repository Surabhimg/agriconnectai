import React, { useMemo, useState } from 'react';
import {
  Search,
  Gavel,
  Clock,
  X,
  ArrowUpRight,
  Snowflake,
  CheckCircle2,
} from 'lucide-react';
import type {
  BidRow,
  CropListingRow,
  PlatformUser,
  WalletRow,
} from '../types/platform.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface LiveMarketplaceViewProps {
  user: PlatformUser;
  listings: CropListingRow[];
  bids: BidRow[];
  wallet: WalletRow | null;
  onRefresh: () => void;
}

function getDaysUntilHarvest(harvestDate: string): number {
  const diff = new Date(harvestDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

function formatAuctionLeft(endsAt: string): string {
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return 'Closed';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${h}h ${m}m left`;
}

export const LiveMarketplaceView: React.FC<LiveMarketplaceViewProps> = ({
  user,
  listings,
  bids,
  wallet,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minQty, setMinQty] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [perishableOnly, setPerishableOnly] = useState(false);

  const [activeListingId, setActiveListingId] = useState<string | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [bidQuantity, setBidQuantity] = useState('');
  const [bidNote, setBidNote] = useState('');
  const [earlyQty, setEarlyQty] = useState('50');
  const [actionBusy, setActionBusy] = useState(false);
  const [modalFeedback, setModalFeedback] = useState('');
  const [modalError, setModalError] = useState('');

  const canBid = ['buyer', 'trading_centre', 'admin'].includes(user.role);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (item.status === 'removed') return false;
      const q = search.trim().toLowerCase();
      if (
        q &&
        !item.crop_name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.farmer_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        locationFilter.trim() &&
        !item.location.toLowerCase().includes(locationFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (maxPrice && Number(maxPrice) > 0 && item.min_price > Number(maxPrice)) {
        return false;
      }
      if (minQty && Number(minQty) > 0 && item.quantity < Number(minQty)) {
        return false;
      }
      if (gradeFilter !== 'All' && item.grade !== gradeFilter) {
        return false;
      }
      if (perishableOnly && !item.is_perishable) {
        return false;
      }
      return true;
    });
  }, [listings, search, locationFilter, maxPrice, minQty, gradeFilter, perishableOnly]);

  const activeListing = useMemo(
    () => listings.find((l) => l.id === activeListingId) || null,
    [listings, activeListingId],
  );

  const activeListingBids = useMemo(
    () =>
      activeListing
        ? bids
            .filter((b) => b.listing_id === activeListing.id)
            .sort((a, b) => b.amount - a.amount)
        : [],
    [bids, activeListing],
  );

  const openModal = (listing: CropListingRow) => {
    setActiveListingId(listing.id);
    const minValid =
      listing.highest_bid > 0
        ? Math.max(listing.min_price, listing.highest_bid + 1)
        : listing.min_price;
    setBidAmount(String(minValid));
    setBidQuantity(String(listing.quantity));
    setBidNote('');
    setEarlyQty(String(Math.min(50, listing.quantity)));
    setModalError('');
    setModalFeedback('');
  };

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;
    setModalError('');
    setModalFeedback('');
    setActionBusy(true);
    try {
      await apiFetch(`/api/listings/${activeListing.id}/bids`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(bidAmount),
          quantity: Number(bidQuantity),
          note: bidNote,
        }),
      });
      setModalFeedback(`Live bid of ₹${bidAmount}/${activeListing.unit} placed successfully!`);
      onRefresh();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Unable to place bid.');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePreBookEarlyOrder = async () => {
    if (!activeListing) return;
    setModalError('');
    setModalFeedback('');
    setActionBusy(true);
    try {
      const res = await apiFetch<{ advanceHeld: number; receiptCode: string }>(
        '/api/early-orders',
        {
          method: 'POST',
          body: JSON.stringify({
            listingId: activeListing.id,
            quantity: Number(earlyQty),
          }),
        },
      );
      setModalFeedback(
        `Early order pre-booked! 20% sandbox advance (₹${res.advanceHeld.toLocaleString('en-IN')}) held under receipt ${res.receiptCode}.`,
      );
      onRefresh();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Early order failed.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Live Crop Marketplace & Auctions
          </h1>
          <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
            Real-time WebSocket bidding above farmer minimum floor · 20% advance early orders on perishables.
          </p>
        </div>
        {wallet && canBid && (
          <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] px-4 py-2 text-xs tabular-nums">
            Sandbox Wallet:{' '}
            <strong className="text-[#16452d] dark:text-[#6cc08a]">
              ₹{wallet.balance.toLocaleString('en-IN')}
            </strong>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-[#667060] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crop, category, or farmer..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs"
          />
        </div>

        <input
          type="text"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          placeholder="District / Location..."
          className="px-3 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs"
        />

        <input
          type="number"
          min={1}
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Max floor ₹"
          className="px-3 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs tabular-nums"
        />

        <input
          type="number"
          min={1}
          value={minQty}
          onChange={(e) => setMinQty(e.target.value)}
          placeholder="Min qty"
          className="px-3 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs tabular-nums"
        />

        <div className="flex items-center gap-2">
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="flex-1 px-2.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs"
          >
            <option value="All">All Grades</option>
            <option value="Grade A+">Grade A+</option>
            <option value="Grade A">Grade A</option>
            <option value="Organic Certified">Organic</option>
            <option value="Grade B">Grade B</option>
          </select>
          <button
            type="button"
            onClick={() => setPerishableOnly((v) => !v)}
            className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors shrink-0 ${
              perishableOnly
                ? 'bg-[#16452d] text-[#fffef9] border-[#16452d]'
                : 'bg-[#f3efe0]/60 dark:bg-[#0f1710] border-[#e3dac0] dark:border-[#2b3a2c]'
            }`}
            title="Show perishable crops eligible for Early Orders"
          >
            Early Order
          </button>
        </div>
      </div>

      {/* Crop Cards Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredListings.map((item) => {
          const isOpen = ['available', 'bidding'].includes(item.status);
          const daysToHarvest = getDaysUntilHarvest(item.harvest_date);

          return (
            <article
              key={item.id}
              className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col"
            >
              <div className="h-48 w-full relative">
                <ResilientImage src={item.image_url} alt={item.crop_name} />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white">
                  <span className="px-2.5 py-1 rounded-full bg-[#14392a]/90 backdrop-blur-sm">
                    {item.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm tabular-nums">
                    {isOpen ? formatAuctionLeft(item.auction_ends_at) : item.status.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs text-[#667060] dark:text-[#a8b5a0]">
                    {item.farmer_name} · {item.location} · {item.grade}
                  </div>
                  <h2 className="font-display text-xl font-bold leading-snug">
                    {item.crop_name}
                  </h2>
                  <p className="text-xs text-[#667060] dark:text-[#a8b5a0] line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  {Boolean(item.is_perishable) && (
                    <div className="text-xs font-medium text-[#16452d] dark:text-[#6cc08a] flex items-center gap-1.5 pt-1">
                      <Snowflake className="w-3.5 h-3.5 text-[#d99a1e] shrink-0" />
                      <span>
                        Perishable · {daysToHarvest} days to harvest · 20% advance Early Order
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c]">
                  <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div>
                      <div className="text-[#667060] dark:text-[#a8b5a0]">Stock</div>
                      <div className="font-bold">
                        {item.quantity} {item.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#667060] dark:text-[#a8b5a0]">Floor Price</div>
                      <div className="font-bold">
                        ₹{item.min_price}/{item.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#667060] dark:text-[#a8b5a0]">Highest Bid</div>
                      <div className="font-bold text-[#16452d] dark:text-[#6cc08a]">
                        {item.highest_bid > 0 ? `₹${item.highest_bid}/${item.unit}` : 'Open'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openModal(item)}
                    className="w-full py-2.5 px-4 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-xs font-semibold flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    <span>
                      {canBid && isOpen
                        ? 'Bid Live / Early Order'
                        : 'Inspect Live Bid Stream'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Live Bidding & Perishable Early-Order Modal */}
      {activeListing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#e3dac0] dark:border-[#2b3a2c] pb-4">
              <div>
                <div className="text-xs font-semibold text-[#d99a1e]">
                  {activeListing.farmer_name} · {activeListing.location} · {activeListing.grade}
                </div>
                <h2 className="font-display text-2xl font-bold mt-0.5">
                  {activeListing.crop_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveListingId(null)}
                className="p-2 rounded-full bg-[#f3efe0] dark:bg-[#111b13] hover:bg-[#e3dac0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalFeedback && (
              <div className="rounded-2xl bg-[#e8f5ec] dark:bg-[#14392a]/60 border border-[#2e8b57]/30 px-4 py-3 text-xs text-[#16452d] dark:text-[#6cc08a] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{modalFeedback}</span>
              </div>
            )}
            {modalError && (
              <div className="rounded-2xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-4 py-3 text-xs text-[#b23a2b] dark:text-[#f28b7d]">
                {modalError}
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-5">
              {/* Left: Live Auction Bidding */}
              <div className="rounded-2xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-base">Live WebSocket Auction</div>
                  <span className="text-xs text-[#d99a1e] font-semibold inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {formatAuctionLeft(activeListing.auction_ends_at)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] p-3 border border-[#e3dac0] dark:border-[#2b3a2c]">
                    <div className="text-[#667060] dark:text-[#a8b5a0]">Minimum Price</div>
                    <div className="font-bold text-base">
                      ₹{activeListing.min_price}/{activeListing.unit}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] p-3 border border-[#e3dac0] dark:border-[#2b3a2c]">
                    <div className="text-[#667060] dark:text-[#a8b5a0]">Current Highest</div>
                    <div className="font-bold text-base text-[#16452d] dark:text-[#6cc08a]">
                      {activeListing.highest_bid > 0
                        ? `₹${activeListing.highest_bid}/${activeListing.unit}`
                        : 'No bids yet'}
                    </div>
                  </div>
                </div>

                {canBid && ['available', 'bidding'].includes(activeListing.status) && (
                  <form onSubmit={handlePlaceBid} className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Your Bid (₹/{activeListing.unit})
                        </label>
                        <input
                          type="number"
                          min={Math.max(activeListing.min_price, activeListing.highest_bid + 1)}
                          value={bidAmount}
                          onChange={(e) => setBidAmount(e.target.value)}
                          required
                          className="w-full px-3 py-2 rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Quantity ({activeListing.unit})
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={activeListing.quantity}
                          value={bidQuantity}
                          onChange={(e) => setBidQuantity(e.target.value)}
                          required
                          className="w-full px-3 py-2 rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      value={bidNote}
                      onChange={(e) => setBidNote(e.target.value)}
                      placeholder="Optional note (e.g. refrigerated truck ready)"
                      className="w-full px-3 py-2 rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={actionBusy}
                      className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-xs font-semibold shadow-md disabled:opacity-50"
                    >
                      {actionBusy ? 'Submitting...' : 'Place / Raise Live Bid'}
                    </button>
                  </form>
                )}

                <div className="space-y-2 pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
                    Real-Time Bid Feed ({activeListingBids.length})
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1.5">
                    {activeListingBids.length === 0 ? (
                      <p className="text-xs text-[#667060]">No bids placed yet.</p>
                    ) : (
                      activeListingBids.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between text-xs rounded-xl bg-[#fffef9] dark:bg-[#18231a] px-3 py-2 border border-[#e3dac0]/70 dark:border-[#2b3a2c] tabular-nums"
                        >
                          <div>
                            <div className="font-semibold">{b.buyer_name}</div>
                            <div className="text-[10px] text-[#667060]">
                              {b.quantity} {activeListing.unit} · {b.status}
                            </div>
                          </div>
                          <div className="font-bold text-[#16452d] dark:text-[#6cc08a]">
                            ₹{b.amount}/{activeListing.unit}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Perishable Early Order Panel */}
              <div className="rounded-2xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#d99a1e]/40 p-4 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-[#d99a1e] flex items-center gap-1.5">
                    <Snowflake className="w-3.5 h-3.5" />
                    Perishable Harvest Pre-Booking
                  </div>
                  <div className="font-display font-bold text-base mt-0.5">
                    Early Order (20% Sandbox Advance)
                  </div>
                </div>

                {activeListing.is_perishable ? (
                  (() => {
                    const lockedPrice = Math.max(
                      activeListing.min_price,
                      activeListing.highest_bid,
                    );
                    const qtyNum = Math.max(1, Number(earlyQty) || 0);
                    const totalVal = Math.round(lockedPrice * qtyNum);
                    const advance20 = Math.round(totalVal * 0.2);

                    return (
                      <div className="space-y-3 text-xs">
                        <p className="text-[#667060] dark:text-[#a8b5a0] leading-relaxed">
                          Harvest in{' '}
                          <strong className="text-[#1c2b1f] dark:text-[#efe9d6]">
                            {getDaysUntilHarvest(activeListing.harvest_date)} days
                          </strong>{' '}
                          ({activeListing.harvest_date}). Lock supply before picking by holding a 20% advance from your Sandbox Wallet. Full automatic refund if farmer rejects or harvest fails.
                        </p>

                        <div className="rounded-xl bg-[#fffef9] dark:bg-[#18231a] p-3 border border-[#e3dac0] dark:border-[#2b3a2c] space-y-1.5 tabular-nums">
                          <div className="flex justify-between">
                            <span>Locked Harvest Price</span>
                            <strong>
                              ₹{lockedPrice}/{activeListing.unit}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Estimated Total Value</span>
                            <strong>₹{totalVal.toLocaleString('en-IN')}</strong>
                          </div>
                          <div className="flex justify-between text-[#16452d] dark:text-[#6cc08a] font-bold pt-1 border-t border-[#e3dac0] dark:border-[#2b3a2c]">
                            <span>20% Sandbox Advance Hold</span>
                            <span>₹{advance20.toLocaleString('en-IN')}</span>
                          </div>
                        </div>

                        {canBid && ['available', 'bidding'].includes(activeListing.status) && (
                          <>
                            <div>
                              <label className="block text-[11px] font-semibold mb-1">
                                Early-Order Quantity ({activeListing.unit})
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={activeListing.quantity}
                                value={earlyQty}
                                onChange={(e) => setEarlyQty(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={handlePreBookEarlyOrder}
                              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#d99a1e] to-[#b87b0e] text-[#14392a] text-xs font-bold shadow-md disabled:opacity-50"
                            >
                              Pre-Book Early Order (Hold ₹{advance20.toLocaleString('en-IN')})
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <p className="text-xs text-[#667060] dark:text-[#a8b5a0] leading-relaxed">
                    This crop is a shelf-stable non-perishable lot ({activeListing.category}). Use the Live WebSocket Auction panel on the left to submit your direct bid.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Sprout,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Upload,
  Gavel,
} from 'lucide-react';
import type { BidRow, CropListingRow, PlatformUser } from '../types/platform.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CropManagerViewProps {
  user: PlatformUser;
  listings: CropListingRow[];
  bids: BidRow[];
  onRefresh: () => void;
}

const IMAGE_PRESETS = [
  {
    label: 'Nati Tomatoes',
    url: '/src/assets/images/crop_tomato_vegetables_1796042010021.jpg',
  },
  {
    label: 'Finger Millet (Ragi)',
    url: '/src/assets/images/crop_ragi_millets_1796042008695.jpg',
  },
  {
    label: 'Golden Turmeric',
    url: '/src/assets/images/crop_turmeric_spice_1796042009337.jpg',
  },
  {
    label: 'Arabica Coffee',
    url: '/src/assets/images/crop_arabica_coffee_1796042009667.jpg',
  },
];

function compressImageToJpeg(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Unable to read image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to load file'));
    reader.readAsDataURL(file);
  });
}

function formatTimeLeft(endsAt: string): string {
  const diffMs = new Date(endsAt).getTime() - Date.now();
  if (diffMs <= 0) return 'Closed';
  const hrs = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${hrs}h ${mins}m left`;
}

export const CropManagerView: React.FC<CropManagerViewProps> = ({
  user,
  listings,
  bids,
  onRefresh,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [cropName, setCropName] = useState('');
  const [category, setCategory] = useState('Vegetables');
  const [quantity, setQuantity] = useState('200');
  const [unit, setUnit] = useState('kg');
  const [grade, setGrade] = useState('Grade A');
  const [harvestDate, setHarvestDate] = useState(
    new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
  );
  const [expectedPrice, setExpectedPrice] = useState('25');
  const [minPrice, setMinPrice] = useState('18');
  const [location, setLocation] = useState(user.location || 'Shivamogga, Karnataka');
  const [description, setDescription] = useState('');
  const [isPerishable, setIsPerishable] = useState(true);
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].url);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [confirmBidId, setConfirmBidId] = useState<string | null>(null);

  const myListings =
    user.role === 'admin'
      ? listings
      : listings.filter((l) => l.farmer_id === user.id);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToJpeg(file);
      setImageUrl(compressed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ pointsAwarded: number }>('/api/listings', {
        method: 'POST',
        body: JSON.stringify({
          cropName,
          category,
          quantity: Number(quantity),
          unit,
          grade,
          harvestDate,
          expectedPrice: Number(expectedPrice),
          minPrice: Number(minPrice),
          location,
          description,
          imageUrl,
          isPerishable,
          auctionHours: 48,
        }),
      });
      setFeedback(`Listing published! Earned +${res.pointsAwarded} farmer reward points.`);
      setCropName('');
      setDescription('');
      setShowForm(false);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptBid = async (bidId: string) => {
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ pointsAwarded: number }>(`/api/bids/${bidId}/accept`, {
        method: 'POST',
      });
      setConfirmBidId(null);
      setFeedback(
        `Bid accepted! Listing closed, transaction & shipment request created, and +${res.pointsAwarded} reward points awarded.`,
      );
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to accept bid.');
    }
  };

  const handleRejectBid = async (bidId: string) => {
    setError('');
    try {
      await apiFetch(`/api/bids/${bidId}/reject`, { method: 'POST' });
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reject bid.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            My Crop Listings & Bid Comparison
          </h1>
          <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
            Add direct harvest lots, enable perishable early orders, and compare live buyer bids.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-sm font-semibold shadow-md hover:brightness-105 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : 'List New Crop (+50 pts)'}</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#e8f5ec] dark:bg-[#14392a]/60 border border-[#2e8b57]/30 px-4 py-3 text-sm text-[#16452d] dark:text-[#6cc08a]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-4 py-3 text-sm text-[#b23a2b] dark:text-[#f28b7d]">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreateListing}
          className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-6 shadow-md space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#e3dac0] dark:border-[#2b3a2c] pb-3">
            <h2 className="font-display text-xl font-bold">Create Direct Crop Listing</h2>
            <span className="text-xs text-[#2e8b57] dark:text-[#6cc08a] font-semibold">
              100% Free for Farmers
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Crop Name</label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g. Tomatoes"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
              >
                <option>Vegetables</option>
                <option>Fruits</option>
                <option>Grains & Millets</option>
                <option>Spices</option>
                <option>Coffee & Plantation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Quality Grade</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
              >
                <option>Grade A+</option>
                <option>Grade A</option>
                <option>Organic Certified</option>
                <option>Grade B</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
                >
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                  <option value="tonne">tonne</option>
                  <option value="crate">crate</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Expected Price (₹/{unit})</label>
              <input
                type="number"
                min={1}
                required
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Minimum Price Floor (₹/{unit})</label>
              <input
                type="number"
                min={1}
                required
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Harvest Date</label>
              <input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Farm Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
              />
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/80 dark:bg-[#111b13] border border-[#d99a1e]/40 cursor-pointer text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isPerishable}
                  onChange={(e) => setIsPerishable(e.target.checked)}
                  className="w-4 h-4 accent-[#16452d]"
                />
                <span>Perishable Harvest (Enables 20% Advance Early Orders)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Crop Description & Packing</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Moisture level, crate packing, pesticide-free details..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">Crop Photo Preset or Upload</label>
            <div className="flex flex-wrap items-center gap-2.5">
              {IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    imageUrl === preset.url
                      ? 'bg-[#16452d] text-[#fffef9] border-[#16452d]'
                      : 'bg-[#f3efe0] dark:bg-[#111b13] border-[#e3dac0] dark:border-[#2b3a2c]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[#d99a1e] text-[#1c2b1f] dark:text-[#e8b24a] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-full border border-[#e3dac0] dark:border-[#2b3a2c] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-sm font-semibold shadow-md disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Crop Lot'}
            </button>
          </div>
        </form>
      )}

      {/* Listings + Bid Comparison Tables */}
      <div className="space-y-5">
        {myListings.length === 0 ? (
          <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-10 text-center space-y-2">
            <Sprout className="w-8 h-8 mx-auto text-[#2e8b57]" />
            <div className="font-display text-lg font-bold">No crop listings yet</div>
            <p className="text-xs text-[#667060] dark:text-[#a8b5a0]">
              Click &ldquo;List New Crop&rdquo; above to add your harvest and receive live buyer bids.
            </p>
          </div>
        ) : (
          myListings.map((listing) => {
            const listingBids = bids
              .filter((b) => b.listing_id === listing.id)
              .sort((a, b) => b.amount - a.amount);

            return (
              <div
                key={listing.id}
                className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] overflow-hidden shadow-sm"
              >
                <div className="grid md:grid-cols-12">
                  <div className="md:col-span-4 min-h-[200px]">
                    <ResilientImage src={listing.image_url} alt={listing.crop_name} />
                  </div>
                  <div className="md:col-span-8 p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[#667060] dark:text-[#a8b5a0]">
                          {listing.category} · {listing.grade} · {listing.location}
                        </div>
                        <h3 className="font-display text-xl font-bold mt-0.5">
                          {listing.crop_name}
                        </h3>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#d99a1e]">
                          {listing.status}
                        </div>
                        <div className="text-xs text-[#667060] dark:text-[#a8b5a0] inline-flex items-center gap-1 mt-0.5">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTimeLeft(listing.auction_ends_at)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-[#f3efe0]/70 dark:bg-[#111b13] p-3.5 text-xs tabular-nums">
                      <div>
                        <div className="text-[#667060] dark:text-[#a8b5a0]">Quantity</div>
                        <div className="font-bold text-sm mt-0.5">
                          {listing.quantity} {listing.unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#667060] dark:text-[#a8b5a0]">Min / Expected</div>
                        <div className="font-bold text-sm mt-0.5">
                          ₹{listing.min_price}–₹{listing.expected_price}/{listing.unit}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#667060] dark:text-[#a8b5a0]">Highest Bid</div>
                        <div className="font-bold text-sm text-[#16452d] dark:text-[#6cc08a] mt-0.5">
                          {listing.highest_bid > 0
                            ? `₹${listing.highest_bid}/${listing.unit}`
                            : 'No bids yet'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#667060] dark:text-[#a8b5a0]">Harvest & Mode</div>
                        <div className="font-bold text-sm mt-0.5">
                          {listing.harvest_date} {listing.is_perishable ? '· Perishable' : ''}
                        </div>
                      </div>
                    </div>

                    {/* Side-by-side Bid Comparison Table */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
                        <Gavel className="w-3.5 h-3.5 text-[#d99a1e]" />
                        <span>Buyer Bid Comparison ({listingBids.length})</span>
                      </div>
                      {listingBids.length === 0 ? (
                        <p className="text-xs text-[#667060] dark:text-[#a8b5a0]">
                          Waiting for live bids from registered buyers.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead>
                              <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060] dark:text-[#a8b5a0]">
                                <th className="py-2 pr-3">Buyer</th>
                                <th className="py-2 pr-3">Bid / {listing.unit}</th>
                                <th className="py-2 pr-3">Total Value</th>
                                <th className="py-2 pr-3">Status</th>
                                <th className="py-2 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
                              {listingBids.map((bid) => (
                                <tr key={bid.id} className="tabular-nums">
                                  <td className="py-2.5 pr-3">
                                    <div className="font-semibold">{bid.buyer_name}</div>
                                    <div className="text-[11px] text-[#667060] dark:text-[#a8b5a0]">
                                      {bid.buyer_location}
                                    </div>
                                  </td>
                                  <td className="py-2.5 pr-3 font-bold text-[#16452d] dark:text-[#6cc08a]">
                                    ₹{bid.amount}
                                  </td>
                                  <td className="py-2.5 pr-3 font-semibold">
                                    ₹{(bid.amount * bid.quantity).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2.5 pr-3 capitalize">{bid.status}</td>
                                  <td className="py-2.5 text-right">
                                    {bid.status === 'pending' &&
                                    ['available', 'bidding'].includes(listing.status) ? (
                                      confirmBidId === bid.id ? (
                                        <div className="inline-flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => handleAcceptBid(bid.id)}
                                            className="px-3 py-1 rounded-full bg-[#16452d] text-white font-semibold"
                                          >
                                            Confirm Accept
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmBidId(null)}
                                            className="px-2.5 py-1 rounded-full border border-[#e3dac0] dark:border-[#2b3a2c]"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="inline-flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => setConfirmBidId(bid.id)}
                                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2e8b57] text-white font-semibold hover:brightness-105"
                                          >
                                            <CheckCircle2 className="w-3 h-3" />
                                            Accept
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleRejectBid(bid.id)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#b23a2b]/40 text-[#b23a2b] font-semibold"
                                          >
                                            <XCircle className="w-3 h-3" />
                                            Reject
                                          </button>
                                        </div>
                                      )
                                    ) : (
                                      <span className="text-[11px] text-[#667060]">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

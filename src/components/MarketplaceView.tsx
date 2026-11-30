import React, { useMemo, useState } from 'react';
import { Search, MapPin, Gavel, X, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import type {
  Bid,
  CropListing,
  CropType,
  Language,
  RewardAccount,
  UserProfile,
} from '../types/agri';
import { TRANSLATIONS } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';
import {
  acceptBidWithConfirmation,
  rejectBid,
  submitCompetitiveBid,
} from '../lib/agriService';

interface MarketplaceViewProps {
  profile: UserProfile;
  language: Language;
  listings: CropListing[];
  bids: Bid[];
  rewards: RewardAccount | null;
  selectedListing: CropListing | null;
  onSelectListing: (listing: CropListing | null) => void;
}

const CROP_CATEGORIES: ('All' | CropType)[] = [
  'All',
  'Grains & Millets',
  'Spices',
  'Coffee & Plantation',
  'Vegetables',
  'Pulses & Oilseeds',
  'Fruits',
];

function formatBidTime(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Recent';
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  profile,
  language,
  listings,
  bids,
  rewards,
  selectedListing,
  onSelectListing,
}) => {
  const t = TRANSLATIONS[language];
  const isKn = language === 'kn';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | CropType>('All');
  const [locationQuery, setLocationQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Bid Form State
  const [bidAmount, setBidAmount] = useState('');
  const [bidQuantity, setBidQuantity] = useState('');
  const [bidNote, setBidNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmAcceptBid, setConfirmAcceptBid] = useState<Bid | null>(null);

  const visibleListings = useMemo(() => {
    return listings.filter((item) => {
      if (item.status === 'inactive' && item.farmerId !== profile.uid && profile.role !== 'admin') {
        return false;
      }
      if (selectedCategory !== 'All' && item.cropType !== selectedCategory) return false;
      if (
        searchQuery.trim() &&
        !`${item.cropName} ${item.farmerName} ${item.location} ${item.description}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      if (
        locationQuery.trim() &&
        !item.location.toLowerCase().includes(locationQuery.toLowerCase())
      ) {
        return false;
      }
      const maxP = Number(maxPrice);
      if (maxPrice && Number.isFinite(maxP) && maxP > 0 && item.expectedPrice > maxP) {
        return false;
      }
      return true;
    });
  }, [listings, selectedCategory, searchQuery, locationQuery, maxPrice, profile]);

  const activeListing = useMemo(() => {
    if (!selectedListing) return null;
    return listings.find((l) => l.id === selectedListing.id) || selectedListing;
  }, [listings, selectedListing]);

  const listingBids = useMemo(() => {
    if (!activeListing) return [];
    return bids.filter((b) => b.listingId === activeListing.id);
  }, [bids, activeListing]);

  const openListingModal = (listing: CropListing) => {
    setFeedback(null);
    setConfirmAcceptBid(null);
    const suggestedPrice =
      listing.highestBid > 0 ? listing.highestBid + 50 : listing.expectedPrice + 50;
    setBidAmount(String(suggestedPrice));
    setBidQuantity(String(listing.quantity));
    setBidNote('');
    onSelectListing(listing);
  };

  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      await submitCompetitiveBid({
        listing: activeListing,
        buyerId: profile.uid,
        buyerName: profile.fullName,
        buyerLocation: profile.location || profile.villageDistrict || 'Karnataka',
        amount: Number(bidAmount),
        quantity: Number(bidQuantity),
        note: bidNote,
        isSampleBid: false,
      });
      setFeedback({
        type: 'ok',
        text: isKn
          ? 'ನಿಮ್ಮ ಬಿಡ್ ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ!'
          : 'Competitive bid submitted and recorded in Firestore.',
      });
      setBidNote('');
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit bid.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateSampleBid = async () => {
    if (!activeListing) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const sampleAmount =
        activeListing.highestBid > 0
          ? activeListing.highestBid + 120
          : Math.round(activeListing.expectedPrice * 1.05);
      await submitCompetitiveBid({
        listing: activeListing,
        buyerId: 'sample_buyer_deccan',
        buyerName: 'Deccan Agro Wholesale (Sample Buyer)',
        buyerLocation: 'Yeshwanthpur APMC, Bengaluru',
        amount: sampleAmount,
        quantity: activeListing.quantity,
        note: 'Sample demo buyer bid for testing farmer review & acceptance.',
        isSampleBid: true,
      });
      setFeedback({
        type: 'ok',
        text: isKn
          ? 'ಮಾದರಿ ಖರೀದಿದಾರ ಬಿಡ್ ಸೃಷ್ಟಿಸಲಾಗಿದೆ. ಈಗ ನೀವು ಅದನ್ನು ಪರಿಶೀಲಿಸಿ ಸ್ವೀಕರಿಸಬಹುದು.'
          : 'Demo buyer bid created! Review and accept it below to test the transaction flow.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to simulate sample bid.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAccept = async () => {
    if (!confirmAcceptBid || !activeListing) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await acceptBidWithConfirmation({
        bid: confirmAcceptBid,
        listing: activeListing,
        currentFarmerId: profile.uid,
        currentRewardAccount: rewards,
      });
      setConfirmAcceptBid(null);
      setFeedback({
        type: 'ok',
        text: isKn
          ? 'ಬಿಡ್ ಸ್ವೀಕರಿಸಲಾಗಿದೆ! ವಹಿವಾಟು ರಚಿಸಲಾಗಿದೆ ಮತ್ತು +150 ಬಹುಮಾನ ಅಂಕಗಳು ಸೇರಿವೆ.'
          : 'Bid accepted! Trade transaction created and +150 reward points awarded.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to accept bid.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectBid = async (bid: Bid) => {
    setSubmitting(true);
    try {
      await rejectBid(bid);
      setFeedback({
        type: 'ok',
        text: 'Bid marked as rejected.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to reject bid.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
          {t.marketplace.title}
        </h1>
        <p className="text-sm text-[#4A5E52] mt-1">{t.marketplace.subtitle}</p>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="bg-white border border-[#E3DDD0] rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#5C7064] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.marketplace.searchPlaceholder}
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E3DDD0] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          <div className="md:col-span-4 relative">
            <MapPin className="w-4 h-4 text-[#5C7064] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder={t.marketplace.locationFilter}
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E3DDD0] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          <div className="md:col-span-3">
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={t.marketplace.maxPriceFilter}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E3DDD0] rounded-lg focus:outline-none focus:border-[#1B4D3E] tabular-nums"
            />
          </div>
        </div>

        {/* Category Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CROP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#1B4D3E] text-white'
                  : 'bg-[#FAF8F3] text-[#4A5E52] hover:text-[#11261B] border border-[#E3DDD0]'
              }`}
            >
              {cat === 'All' ? t.marketplace.allCategories : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Crop Cards Grid */}
      {visibleListings.length === 0 ? (
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-12 text-center">
          <p className="text-sm text-[#4A5E52]">
            {isKn
              ? 'ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ಹೊಂದುವ ಬೆಳೆ ಪಟ್ಟಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.'
              : 'No crop listings match your current filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleListings.map((crop) => (
            <article
              key={crop.id}
              className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-[#EFECE4] overflow-hidden">
                  <ResilientImage
                    src={crop.imageUrl}
                    alt={crop.cropName}
                    fallbackLabel={crop.cropName}
                  />
                </div>

                <div className="p-5">
                  {/* Quiet unboxed metadata line */}
                  <div className="flex items-center gap-1.5 text-xs text-[#5C7064] mb-1.5 flex-wrap">
                    <span>{crop.cropType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-medium text-[#1B4D3E]">{crop.status}</span>
                    {crop.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{t.marketplace.sampleTag}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#11261B] leading-snug mb-1">
                    {crop.cropName}
                  </h3>

                  <div className="text-xs text-[#4A5E52] mb-3">
                    {crop.farmerName} · {crop.location}
                  </div>

                  <p className="text-xs text-[#4A5E52] leading-relaxed line-clamp-2 mb-4">
                    {crop.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#EFECE4]">
                    <div>
                      <div className="text-[11px] text-[#5C7064]">
                        {t.marketplace.expectedPrice}
                      </div>
                      <div className="font-mono text-base font-bold text-[#11261B] tabular-nums">
                        ₹{crop.expectedPrice.toLocaleString('en-IN')}
                        <span className="text-xs font-normal text-[#5C7064]">/{crop.unit}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#5C7064]">
                        {t.marketplace.highestBid} ({crop.bidCount})
                      </div>
                      <div className="font-mono text-base font-bold text-[#2E7D32] tabular-nums">
                        {crop.highestBid > 0
                          ? `₹${crop.highestBid.toLocaleString('en-IN')}`
                          : t.marketplace.noBidsYet}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 pt-1 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#4A5E52] tabular-nums">
                  {crop.quantity} {crop.unit}
                </span>
                <button
                  type="button"
                  onClick={() => openListingModal(crop)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Gavel className="w-3.5 h-3.5" />
                  {t.marketplace.viewAndBid}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Crop Detail & Competitive Bidding Modal */}
      {activeListing && (
        <div className="fixed inset-0 z-50 bg-[#11261B]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD0] rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <div className="text-xs text-[#5C7064] mb-1">
                  {activeListing.cropType} · {activeListing.location} · Status:{' '}
                  <strong className="text-[#143D29] uppercase">{activeListing.status}</strong>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#11261B]">
                  {activeListing.cropName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectListing(null)}
                aria-label="Close"
                className="p-2 text-[#4A5E52] hover:text-[#11261B] rounded-lg hover:bg-[#FAF8F3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {feedback && (
              <div
                className={`mb-5 p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                  feedback.type === 'ok'
                    ? 'bg-[#F0F7F2] border-[#CFE4D5] text-[#143D29]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                {feedback.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
              <div className="md:col-span-5 aspect-[4/3] rounded-xl overflow-hidden border border-[#E3DDD0] bg-[#EFECE4]">
                <ResilientImage
                  src={activeListing.imageUrl}
                  alt={activeListing.cropName}
                  fallbackLabel={activeListing.cropName}
                />
              </div>

              <div className="md:col-span-7 space-y-3">
                <p className="text-sm text-[#4A5E52] leading-relaxed">
                  {activeListing.description}
                </p>

                <div className="grid grid-cols-2 gap-3 p-4 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0]">
                  <div>
                    <div className="text-xs text-[#5C7064]">Farmer</div>
                    <div className="text-sm font-semibold text-[#11261B]">
                      {activeListing.farmerName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C7064]">Available Quantity</div>
                    <div className="text-sm font-semibold text-[#11261B] tabular-nums">
                      {activeListing.quantity} {activeListing.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C7064]">Expected Price</div>
                    <div className="font-mono text-sm font-bold text-[#11261B] tabular-nums">
                      ₹{activeListing.expectedPrice.toLocaleString('en-IN')}/{activeListing.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C7064]">Highest Bid</div>
                    <div className="font-mono text-sm font-bold text-[#2E7D32] tabular-nums">
                      {activeListing.highestBid > 0
                        ? `₹${activeListing.highestBid.toLocaleString('en-IN')}/${activeListing.unit}`
                        : 'No bids yet'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bidding Actions */}
            {activeListing.status !== 'sold' && activeListing.status !== 'inactive' && (
              <div className="border-t border-[#E3DDD0] pt-6 mb-6">
                {activeListing.farmerId === profile.uid ? (
                  <div className="p-4 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#11261B]">
                        {isKn
                          ? 'ಇದು ನಿಮ್ಮ ಸ್ವಂತ ಬೆಳೆ ಪಟ್ಟಿಯಾಗಿದೆ'
                          : 'You own this crop listing'}
                      </div>
                      <p className="text-xs text-[#4A5E52] mt-0.5">
                        {isKn
                          ? 'ಡೆಮೊ ಪರೀಕ್ಷೆಗಾಗಿ ನೀವು ಮಾದರಿ ಖರೀದಿದಾರ ಬಿಡ್ ಅನ್ನು ಅನುಕರಿಸಬಹುದು.'
                          : 'To test the complete 8-step demo flow with one account, trigger a sample buyer bid below.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSimulateSampleBid}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {submitting ? 'Simulating...' : 'Simulate Sample Buyer Bid'}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitBid} className="space-y-4">
                    <h3 className="font-display text-base font-semibold text-[#11261B]">
                      {isKn ? 'ಸ್ಪರ್ಧಾತ್ಮಕ ಬಿಡ್ ಸಲ್ಲಿಸಿ' : 'Submit a Competitive Bid'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4A3B] mb-1">
                          Bid Price (₹ / {activeListing.unit})
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={bidAmount}
                          onChange={(e) => setBidAmount(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4A3B] mb-1">
                          Quantity ({activeListing.unit})
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          max={activeListing.quantity}
                          value={bidQuantity}
                          onChange={(e) => setBidQuantity(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2F4A3B] mb-1">
                          Estimated Total
                        </label>
                        <div className="px-3 py-2 text-sm font-mono font-bold text-[#143D29] bg-[#FAF8F3] border border-[#E3DDD0] rounded-lg tabular-nums">
                          ₹{(Number(bidAmount || 0) * Number(bidQuantity || 0)).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={bidNote}
                        onChange={(e) => setBidNote(e.target.value)}
                        placeholder="Optional pickup schedule or grading note..."
                        className="flex-1 px-3 py-2 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                      >
                        {submitting ? 'Submitting...' : t.common.submitBid}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Recorded Bids List */}
            <div className="border-t border-[#E3DDD0] pt-5">
              <h3 className="font-display text-base font-semibold text-[#11261B] mb-3">
                {isKn ? 'ಸಲ್ಲಿಕೆಯಾದ ಬಿಡ್‌ಗಳು' : 'Bid History on This Listing'} (
                {listingBids.length})
              </h3>
              {listingBids.length === 0 ? (
                <p className="text-xs text-[#5C7064]">
                  No private or user bids recorded for your account on this listing yet.
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE4]">
                  {listingBids.map((b) => (
                    <div
                      key={b.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#11261B]">
                          <span className="font-mono tabular-nums text-[#143D29]">
                            ₹{b.amount.toLocaleString('en-IN')}/{b.unit}
                          </span>{' '}
                          · {b.quantity} {b.unit} · {b.buyerName}
                        </div>
                        <div className="text-xs text-[#5C7064] mt-0.5">
                          {b.buyerLocation} · {formatBidTime(b.createdAt)} · Status:{' '}
                          <strong className="capitalize">{b.status}</strong>
                          {b.note ? ` · "${b.note}"` : ''}
                        </div>
                      </div>

                      {activeListing.farmerId === profile.uid &&
                        b.status === 'pending' &&
                        activeListing.status !== 'sold' && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => setConfirmAcceptBid(b)}
                              className="px-3 py-1.5 bg-[#1B4D3E] text-white text-xs font-semibold rounded-md hover:bg-[#143D29] cursor-pointer"
                            >
                              {t.common.accept}
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleRejectBid(b)}
                              className="px-3 py-1.5 bg-[#FAF8F3] border border-[#D5CEBE] text-[#4A5E52] text-xs font-medium rounded-md hover:bg-[#EFECE4] cursor-pointer"
                            >
                              {t.common.reject}
                            </button>
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Farmer Confirmation Prompt inside Detail Modal */}
            {confirmAcceptBid && (
              <div className="mt-6 p-5 rounded-xl bg-[#F0F7F2] border border-[#9EC5AB]">
                <h4 className="font-display text-base font-bold text-[#143D29] mb-1">
                  Confirm Bid Acceptance — ₹{confirmAcceptBid.amount.toLocaleString('en-IN')}/
                  {confirmAcceptBid.unit}
                </h4>
                <p className="text-xs text-[#2F4A3B] mb-4">
                  Confirming this bid from <strong>{confirmAcceptBid.buyerName}</strong> marks this
                  listing as sold, creates a verified trade transaction for ₹
                  {(confirmAcceptBid.amount * confirmAcceptBid.quantity).toLocaleString('en-IN')},
                  and awards +150 reward points.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmAccept}
                    className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] cursor-pointer"
                  >
                    {submitting ? 'Confirming...' : 'Confirm & Create Transaction'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAcceptBid(null)}
                    className="px-4 py-2 text-xs font-medium text-[#4A5E52] hover:text-[#11261B] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Plus,
  ShoppingBag,
  Sprout,
  Wallet as WalletIcon,
  Award,
  Gavel,
} from 'lucide-react';
import type {
  Bid,
  CropListing,
  Language,
  RewardAccount,
  TradeTransaction,
  UserProfile,
  Wallet,
  WorkspaceTab,
} from '../types/agri';
import { TRANSLATIONS } from '../i18n/translations';
import { acceptBidWithConfirmation, rejectBid } from '../lib/agriService';

interface DashboardHomeProps {
  profile: UserProfile;
  language: Language;
  listings: CropListing[];
  bids: Bid[];
  transactions: TradeTransaction[];
  wallet: Wallet | null;
  rewards: RewardAccount | null;
  onNavigate: (tab: WorkspaceTab) => void;
  onSelectListing: (listing: CropListing) => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  profile,
  language,
  listings,
  bids,
  transactions,
  wallet,
  rewards,
  onNavigate,
  onSelectListing,
}) => {
  const t = TRANSLATIONS[language];
  const isKn = language === 'kn';
  const isFarmer = profile.role === 'farmer';

  const myListings = listings.filter((l) => l.farmerId === profile.uid);
  const myFarmerBids = bids.filter((b) => b.farmerId === profile.uid);
  const pendingFarmerBids = myFarmerBids.filter((b) => b.status === 'pending');

  const availableCrops = listings.filter((l) => l.status === 'available' || l.status === 'bidding');
  const myBuyerBids = bids.filter((b) => b.buyerId === profile.uid);
  const activeBuyerBids = myBuyerBids.filter((b) => b.status === 'pending');
  const acceptedBuyerBids = myBuyerBids.filter((b) => b.status === 'accepted');

  const myTransactions = transactions.filter(
    (tx) => tx.farmerId === profile.uid || tx.buyerId === profile.uid,
  );
  const completedSales = myTransactions.filter((tx) => tx.farmerId === profile.uid);
  const buyerPurchases = myTransactions.filter((tx) => tx.buyerId === profile.uid);

  const [confirmAcceptBid, setConfirmAcceptBid] = React.useState<Bid | null>(null);
  const [busyBidId, setBusyBidId] = React.useState<string | null>(null);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);

  const handleConfirmAccept = async () => {
    if (!confirmAcceptBid) return;
    const targetListing = listings.find((l) => l.id === confirmAcceptBid.listingId);
    if (!targetListing) return;
    setBusyBidId(confirmAcceptBid.id);
    setActionMsg(null);
    try {
      await acceptBidWithConfirmation({
        bid: confirmAcceptBid,
        listing: targetListing,
        currentFarmerId: profile.uid,
        currentRewardAccount: rewards,
      });
      setActionMsg(
        isKn
          ? 'ಬಿಡ್ ಸ್ವೀಕರಿಸಲಾಗಿದೆ! ವಹಿವಾಟು ದಾಖಲಾಗಿದೆ ಮತ್ತು +150 ಬಹುಮಾನ ಅಂಕಗಳು ಸೇರಿವೆ.'
          : 'Bid accepted! Transaction recorded and +150 reward points awarded.',
      );
      setConfirmAcceptBid(null);
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'Failed to accept bid.');
    } finally {
      setBusyBidId(null);
    }
  };

  const handleReject = async (bid: Bid) => {
    setBusyBidId(bid.id);
    try {
      await rejectBid(bid);
    } finally {
      setBusyBidId(null);
    }
  };

  // 8-Step Demo Flow Progress
  const step1Done = Boolean(profile.uid);
  const step2Done = myListings.length > 0;
  const step3Done = availableCrops.length > 0;
  const step4Done = myBuyerBids.length > 0 || myFarmerBids.length > 0;
  const step5Done = myFarmerBids.some((b) => b.status === 'accepted') || acceptedBuyerBids.length > 0;
  const step6Done = myTransactions.length > 0;
  const step7Done = myTransactions.length > 0;
  const step8Done = (rewards?.points ?? 0) > 100;

  const demoSteps = [
    { label: isKn ? '1. ರೈತ ನೋಂದಣಿ' : '1. Farmer Registers', done: step1Done },
    { label: isKn ? '2. ಬೆಳೆ ಪಟ್ಟಿ' : '2. Lists Crop', done: step2Done },
    { label: isKn ? '3. ಮಾರುಕಟ್ಟೆ ವೀಕ್ಷಣೆ' : '3. Buyer Views', done: step3Done },
    { label: isKn ? '4. ಬಿಡ್ ಸಲ್ಲಿಕೆ' : '4. Places Bid', done: step4Done },
    { label: isKn ? '5. ಬಿಡ್ ಸ್ವೀಕಾರ' : '5. Farmer Accepts', done: step5Done },
    { label: isKn ? '6. ವಹಿವಾಟು ಸೃಷ್ಟಿ' : '6. Trade Created', done: step6Done },
    { label: isKn ? '7. ಇಬ್ಬರಿಗೂ ವೀಕ್ಷಣೆ' : '7. Both View Trade', done: step7Done },
    { label: isKn ? '8. ಬಹುಮಾನ ಅಂಕಗಳು' : '8. Rewards Earned', done: step8Done },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
            {t.dashboard.welcome}, {profile.fullName}
          </h1>
          <p className="text-sm text-[#4A5E52] mt-1">
            {isFarmer ? t.dashboard.farmerSubtitle : t.dashboard.buyerSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isFarmer ? (
            <button
              onClick={() => onNavigate('my-listings')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.dashboard.quickListCrop}
            </button>
          ) : (
            <button
              onClick={() => onNavigate('marketplace')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {t.dashboard.quickBrowseMarket}
            </button>
          )}
        </div>
      </div>

      {actionMsg && (
        <div className="p-4 rounded-xl bg-[#F0F7F2] border border-[#CFE4D5] text-sm text-[#143D29]">
          {actionMsg}
        </div>
      )}

      {/* Role KPI Grid */}
      {isFarmer ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.totalListings}</span>
              <Sprout className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {myListings.length}
            </div>
          </div>

          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.activeBids}</span>
              <Gavel className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {pendingFarmerBids.length}
            </div>
          </div>

          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.completedSales}</span>
              <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {completedSales.length}
            </div>
          </div>

          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.rewardPoints}</span>
              <Award className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {(rewards?.points ?? 0).toLocaleString('en-IN')} pts
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.availableCrops}</span>
              <Sprout className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {availableCrops.length}
            </div>
          </div>

          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.activeBids}</span>
              <Gavel className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {activeBuyerBids.length}
            </div>
          </div>

          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.acceptedBids}</span>
              <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              {acceptedBuyerBids.length} ({buyerPurchases.length})
            </div>
          </div>

          <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5C7064] mb-2">
              <span>{t.dashboard.demoWalletBalance}</span>
              <WalletIcon className="w-4 h-4 text-[#2E7D32]" />
            </div>
            <div className="font-display text-2xl font-bold text-[#11261B] tabular-nums">
              ₹{(wallet?.balance ?? 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      {/* Guided 8-Step Interactive Demo Flow */}
      <section className="bg-white border border-[#E3DDD0] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#11261B]">
              {t.dashboard.demoFlowTitle}
            </h2>
            <p className="text-xs text-[#4A5E52]">{t.dashboard.demoFlowDesc}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(isFarmer && !step2Done ? 'my-listings' : 'marketplace')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer shrink-0"
          >
            {isKn ? 'ಮುಂದಿನ ಹಂತಕ್ಕೆ ಹೋಗಿ' : 'Continue Demo Step'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {demoSteps.map((s) => (
            <div
              key={s.label}
              className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                s.done
                  ? 'bg-[#F0F7F2] border-[#CFE4D5] text-[#143D29]'
                  : 'bg-[#FAF8F3] border-[#E3DDD0] text-[#5C7064]'
              }`}
            >
              {s.done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-[#9AA89F] shrink-0 mt-0.5" />
              )}
              <span className="leading-snug font-medium">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Main Split: Pending Bids / Featured Crops + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#E3DDD0] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#11261B]">
              {isFarmer
                ? t.dashboard.pendingBidsTitle
                : isKn
                  ? 'ಖರೀದಿಗೆ ಲಭ್ಯವಿರುವ ಬೆಳೆಗಳು'
                  : 'Available Direct Farm Crops'}
            </h2>
            <button
              onClick={() => onNavigate(isFarmer ? 'my-listings' : 'marketplace')}
              className="text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
            >
              {isKn ? 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ' : 'View All'}
            </button>
          </div>

          {isFarmer ? (
            pendingFarmerBids.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[#D5CEBE] rounded-lg">
                <p className="text-sm text-[#4A5E52] mb-3">
                  {isKn
                    ? 'ಇನ್ನೂ ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇರುವ ಬಿಡ್‌ಗಳಿಲ್ಲ.'
                    : 'No pending bids yet. Publish a crop listing or simulate a sample buyer bid to test.'}
                </p>
                <button
                  onClick={() => onNavigate('my-listings')}
                  className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] cursor-pointer"
                >
                  {t.dashboard.quickListCrop}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {pendingFarmerBids.slice(0, 5).map((bid) => (
                  <div
                    key={bid.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#11261B]">
                        {bid.cropName}{' '}
                        <span className="font-mono tabular-nums text-[#1B4D3E]">
                          · ₹{bid.amount.toLocaleString('en-IN')}/{bid.unit}
                        </span>
                      </div>
                      <div className="text-xs text-[#5C7064] mt-0.5">
                        {bid.buyerName} · {bid.buyerLocation} · {bid.quantity} {bid.unit}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        disabled={busyBidId === bid.id}
                        onClick={() => setConfirmAcceptBid(bid)}
                        className="px-3 py-1.5 bg-[#1B4D3E] text-white text-xs font-semibold rounded-md hover:bg-[#143D29] cursor-pointer"
                      >
                        {t.common.accept}
                      </button>
                      <button
                        disabled={busyBidId === bid.id}
                        onClick={() => handleReject(bid)}
                        className="px-3 py-1.5 bg-[#FAF8F3] border border-[#D5CEBE] text-[#4A5E52] text-xs font-medium rounded-md hover:bg-[#EFECE4] cursor-pointer"
                      >
                        {t.common.reject}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="divide-y divide-[#EFECE4]">
              {availableCrops.slice(0, 4).map((crop) => (
                <div
                  key={crop.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#11261B] truncate">
                      {crop.cropName}
                    </div>
                    <div className="text-xs text-[#5C7064] mt-0.5">
                      {crop.farmerName} · {crop.location} · {crop.quantity} {crop.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-sm font-semibold text-[#143D29] tabular-nums">
                        ₹{crop.expectedPrice.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-[#5C7064]">per {crop.unit}</div>
                    </div>
                    <button
                      onClick={() => onSelectListing(crop)}
                      className="px-3 py-1.5 bg-[#1B4D3E] text-white text-xs font-semibold rounded-md hover:bg-[#143D29] cursor-pointer"
                    >
                      {isKn ? 'ಬಿಡ್ ಮಾಡಿ' : 'Bid'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E3DDD0] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#11261B]">
              {t.dashboard.recentTransactions}
            </h2>
            <button
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
            >
              {isKn ? 'ಎಲ್ಲಾ ವಹಿವಾಟು' : 'View All'}
            </button>
          </div>

          {myTransactions.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#D5CEBE] rounded-lg">
              <p className="text-sm text-[#4A5E52]">
                {isKn
                  ? 'ಬಿಡ್ ಸ್ವೀಕರಿಸಿದ ನಂತರ ವಹಿವಾಟು ದಾಖಲೆಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.'
                  : 'Recorded crop transactions will appear here once a bid is accepted.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE4]">
              {myTransactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#11261B]">{tx.cropName}</div>
                    <div className="text-xs text-[#5C7064]">
                      {tx.quantity} {tx.unit} · {tx.status}
                    </div>
                  </div>
                  <div className="text-right font-mono text-sm font-semibold text-[#143D29] tabular-nums">
                    ₹{tx.totalValue.toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mandatory Farmer Confirmation Modal */}
      {confirmAcceptBid && (
        <div className="fixed inset-0 z-50 bg-[#11261B]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD0] rounded-xl max-w-md w-full p-6">
            <h3 className="font-display text-xl font-bold text-[#11261B] mb-2">
              {isKn ? 'ಬಿಡ್ ಸ್ವೀಕಾರವನ್ನು ದೃಢೀಕರಿಸಿ' : 'Confirm Bid Acceptance'}
            </h3>
            <p className="text-sm text-[#4A5E52] leading-relaxed mb-4">
              {isKn
                ? 'ಈ ಬಿಡ್ ಅನ್ನು ಸ್ವೀಕರಿಸಿದ ನಂತರ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ಮಾರಾಟವಾಗಿದೆ ಎಂದು ಗುರುತಿಸಲಾಗುತ್ತದೆ ಮತ್ತು ವಹಿವಾಟು ದಾಖಲಾಗುತ್ತದೆ.'
                : 'Accepting this bid locks the crop listing as sold, creates a permanent trade transaction record for both parties, and awards you +150 reward points.'}
            </p>
            <div className="p-4 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0] space-y-1.5 text-sm mb-6">
              <div className="flex justify-between">
                <span className="text-[#5C7064]">Crop</span>
                <span className="font-semibold text-[#11261B]">{confirmAcceptBid.cropName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C7064]">Buyer</span>
                <span className="font-semibold text-[#11261B]">{confirmAcceptBid.buyerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C7064]">Agreed Price</span>
                <span className="font-mono font-semibold text-[#143D29] tabular-nums">
                  ₹{confirmAcceptBid.amount.toLocaleString('en-IN')}/{confirmAcceptBid.unit}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E3DDD0] pt-1.5 mt-1.5">
                <span className="text-[#5C7064]">Total Trade Value</span>
                <span className="font-mono font-bold text-[#143D29] tabular-nums">
                  ₹{(confirmAcceptBid.amount * confirmAcceptBid.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAcceptBid(null)}
                className="px-4 py-2 text-sm font-medium text-[#4A5E52] hover:text-[#11261B] cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={busyBidId === confirmAcceptBid.id}
                onClick={handleConfirmAccept}
                className="px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 cursor-pointer"
              >
                {busyBidId === confirmAcceptBid.id ? 'Confirming...' : t.common.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

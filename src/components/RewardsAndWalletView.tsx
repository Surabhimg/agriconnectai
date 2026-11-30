import React, { useState } from 'react';
import { Award, Wallet as WalletIcon, PlusCircle, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import type {
  Language,
  RewardAccount,
  RewardTransaction,
  Wallet,
  WalletTransaction,
} from '../types/agri';
import { REWARD_RULES } from '../data/sampleData';
import { creditDemoWallet } from '../lib/agriService';

export const FarmerRewardsView: React.FC<{
  language: Language;
  rewards: RewardAccount | null;
  rewardHistory: RewardTransaction[];
}> = ({ language, rewards, rewardHistory }) => {
  const isKn = language === 'kn';
  const points = rewards?.points ?? 0;
  const nextMilestone = points >= 700 ? 1000 : points >= 300 ? 700 : 300;
  const pct = Math.min(100, Math.round((points / nextMilestone) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
          {isKn ? 'ರೈತ ಬಹುಮಾನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Farmer Rewards Dashboard'}
        </h1>
        <p className="text-sm text-[#4A5E52] mt-1">
          {isKn
            ? 'ವೇದಿಕೆಯ ದೃಢೀಕೃತ ಚಟುವಟಿಕೆಗಳಿಂದ ಗಳಿಸಿದ ಡೆಮೊ ಬಹುಮಾನ ಅಂಕಗಳು.'
            : 'Demo reward points earned automatically from verified listings and completed crop sales.'}
        </p>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 bg-[#143D29] text-white rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#C7DFCE] mb-2">
              <span>{isKn ? 'ಪ್ರಸ್ತುತ ಅಂಕಗಳು' : 'Current Demo Balance'}</span>
              <Award className="w-5 h-5 text-[#86EFAC]" />
            </div>
            <div className="font-display text-4xl font-bold tabular-nums mb-1">
              {points.toLocaleString('en-IN')} pts
            </div>
            <div className="text-xs text-[#C7DFCE]">
              Tier: <strong>{rewards?.tier || 'Seedling'}</strong>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-between text-xs text-[#C7DFCE] mb-1.5 tabular-nums">
              <span>Progress to next tier</span>
              <span>
                {points} / {nextMilestone}
              </span>
            </div>
            <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden">
              <div className="h-full bg-[#86EFAC] rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        {/* Sample Points Rules */}
        <div className="md:col-span-7 bg-white border border-[#E3DDD0] rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-[#11261B] mb-4">
            {isKn ? 'ಮಾದರಿ ಬಹುಮಾನ ಅಂಕ ನಿಯಮಗಳು' : 'Sample Reward Points Rules'}
          </h2>
          <div className="space-y-3">
            {REWARD_RULES.map((rule) => (
              <div
                key={rule.actionType}
                className="flex items-center justify-between gap-4 p-3 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0]"
              >
                <div>
                  <div className="text-sm font-semibold text-[#11261B]">
                    {isKn ? rule.titleKn : rule.titleEn}
                  </div>
                  <div className="text-xs text-[#4A5E52]">
                    {isKn ? rule.descKn : rule.descEn}
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-[#2E7D32] tabular-nums shrink-0">
                  +{rule.points} pts
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reward History */}
      <section className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E3DDD0]">
          <h2 className="font-display text-base font-bold text-[#11261B]">
            {isKn ? 'ಬಹುಮಾನ ಅಂಕಗಳ ಇತಿಹಾಸ' : 'Reward Activity History'}
          </h2>
        </div>
        {rewardHistory.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C7064]">
            No reward transactions yet. Publish a listing or complete a trade to earn points.
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE4]">
            {rewardHistory.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#11261B]">{item.description}</div>
                  <div className="text-xs text-[#5C7064] capitalize">
                    {item.actionType.replace('_', ' ')} · Ref: {item.referenceId.slice(0, 14)}
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-[#2E7D32] tabular-nums shrink-0">
                  +{item.points} pts
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const BuyerDemoWalletView: React.FC<{
  language: Language;
  wallet: Wallet | null;
  walletHistory: WalletTransaction[];
}> = ({ language, wallet, walletHistory }) => {
  const isKn = language === 'kn';
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleDemoCredit = async (amount: number) => {
    if (!wallet) return;
    setBusy(true);
    setMsg(null);
    try {
      await creditDemoWallet(wallet, amount, `Demo prepaid credit (+₹${amount.toLocaleString('en-IN')})`);
      setMsg({
        type: 'ok',
        text: `Added ₹${amount.toLocaleString('en-IN')} demo balance (no real money processed).`,
      });
    } catch (err: unknown) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to credit demo wallet.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
          {isKn ? 'ಖರೀದಿದಾರರ ಡೆಮೊ ಪ್ರಿಪೇಯ್ಡ್ ವ್ಯಾಲೆಟ್' : 'Buyer Demonstration Wallet'}
        </h1>
        <p className="text-sm text-[#4A5E52] mt-1">
          {isKn
            ? 'ಕೇವಲ ಪರೀಕ್ಷಾ ಉದ್ದೇಶಕ್ಕಾಗಿ ಪ್ರಿಪೇಯ್ಡ್ ಡೆಮೊ ವ್ಯಾಲೆಟ್. ಯಾವುದೇ ನೈಜ ಹಣದ ವಹಿವಾಟು ನಡೆಯುವುದಿಲ್ಲ.'
            : 'Demonstration wallet for testing bid budgets and buyer account activity.'}
        </p>
      </div>

      {/* Explicit Demo Notice */}
      <div className="p-4 rounded-xl bg-[#FEF9EC] border border-[#F3DDA2] flex items-start gap-3 text-xs text-[#6B4E16]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
        <span>
          <strong>Demonstration Mode Only:</strong> This wallet does not process real money, real
          bank deposits, or real payment gateways. All balances and credits are simulated for
          prototype testing.
        </span>
      </div>

      {msg && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
            msg.type === 'ok'
              ? 'bg-[#F0F7F2] border-[#CFE4D5] text-[#143D29]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {msg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="bg-[#143D29] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#C7DFCE] mb-2">
            <WalletIcon className="w-4 h-4 text-[#86EFAC]" />
            <span>{isKn ? 'ಡೆಮೊ ವ್ಯಾಲೆಟ್ ಬಾಕಿ' : 'Available Demo Balance'}</span>
          </div>
          <div className="font-display text-4xl font-bold tabular-nums">
            ₹{(wallet?.balance ?? 0).toLocaleString('en-IN')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy || !wallet}
            onClick={() => handleDemoCredit(2000)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-[#143D29] text-xs font-semibold rounded-lg hover:bg-[#FAF8F3] disabled:opacity-60 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Add ₹2,000 Demo Credit
          </button>
          <button
            type="button"
            disabled={busy || !wallet}
            onClick={() => handleDemoCredit(5000)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1B4D3E] border border-white/25 text-white text-xs font-semibold rounded-lg hover:bg-[#246350] disabled:opacity-60 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Add ₹5,000 Demo Credit
          </button>
        </div>
      </div>

      {/* Wallet Ledger */}
      <section className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E3DDD0]">
          <h2 className="font-display text-base font-bold text-[#11261B]">
            {isKn ? 'ಡೆಮೊ ವ್ಯಾಲೆಟ್ ವಹಿವಾಟು ಇತಿಹಾಸ' : 'Demo Wallet Transaction History'}
          </h2>
        </div>
        {walletHistory.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C7064]">No demo wallet activity yet.</div>
        ) : (
          <div className="divide-y divide-[#EFECE4]">
            {walletHistory.map((tx) => (
              <div key={tx.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#11261B]">{tx.description}</div>
                  <div className="text-xs text-[#5C7064] capitalize">
                    {tx.type.replace('_', ' ')} · Demo Entry
                  </div>
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-[#2E7D32] shrink-0">
                  {tx.type === 'purchase_debit' ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

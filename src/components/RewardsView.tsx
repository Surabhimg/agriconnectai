import React, { useState } from 'react';
import { Award, Gift, CheckCircle2 } from 'lucide-react';
import type { RewardTxRow, RewardsRow } from '../types/platform.ts';
import { apiFetch } from '../lib/apiClient.ts';

interface RewardsViewProps {
  rewards: RewardsRow | null;
  history: RewardTxRow[];
  onRefresh: () => void;
}

const REDEEM_CATALOG = [
  {
    id: 'seeds_ragi',
    title: 'Certified Indaf-8 Ragi Seed Pack (10 kg)',
    cost: 120,
    note: 'Subsidized agricultural seed pack loyalty voucher',
  },
  {
    id: 'bio_neem',
    title: 'Cold-Pressed Neem Bio-Input Voucher (5 L)',
    cost: 150,
    note: 'Organic pest-management credit',
  },
  {
    id: 'moisture_discount',
    title: 'Digital Grain Moisture Meter ₹500 Off Voucher',
    cost: 200,
    note: 'Redeemable on AgriConnect Equipment Store',
  },
  {
    id: 'crate_pack',
    title: 'Ventilated Harvest Crates (Set of 10)',
    cost: 280,
    note: 'Reduces tomato/vegetable post-harvest bruising',
  },
];

export const RewardsView: React.FC<RewardsViewProps> = ({
  rewards,
  history,
  onRefresh,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleRedeem = async (itemTitle: string, pointsCost: number, id: string) => {
    setBusy(id);
    setError('');
    setFeedback('');
    try {
      await apiFetch('/api/rewards/redeem', {
        method: 'POST',
        body: JSON.stringify({ itemTitle, pointsCost }),
      });
      setFeedback(`Redeemed "${itemTitle}" for ${pointsCost} loyalty credits!`);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Redemption failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Farmer Loyalty Rewards & Agricultural Credits
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          Earn +100 on registration, +50 per listing, +100 per completed sale, and +30 per confirmed early order. Loyalty credits only — not cash or loans.
        </p>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#e8f5ec] dark:bg-[#14392a]/60 border border-[#2e8b57]/30 px-4 py-3 text-sm text-[#16452d] dark:text-[#6cc08a] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-4 py-3 text-sm text-[#b23a2b] dark:text-[#f28b7d]">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        <div className="rounded-3xl bg-gradient-to-br from-[#16452d] to-[#14392a] text-[#fffef9] p-6 shadow-lg space-y-2">
          <div className="text-xs uppercase tracking-wider text-[#e8b24a] font-semibold">
            {rewards?.tier || 'Seedling'} Tier · Loyalty Credits
          </div>
          <div className="font-display text-4xl font-bold tabular-nums">
            {rewards?.points ?? 0} pts
          </div>
          <div className="text-xs text-[#dce5d1] pt-2 border-t border-white/10 flex items-center justify-between">
            <span>Redeemable for agri-inputs only</span>
            <Award className="w-4 h-4 text-[#e8b24a]" />
          </div>
        </div>

        <div className="md:col-span-2 grid sm:grid-cols-2 gap-3.5">
          {REDEEM_CATALOG.map((item) => {
            const enough = (rewards?.points ?? 0) >= item.cost;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#d99a1e] font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Gift className="w-3.5 h-3.5" />
                      {item.cost} pts
                    </span>
                  </div>
                  <div className="font-display font-bold text-sm mt-1">{item.title}</div>
                  <p className="text-[11px] text-[#667060] dark:text-[#a8b5a0] mt-0.5">
                    {item.note}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!enough || busy === item.id}
                  onClick={() => handleRedeem(item.title, item.cost, item.id)}
                  className="w-full py-2 rounded-full bg-[#16452d] text-[#fffef9] text-xs font-semibold disabled:opacity-40"
                >
                  {enough ? 'Redeem Voucher' : `Need ${item.cost - (rewards?.points ?? 0)} more pts`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Points Ledger */}
      <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 space-y-3">
        <h2 className="font-display text-lg font-bold">Reward Points Ledger</h2>
        <div className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
          {history.map((row) => (
            <div
              key={row.id}
              className="py-3 flex items-center justify-between text-xs tabular-nums"
            >
              <div>
                <div className="font-semibold">{row.description}</div>
                <div className="text-[11px] text-[#667060] capitalize">
                  {row.action_type.replace(/_/g, ' ')} · {row.created_at}
                </div>
              </div>
              <div
                className={`font-bold text-sm ${
                  row.points_delta >= 0
                    ? 'text-[#2e8b57] dark:text-[#6cc08a]'
                    : 'text-[#b23a2b]'
                }`}
              >
                {row.points_delta >= 0 ? `+${row.points_delta}` : row.points_delta} pts
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

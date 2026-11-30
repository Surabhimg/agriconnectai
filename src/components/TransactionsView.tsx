import React, { useState } from 'react';
import { Receipt, Wallet, CheckCircle2, X } from 'lucide-react';
import type { PlatformUser, TransactionRow } from '../types/platform.ts';
import { apiFetch } from '../lib/apiClient.ts';

interface TransactionsViewProps {
  user: PlatformUser;
  transactions: TransactionRow[];
  onRefresh: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  user,
  transactions,
  onRefresh,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [selectedTx, setSelectedTx] = useState<TransactionRow | null>(null);

  const handlePayFromWallet = async (txId: string) => {
    setBusyId(txId);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ receiptCode: string }>('/api/wallet/pay', {
        method: 'POST',
        body: JSON.stringify({ transactionId: txId }),
      });
      setFeedback(`Payment settled via Sandbox Wallet! Receipt: ${res.receiptCode}`);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to settle payment.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Direct Trade Transactions & Receipts
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          Immutable record created automatically when a farmer accepts a bid. Includes sandbox escrow settlement.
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

      {transactions.length === 0 ? (
        <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-10 text-center text-sm text-[#667060]">
          No confirmed transactions yet. Accept a buyer bid on a crop listing to generate a direct deal.
        </div>
      ) : (
        <div className="space-y-3.5">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1">
                <div className="text-xs text-[#667060] dark:text-[#a8b5a0]">
                  Farmer: {tx.farmer_name} · Buyer: {tx.buyer_name} · {tx.created_at}
                </div>
                <h2 className="font-display text-xl font-bold">{tx.crop_name}</h2>
                <div className="text-xs tabular-nums flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Qty: <strong>{tx.quantity} {tx.unit}</strong>
                  </span>
                  <span>
                    Agreed Rate: <strong>₹{tx.agreed_price}/{tx.unit}</strong>
                  </span>
                  <span>
                    Total Value: <strong>₹{tx.total_value.toLocaleString('en-IN')}</strong>
                  </span>
                  <span className="capitalize font-semibold text-[#16452d] dark:text-[#6cc08a]">
                    Payment: {tx.payment_status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {tx.buyer_id === user.id && tx.payment_status === 'pending' && (
                  <button
                    type="button"
                    disabled={busyId === tx.id}
                    onClick={() => handlePayFromWallet(tx.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-xs font-semibold disabled:opacity-50"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    Pay from Sandbox Wallet
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#e3dac0] dark:border-[#2b3a2c] text-xs font-semibold"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Digital Receipt
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#e3dac0] dark:border-[#2b3a2c] pb-3">
              <div>
                <div className="font-display text-lg font-bold">Direct Farm Trade Receipt</div>
                <div className="font-mono text-[#d99a1e]">{selectedTx.id}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-2 rounded-full bg-[#f3efe0] dark:bg-[#111b13]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#667060]">Crop</span>
                <strong>{selectedTx.crop_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Farmer</span>
                <strong>{selectedTx.farmer_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Buyer</span>
                <strong>{selectedTx.buyer_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Quantity & Rate</span>
                <strong>
                  {selectedTx.quantity} {selectedTx.unit} @ ₹{selectedTx.agreed_price}/{selectedTx.unit}
                </strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c] text-sm">
                <span className="font-semibold">Total Agreed Value</span>
                <strong className="text-[#16452d] dark:text-[#6cc08a]">
                  ₹{selectedTx.total_value.toLocaleString('en-IN')}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Settlement Mode</span>
                <strong className="capitalize">
                  {selectedTx.payment_status.replace('_', ' ')} (Sandbox)
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

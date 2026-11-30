import React, { useState } from 'react';
import {
  Wallet,
  PlusCircle,
  AlertTriangle,
  Receipt,
  CheckCircle2,
  X,
} from 'lucide-react';
import type {
  PlatformUser,
  TransactionRow,
  WalletRow,
  WalletTxRow,
} from '../types/platform.ts';
import { apiFetch } from '../lib/apiClient.ts';

interface SandboxWalletViewProps {
  user: PlatformUser;
  wallet: WalletRow | null;
  walletHistory: WalletTxRow[];
  transactions: TransactionRow[];
  onRefresh: () => void;
}

export const SandboxWalletView: React.FC<SandboxWalletViewProps> = ({
  user,
  wallet,
  walletHistory,
  transactions,
  onRefresh,
}) => {
  const [showGateway, setShowGateway] = useState(false);
  const [amount, setAmount] = useState('5000');
  const [method, setMethod] = useState('Sandbox UPI');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [receiptTx, setReceiptTx] = useState<WalletTxRow | null>(null);

  const pendingSettlements = transactions.filter(
    (t) => t.buyer_id === user.id && t.payment_status === 'pending',
  );

  const isLow = wallet && wallet.balance < wallet.low_balance_threshold;

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ receiptCode: string }>('/api/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(amount), method }),
      });
      setShowGateway(false);
      setFeedback(
        `Added ₹${Number(amount).toLocaleString('en-IN')} via ${method} (Simulated Sandbox Gateway · Receipt ${res.receiptCode}).`,
      );
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Top-up failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePayTransaction = async (transactionId: string) => {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ receiptCode: string }>('/api/wallet/pay', {
        method: 'POST',
        body: JSON.stringify({ transactionId }),
      });
      setFeedback(`Sandbox payment settled! Receipt ${res.receiptCode} generated.`);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Sandbox Prepaid Wallet
          </h1>
          <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
            Simulated Demo Currency Only (No Real Money) · Used for 20% perishable advances, refunds, and bid settlements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowGateway(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-[#fffef9] text-sm font-semibold shadow-md"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Money (Sandbox Gateway)</span>
        </button>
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

      {isLow && (
        <div className="rounded-2xl bg-[#d99a1e]/15 border border-[#d99a1e]/40 p-4 flex items-center gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 text-[#d99a1e] shrink-0" />
          <span>
            Low Balance Alert: Your sandbox wallet is below ₹
            {wallet.low_balance_threshold.toLocaleString('en-IN')}. Top up via the Sandbox Gateway to pre-book perishable crops.
          </span>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        <div className="rounded-3xl bg-gradient-to-br from-[#16452d] to-[#14392a] text-[#fffef9] p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#e8b24a] font-semibold">
              Simulated Demo Balance
            </div>
            <div className="font-display text-4xl font-bold mt-2 tabular-nums">
              ₹{(wallet?.balance ?? 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="pt-5 border-t border-white/10 text-xs text-[#dce5d1] flex items-center justify-between">
            <span>Sandbox Mode Only</span>
            <Wallet className="w-4 h-4 text-[#e8b24a]" />
          </div>
        </div>

        <div className="md:col-span-2 rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 space-y-3">
          <h2 className="font-display text-lg font-bold">Pending Crop Deal Settlements</h2>
          {pendingSettlements.length === 0 ? (
            <p className="text-xs text-[#667060] dark:text-[#a8b5a0]">
              No pending buyer invoices right now.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingSettlements.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-2xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums"
                >
                  <div>
                    <div className="font-semibold text-sm">{tx.crop_name}</div>
                    <div className="text-[#667060] dark:text-[#a8b5a0]">
                      Farmer: {tx.farmer_name} · {tx.quantity} {tx.unit} @ ₹{tx.agreed_price}/{tx.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <strong className="text-sm">₹{tx.total_value.toLocaleString('en-IN')}</strong>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePayTransaction(tx.id)}
                      className="px-4 py-2 rounded-full bg-[#16452d] text-[#fffef9] font-semibold hover:brightness-110 disabled:opacity-50"
                    >
                      Pay from Wallet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Wallet Ledger */}
      <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Wallet Transaction & Receipt History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left tabular-nums">
            <thead>
              <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060]">
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Description</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Receipt Code</th>
                <th className="py-2 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
              {walletHistory.map((row) => {
                const isCredit =
                  row.tx_type === 'sandbox_topup' || row.tx_type === 'advance_refund';
                return (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-4 capitalize font-semibold">
                      {row.tx_type.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 pr-4">{row.description}</td>
                    <td
                      className={`py-2.5 pr-4 font-bold ${
                        isCredit
                          ? 'text-[#2e8b57] dark:text-[#6cc08a]'
                          : 'text-[#b23a2b] dark:text-[#f28b7d]'
                      }`}
                    >
                      {isCredit ? '+' : '-'}₹{row.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{row.receipt_code}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setReceiptTx(row)}
                        className="inline-flex items-center gap-1 text-[#16452d] dark:text-[#6cc08a] font-semibold hover:underline"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sandbox Gateway Modal */}
      {showGateway && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleTopUp}
            className="w-full max-w-md rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d99a1e]">
                  Simulated Gateway · No Real Money
                </div>
                <h3 className="font-display text-xl font-bold">Add Sandbox Funds</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGateway(false)}
                className="p-2 rounded-full bg-[#f3efe0] dark:bg-[#111b13]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {['1000', '5000', '10000', '25000'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border tabular-nums ${
                    amount === preset
                      ? 'bg-[#16452d] text-white border-[#16452d]'
                      : 'border-[#e3dac0] dark:border-[#2b3a2c]'
                  }`}
                >
                  +₹{Number(preset).toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Amount (₹100 – ₹50,000)</label>
              <input
                type="number"
                min={100}
                max={50000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Simulated Payment Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/60 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm"
              >
                <option>Sandbox UPI</option>
                <option>Sandbox NetBanking</option>
                <option>Demo RuPay Card</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] text-white text-sm font-semibold"
            >
              {busy ? 'Processing Sandbox Top-Up...' : 'Confirm Simulated Top-Up'}
            </button>
          </form>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#e3dac0] dark:border-[#2b3a2c] pb-3">
              <div>
                <div className="font-display text-lg font-bold">Sandbox Digital Receipt</div>
                <div className="font-mono text-[#d99a1e]">{receiptTx.receipt_code}</div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="p-2 rounded-full bg-[#f3efe0] dark:bg-[#111b13]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#667060]">Account Holder</span>
                <strong>{user.fullName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Transaction Type</span>
                <strong className="capitalize">{receiptTx.tx_type.replace('_', ' ')}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Amount</span>
                <strong>₹{receiptTx.amount.toLocaleString('en-IN')}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667060]">Details</span>
                <span className="text-right max-w-[60%]">{receiptTx.description}</span>
              </div>
              <div className="pt-2 border-t border-[#e3dac0] dark:border-[#2b3a2c] text-[11px] text-[#667060]">
                Simulated Sandbox Wallet Receipt — For demonstration only (No real money transferred).
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

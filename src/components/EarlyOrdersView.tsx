import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  RotateCcw,
  Building2,
  Truck,
  Snowflake,
} from 'lucide-react';
import type {
  AggregatedEarlyOrder,
  EarlyOrderRow,
  PlatformUser,
} from '../types/platform.ts';
import { apiFetch } from '../lib/apiClient.ts';

interface EarlyOrdersViewProps {
  user: PlatformUser;
  earlyOrders: EarlyOrderRow[];
  aggregatedDemand: AggregatedEarlyOrder[];
  coldChainLoads: EarlyOrderRow[];
  onRefresh: () => void;
}

export const EarlyOrdersView: React.FC<EarlyOrdersViewProps> = ({
  user,
  earlyOrders,
  aggregatedDemand,
  coldChainLoads,
  onRefresh,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = async (id: string) => {
    setBusyId(id);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ pointsAwarded: number }>(`/api/early-orders/${id}/confirm`, {
        method: 'POST',
      });
      setFeedback(`Early order confirmed! Awarded +${res.pointsAwarded} farmer reward points & queued for cold-chain dispatch.`);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Confirm failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelRefund = async (id: string, reason: 'rejected' | 'harvest_failed') => {
    setBusyId(id);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ refundedAmount: number }>(`/api/early-orders/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setFeedback(
        `Order closed (${reason.replace('_', ' ')}). ₹${res.refundedAmount.toLocaleString('en-IN')} 20% advance automatically refunded to buyer sandbox wallet.`,
      );
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Refund action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Perishable Early Orders & Cold-Chain Queue
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          20% sandbox advance pre-bookings before harvest · Farmer confirmation (+30 pts) · Auto-refund on rejection or harvest failure.
        </p>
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

      {/* Early Orders List */}
      <div className="space-y-4">
        {earlyOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-8 text-center text-sm text-[#667060]">
            No perishable early orders found yet. Buyers can pre-book any perishable listing from the Live Marketplace.
          </div>
        ) : (
          earlyOrders.map((eo) => {
            const isFarmerOwner = eo.farmer_id === user.id || user.role === 'admin';
            const isBuyerOwner = eo.buyer_id === user.id || user.role === 'admin';
            const daysLeft = Math.max(
              0,
              Math.ceil((new Date(eo.harvest_date).getTime() - Date.now()) / 86400000),
            );

            return (
              <div
                key={eo.id}
                className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#667060] dark:text-[#a8b5a0] flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[#d99a1e] font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      {daysLeft} days to harvest ({eo.harvest_date})
                    </span>
                    <span>·</span>
                    <span>Buyer: {eo.buyer_name}</span>
                    <span>·</span>
                    <span>Farmer: {eo.farmer_name}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold">{eo.crop_name}</h2>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs tabular-nums pt-1">
                    <span>
                      Qty: <strong>{eo.quantity} {eo.unit}</strong>
                    </span>
                    <span>
                      Locked Price: <strong>₹{eo.locked_price}/{eo.unit}</strong>
                    </span>
                    <span>
                      Total Value: <strong>₹{eo.total_value.toLocaleString('en-IN')}</strong>
                    </span>
                    <span className="text-[#16452d] dark:text-[#6cc08a]">
                      20% Sandbox Advance: <strong>₹{eo.advance_amount.toLocaleString('en-IN')}</strong>
                    </span>
                    <span className="capitalize font-semibold text-[#d99a1e]">
                      Status: {eo.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {eo.status === 'pending_farmer' && isFarmerOwner && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === eo.id}
                        onClick={() => handleConfirm(eo.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16452d] text-[#fffef9] text-xs font-semibold hover:brightness-110 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm (+30 pts)
                      </button>
                      <button
                        type="button"
                        disabled={busyId === eo.id}
                        onClick={() => handleCancelRefund(eo.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#b23a2b]/50 text-[#b23a2b] text-xs font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reject & Refund 20%
                      </button>
                    </>
                  )}

                  {['pending_farmer', 'confirmed'].includes(eo.status) && isFarmerOwner && (
                    <button
                      type="button"
                      disabled={busyId === eo.id}
                      onClick={() => handleCancelRefund(eo.id, 'harvest_failed')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#b23a2b]/10 text-[#b23a2b] text-xs font-semibold"
                    >
                      Harvest Failed (Refund 20%)
                    </button>
                  )}

                  {eo.status === 'pending_farmer' && isBuyerOwner && !isFarmerOwner && (
                    <button
                      type="button"
                      disabled={busyId === eo.id}
                      onClick={() => handleCancelRefund(eo.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#b23a2b]/40 text-[#b23a2b] text-xs font-semibold"
                    >
                      Cancel & Refund 20%
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Trading Centre Aggregation & Logistics Cold-Chain Feed */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 space-y-3">
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <Building2 className="w-5 h-5 text-[#d99a1e]" />
            <span>Trading Centre Aggregated Demand</span>
          </div>
          {aggregatedDemand.length === 0 ? (
            <p className="text-xs text-[#667060]">No active aggregated demand.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left tabular-nums">
                <thead>
                  <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060]">
                    <th className="py-2">Crop</th>
                    <th className="py-2">Orders</th>
                    <th className="py-2">Total Booked</th>
                    <th className="py-2">Next Harvest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
                  {aggregatedDemand.map((row) => (
                    <tr key={row.crop_name}>
                      <td className="py-2 font-semibold">{row.crop_name}</td>
                      <td className="py-2">{row.order_count}</td>
                      <td className="py-2">
                        {row.total_booked_qty} {row.unit}
                      </td>
                      <td className="py-2">{row.earliest_harvest}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 space-y-3">
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <Truck className="w-5 h-5 text-[#2e8b57]" />
            <span>Logistics Confirmed Cold-Chain Loads</span>
          </div>
          {coldChainLoads.length === 0 ? (
            <p className="text-xs text-[#667060]">No confirmed perishable loads waiting.</p>
          ) : (
            <div className="space-y-2.5">
              {coldChainLoads.map((load) => (
                <div
                  key={load.id}
                  className="rounded-xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-3 text-xs flex items-center justify-between tabular-nums"
                >
                  <div>
                    <div className="font-semibold flex items-center gap-1.5">
                      <Snowflake className="w-3.5 h-3.5 text-[#d99a1e]" />
                      {load.crop_name} ({load.quantity} {load.unit})
                    </div>
                    <div className="text-[#667060] dark:text-[#a8b5a0] mt-0.5">
                      {load.farmer_name} → {load.buyer_name}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-[#16452d] dark:text-[#6cc08a]">
                      Cold-Chain Ready
                    </div>
                    <div className="text-[11px] text-[#667060]">Harvest {load.harvest_date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

import React from 'react';
import { Building2, TrendingUp, PackageCheck } from 'lucide-react';
import type { AggregatedEarlyOrder, CropListingRow } from '../types/platform.ts';

interface PriceBoardRow {
  id: string;
  crop_name: string;
  market_hub: string;
  price_per_kg: number;
  transport_cost_per_kg: number;
  week_label: string;
  is_simulated: number;
}

interface TradingCentreViewProps {
  aggregatedDemand: AggregatedEarlyOrder[];
  priceBoard: PriceBoardRow[];
  listings: CropListingRow[];
}

export const TradingCentreView: React.FC<TradingCentreViewProps> = ({
  aggregatedDemand,
  priceBoard,
  listings,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Trading Centre Hub & Aggregated Demand
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          Inspect aggregated perishable early-order demand across farmers, bulk market lots, and regulated price boards.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <PackageCheck className="w-5 h-5 text-[#d99a1e]" />
            <span>Aggregated Perishable Early-Order Demand</span>
          </div>
          {aggregatedDemand.length === 0 ? (
            <p className="text-xs text-[#667060]">No active early orders booked yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left tabular-nums">
                <thead>
                  <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060]">
                    <th className="py-2 pr-3">Crop</th>
                    <th className="py-2 pr-3">Orders</th>
                    <th className="py-2 pr-3">Total Booked</th>
                    <th className="py-2 pr-3">Total Value</th>
                    <th className="py-2">Next Harvest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
                  {aggregatedDemand.map((row) => (
                    <tr key={row.crop_name}>
                      <td className="py-2.5 pr-3 font-semibold">{row.crop_name}</td>
                      <td className="py-2.5 pr-3">{row.order_count}</td>
                      <td className="py-2.5 pr-3 font-bold text-[#16452d] dark:text-[#6cc08a]">
                        {row.total_booked_qty} {row.unit}
                      </td>
                      <td className="py-2.5 pr-3">₹{row.total_value.toLocaleString('en-IN')}</td>
                      <td className="py-2.5">{row.earliest_harvest}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <TrendingUp className="w-5 h-5 text-[#2e8b57]" />
              <span>Hub Price Board</span>
            </div>
            <span className="text-[11px] font-semibold text-[#d99a1e]">Simulated Market Benchmarks</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left tabular-nums">
              <thead>
                <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060]">
                  <th className="py-2 pr-3">Crop</th>
                  <th className="py-2 pr-3">Market Hub</th>
                  <th className="py-2 pr-3">Rate / kg</th>
                  <th className="py-2">Est. Freight / kg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
                {priceBoard.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-semibold">{p.crop_name}</td>
                    <td className="py-2.5 pr-3">{p.market_hub}</td>
                    <td className="py-2.5 pr-3 font-bold text-[#16452d] dark:text-[#6cc08a]">
                      ₹{p.price_per_kg}
                    </td>
                    <td className="py-2.5">₹{p.transport_cost_per_kg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 font-display text-lg font-bold">
          <Building2 className="w-5 h-5 text-[#16452d] dark:text-[#6cc08a]" />
          <span>Active Supply Lots Across District</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
          {listings.map((l) => (
            <div
              key={l.id}
              className="rounded-2xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-3.5 space-y-1"
            >
              <div className="font-semibold truncate">{l.crop_name}</div>
              <div className="text-[#667060] dark:text-[#a8b5a0] truncate">{l.location}</div>
              <div className="pt-1 font-bold text-[#16452d] dark:text-[#6cc08a]">
                {l.quantity} {l.unit} · ₹{l.highest_bid || l.min_price}/{l.unit}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

import React from 'react';
import { Truck, Snowflake, MapPin } from 'lucide-react';
import type { EarlyOrderRow } from '../types/platform.ts';

interface ShipmentPreviewRow {
  id: string;
  crop_name: string;
  pickup_location: string;
  dropoff_location: string;
  weight_kg: number;
  vehicle_type: string;
  estimated_distance_km: number;
  estimated_cost: number;
  status: string;
  is_cold_chain: number;
}

interface LogisticsPreviewViewProps {
  coldChainLoads: EarlyOrderRow[];
  openShipments: ShipmentPreviewRow[];
}

export const LogisticsPreviewView: React.FC<LogisticsPreviewViewProps> = ({
  coldChainLoads,
  openShipments,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Logistics Dispatch & Confirmed Cold-Chain Loads
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          Confirmed perishable early orders & bid-accepted shipments ready for cold-chain pickup. (Full Freight Intelligence & Leaflet GPS tracking included in next phase.)
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <Snowflake className="w-5 h-5 text-[#d99a1e]" />
            <span>Confirmed Cold-Chain Early-Order Loads ({coldChainLoads.length})</span>
          </div>
          {coldChainLoads.length === 0 ? (
            <p className="text-xs text-[#667060]">No confirmed perishable early-order loads yet.</p>
          ) : (
            <div className="space-y-3">
              {coldChainLoads.map((eo) => (
                <div
                  key={eo.id}
                  className="rounded-2xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-4 text-xs tabular-nums space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-sm">
                    <span>{eo.crop_name}</span>
                    <span className="text-[#16452d] dark:text-[#6cc08a]">
                      {eo.quantity} {eo.unit}
                    </span>
                  </div>
                  <div className="text-[#667060] dark:text-[#a8b5a0]">
                    Farmer: {eo.farmer_name} → Buyer: {eo.buyer_name}
                  </div>
                  <div className="text-[#d99a1e] font-semibold">
                    Harvest Pickup Date: {eo.harvest_date} · Refrigerated Van Recommended
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <Truck className="w-5 h-5 text-[#2e8b57]" />
            <span>Bid-Accepted Shipment Queue ({openShipments.length})</span>
          </div>
          {openShipments.length === 0 ? (
            <p className="text-xs text-[#667060]">
              Shipments appear automatically as soon as a farmer accepts a buyer bid.
            </p>
          ) : (
            <div className="space-y-3">
              {openShipments.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl bg-[#f3efe0]/60 dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-4 text-xs tabular-nums space-y-1.5"
                >
                  <div className="flex items-center justify-between font-semibold text-sm">
                    <span>{s.crop_name}</span>
                    <span className="capitalize text-[#d99a1e]">{s.status}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#667060] dark:text-[#a8b5a0]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>
                      {s.pickup_location} → {s.dropoff_location}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span>
                      {s.weight_kg} kg · {s.vehicle_type}
                    </span>
                    <strong className="text-[#16452d] dark:text-[#6cc08a]">
                      Est. ₹{s.estimated_cost.toLocaleString('en-IN')} ({s.estimated_distance_km} km)
                    </strong>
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

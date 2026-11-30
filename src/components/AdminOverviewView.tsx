import React from 'react';
import { ShieldCheck, Users, Sprout, Receipt } from 'lucide-react';
import type {
  CropListingRow,
  DemoAccountRow,
  EarlyOrderRow,
  TransactionRow,
} from '../types/platform.ts';

interface AdminOverviewViewProps {
  demoAccounts: DemoAccountRow[];
  listings: CropListingRow[];
  earlyOrders: EarlyOrderRow[];
  transactions: TransactionRow[];
}

export const AdminOverviewView: React.FC<AdminOverviewViewProps> = ({
  demoAccounts,
  listings,
  earlyOrders,
  transactions,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          Platform Admin Overview
        </h1>
        <p className="text-sm text-[#667060] dark:text-[#a8b5a0]">
          Monitor registered role accounts, active auctions, perishable early orders, and verified settlements.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
          <Users className="w-5 h-5 text-[#d99a1e] mb-2" />
          <div className="text-xs text-[#667060]">Registered Accounts</div>
          <div className="font-display text-2xl font-bold">{demoAccounts.length}</div>
        </div>
        <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
          <Sprout className="w-5 h-5 text-[#2e8b57] mb-2" />
          <div className="text-xs text-[#667060]">Crop Listings</div>
          <div className="font-display text-2xl font-bold">{listings.length}</div>
        </div>
        <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
          <ShieldCheck className="w-5 h-5 text-[#d99a1e] mb-2" />
          <div className="text-xs text-[#667060]">Perishable Early Orders</div>
          <div className="font-display text-2xl font-bold">{earlyOrders.length}</div>
        </div>
        <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5">
          <Receipt className="w-5 h-5 text-[#2e8b57] mb-2" />
          <div className="text-xs text-[#667060]">Confirmed Deals</div>
          <div className="font-display text-2xl font-bold">{transactions.length}</div>
        </div>
      </div>

      <section className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-lg font-bold">Role Directory</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left tabular-nums">
            <thead>
              <tr className="border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[#667060]">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Mobile</th>
                <th className="py-2 pr-3">Language</th>
                <th className="py-2">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3dac0]/60 dark:divide-[#2b3a2c]">
              {demoAccounts.map((acc) => (
                <tr key={acc.id}>
                  <td className="py-2.5 pr-3 font-semibold">{acc.full_name}</td>
                  <td className="py-2.5 pr-3 capitalize">{acc.role.replace('_', ' ')}</td>
                  <td className="py-2.5 pr-3 font-mono">{acc.mobile}</td>
                  <td className="py-2.5 pr-3 uppercase">{acc.preferred_language}</td>
                  <td className="py-2.5">{acc.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

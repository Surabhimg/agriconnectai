import React, { useState } from 'react';
import { ShieldCheck, Database, Users, Sprout, Gavel, CheckCircle2 } from 'lucide-react';
import type {
  Bid,
  CropListing,
  Language,
  TradeTransaction,
  UserProfile,
} from '../types/agri';
import { ADMIN_EMAIL } from '../lib/firebase';
import {
  adminToggleUserStatus,
  adminUpdateListingStatus,
  seedSampleMarketplaceData,
} from '../lib/agriService';

interface AdminDashboardViewProps {
  profile: UserProfile;
  language: Language;
  users: UserProfile[];
  listings: CropListing[];
  bids: Bid[];
  transactions: TradeTransaction[];
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  profile,
  language,
  users,
  listings,
  bids,
  transactions,
}) => {
  const isKn = language === 'kn';
  const isAuthorizedAdmin = profile.role === 'admin' || profile.email === ADMIN_EMAIL;

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!isAuthorizedAdmin) {
    return (
      <div className="bg-white border border-[#FECACA] rounded-xl p-8 max-w-xl">
        <div className="flex items-center gap-3 text-[#991B1B] mb-2">
          <ShieldCheck className="w-6 h-6" />
          <h2 className="font-display text-xl font-bold">Administrator Access Restricted</h2>
        </div>
        <p className="text-sm text-[#4A5E52]">
          Only verified administrator accounts ({ADMIN_EMAIL}) can view platform-wide user rosters
          and moderation controls.
        </p>
      </div>
    );
  }

  const farmersCount = users.filter((u) => u.role === 'farmer').length;
  const buyersCount = users.filter((u) => u.role === 'buyer').length;
  const activeBidsCount = bids.filter((b) => b.status === 'pending').length;

  const handleSeedData = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await seedSampleMarketplaceData();
      setNotice('Sample crop listings and agricultural equipment have been seeded into Firestore.');
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Failed to seed sample data.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
            {isKn ? 'ನಿರ್ವಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Administrator Dashboard'}
          </h1>
          <p className="text-sm text-[#4A5E52] mt-1">
            Platform metrics, sample data seeding, and user &amp; listing oversight.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleSeedData}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 cursor-pointer shrink-0"
        >
          <Database className="w-4 h-4" />
          {busy ? 'Seeding...' : 'Seed / Refresh Sample Data'}
        </button>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-[#F0F7F2] border border-[#CFE4D5] text-sm text-[#143D29]">
          {notice}
        </div>
      )}

      {/* Admin Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5C7064] mb-1.5">
            <span>Farmers</span>
            <Users className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums">{farmersCount}</div>
        </div>
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5C7064] mb-1.5">
            <span>Buyers</span>
            <Users className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums">{buyersCount}</div>
        </div>
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5C7064] mb-1.5">
            <span>Crop Listings</span>
            <Sprout className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums">{listings.length}</div>
        </div>
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5C7064] mb-1.5">
            <span>Active Bids</span>
            <Gavel className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums">{activeBidsCount}</div>
        </div>
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#5C7064] mb-1.5">
            <span>Transactions</span>
            <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums">{transactions.length}</div>
        </div>
      </div>

      {/* User Management */}
      <section className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E3DDD0]">
          <h2 className="font-display text-base font-bold text-[#11261B]">
            Registered Users ({users.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#FAF8F3] border-b border-[#E3DDD0] text-xs font-semibold text-[#4A5E52]">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-4 font-semibold text-[#11261B]">{u.fullName}</td>
                  <td className="py-3 px-4 capitalize text-xs font-medium text-[#1B4D3E]">
                    {u.role}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4A5E52]">{u.email}</td>
                  <td className="py-3 px-4 capitalize text-xs">{u.status}</td>
                  <td className="py-3 px-4 text-right">
                    {u.uid !== profile.uid && (
                      <button
                        type="button"
                        onClick={() =>
                          adminToggleUserStatus(
                            u.uid,
                            u.status === 'active' ? 'suspended' : 'active',
                          )
                        }
                        className="px-3 py-1 bg-[#FAF8F3] border border-[#D5CEBE] text-xs rounded-md hover:bg-[#EFECE4] cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Listing Oversight */}
      <section className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E3DDD0]">
          <h2 className="font-display text-base font-bold text-[#11261B]">
            Marketplace Listings Oversight ({listings.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#FAF8F3] border-b border-[#E3DDD0] text-xs font-semibold text-[#4A5E52]">
                <th className="py-3 px-4">Crop</th>
                <th className="py-3 px-4">Farmer</th>
                <th className="py-3 px-4 text-right">Expected Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {listings.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-semibold text-[#11261B]">{l.cropName}</td>
                  <td className="py-3 px-4 text-xs text-[#4A5E52]">{l.farmerName}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    ₹{l.expectedPrice.toLocaleString('en-IN')}/{l.unit}
                  </td>
                  <td className="py-3 px-4 capitalize text-xs">{l.status}</td>
                  <td className="py-3 px-4 text-right">
                    {l.status !== 'sold' && (
                      <button
                        type="button"
                        onClick={() =>
                          adminUpdateListingStatus(
                            l.id,
                            l.status === 'inactive' ? 'available' : 'inactive',
                          )
                        }
                        className="px-3 py-1 bg-[#FAF8F3] border border-[#D5CEBE] text-xs rounded-md hover:bg-[#EFECE4] cursor-pointer"
                      >
                        {l.status === 'inactive' ? 'Restore' : 'Hide'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Upload, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import type {
  Bid,
  CropListing,
  CropType,
  Language,
  MeasurementUnit,
  RewardAccount,
  UserProfile,
} from '../types/agri';
import { CROP_IMAGE_PRESETS } from '../data/sampleData';
import {
  compressImageToJpegDataUrl,
  createCropListing,
  deleteCropListing,
  submitCompetitiveBid,
  updateCropListing,
} from '../lib/agriService';
import { ResilientImage } from './ResilientImage';

interface CropListingManagerProps {
  profile: UserProfile;
  language: Language;
  listings: CropListing[];
  bids: Bid[];
  rewards: RewardAccount | null;
  onInspectListing: (listing: CropListing) => void;
}

const CROP_TYPES: CropType[] = [
  'Grains & Millets',
  'Spices',
  'Coffee & Plantation',
  'Vegetables',
  'Pulses & Oilseeds',
  'Fruits',
];

const UNITS: MeasurementUnit[] = ['Quintal', 'Kg', 'Ton', 'Bag (50kg)'];

export const CropListingManager: React.FC<CropListingManagerProps> = ({
  profile,
  language,
  listings,
  bids,
  rewards,
  onInspectListing,
}) => {
  const isKn = language === 'kn';
  const myListings = listings.filter((l) => l.farmerId === profile.uid);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [cropName, setCropName] = useState('');
  const [cropType, setCropType] = useState<CropType>('Grains & Millets');
  const [quantity, setQuantity] = useState('25');
  const [unit, setUnit] = useState<MeasurementUnit>('Quintal');
  const [expectedPrice, setExpectedPrice] = useState('3900');
  const [location, setLocation] = useState(
    profile.villageDistrict
      ? `${profile.villageDistrict}, ${profile.state || 'Karnataka'}`
      : 'Mandya District, Karnataka',
  );
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(CROP_IMAGE_PRESETS[0].url);
  const [status, setStatus] = useState<'available' | 'inactive'>('available');

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCropName('');
    setCropType('Grains & Millets');
    setQuantity('25');
    setUnit('Quintal');
    setExpectedPrice('3900');
    setLocation(
      profile.villageDistrict
        ? `${profile.villageDistrict}, ${profile.state || 'Karnataka'}`
        : 'Mandya District, Karnataka',
    );
    setDescription('');
    setImageUrl(CROP_IMAGE_PRESETS[0].url);
    setStatus('available');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    try {
      const compressed = await compressImageToJpegDataUrl(file);
      setImageUrl(compressed);
    } catch (err: unknown) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Image upload failed.',
      });
    }
  };

  const handleEdit = (item: CropListing) => {
    setEditingId(item.id);
    setCropName(item.cropName);
    setCropType(item.cropType);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setExpectedPrice(String(item.expectedPrice));
    setLocation(item.location);
    setDescription(item.description);
    setImageUrl(item.imageUrl);
    setStatus(item.status === 'inactive' ? 'inactive' : 'available');
    setShowForm(true);
    setMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      if (editingId) {
        await updateCropListing(editingId, {
          cropName,
          cropType,
          quantity: Number(quantity),
          unit,
          expectedPrice: Number(expectedPrice),
          location,
          description,
          imageUrl,
          status,
        });
        setMsg({ type: 'ok', text: isKn ? 'ಬೆಳೆ ಪಟ್ಟಿ ನವೀಕರಿಸಲಾಗಿದೆ.' : 'Crop listing updated.' });
      } else {
        await createCropListing({
          farmerId: profile.uid,
          farmerName: profile.fullName,
          cropName,
          cropType,
          quantity: Number(quantity),
          unit,
          expectedPrice: Number(expectedPrice),
          location,
          description,
          imageUrl,
          status,
          currentRewardAccount: rewards,
        });
        setMsg({
          type: 'ok',
          text: isKn
            ? 'ಬೆಳೆ ಪಟ್ಟಿ ಪ್ರಕಟಿಸಲಾಗಿದೆ! +50 ಬಹುಮಾನ ಅಂಕಗಳು ಸೇರಿವೆ.'
            : 'Crop listing published to Firestore! You earned +50 reward points.',
        });
      }
      resetForm();
      setShowForm(false);
    } catch (err: unknown) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save listing.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSimulateBid = async (listing: CropListing) => {
    setMsg(null);
    setSaving(true);
    try {
      const sampleBidPrice =
        listing.highestBid > 0
          ? listing.highestBid + 100
          : Math.round(listing.expectedPrice * 1.06);
      await submitCompetitiveBid({
        listing,
        buyerId: 'sample_buyer_deccan',
        buyerName: 'Deccan Agro Wholesale (Sample)',
        buyerLocation: 'Bengaluru APMC',
        amount: sampleBidPrice,
        quantity: listing.quantity,
        note: 'Sample buyer offer generated for end-to-end trade demonstration.',
        isSampleBid: true,
      });
      setMsg({
        type: 'ok',
        text: `Sample buyer bid of ₹${sampleBidPrice.toLocaleString('en-IN')}/${listing.unit} received on ${listing.cropName}. Click "Inspect Bids" to review & accept.`,
      });
    } catch (err: unknown) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to simulate buyer bid.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setMsg(null);
    try {
      await deleteCropListing(id);
      setMsg({ type: 'ok', text: 'Listing removed.' });
    } catch (err: unknown) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete listing.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
            {isKn ? 'ನನ್ನ ಬೆಳೆ ಪಟ್ಟಿಗಳು' : 'My Crop Listings'}
          </h1>
          <p className="text-sm text-[#4A5E52] mt-1">
            {isKn
              ? 'ಬೆಳೆಗಳನ್ನು ಸೇರಿಸಿ, ಬೆಲೆ ನವೀಕರಿಸಿ ಮತ್ತು ಖರೀದಿದಾರರ ಬಿಡ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ.'
              : 'Create, edit, and manage your direct harvest listings in Cloud Firestore.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showForm
            ? isKn
              ? 'ಫಾರ್ಮ್ ಮುಚ್ಚಿ'
              : 'Close Form'
            : isKn
              ? 'ಹೊಸ ಬೆಳೆ ಪಟ್ಟಿ'
              : 'New Crop Listing'}
        </button>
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-[#11261B]">
            {editingId
              ? isKn
                ? 'ಬೆಳೆ ಪಟ್ಟಿ ಸಂಪಾದಿಸಿ'
                : 'Edit Crop Listing'
              : isKn
                ? 'ಹೊಸ ಬೆಳೆ ಪಟ್ಟಿ ರಚಿಸಿ (+50 ಬಹುಮಾನ ಅಂಕಗಳು)'
                : 'Publish New Crop Listing (+50 Reward Points)'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                {isKn ? 'ಬೆಳೆಯ ಹೆಸರು' : 'Crop Name'}
              </label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g. Organic Indaf-8 Finger Millet"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                {isKn ? 'ಬೆಳೆ ವರ್ಗ' : 'Crop Category'}
              </label>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value as CropType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
              >
                {CROP_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ಪ್ರಮಾಣ' : 'Quantity'}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ಘಟಕ' : 'Unit'}
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as MeasurementUnit)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ನಿರೀಕ್ಷಿತ ಬೆಲೆ (₹)' : 'Expected Price (₹ / unit)'}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
                  {isKn ? 'ಲಭ್ಯತೆ ಸ್ಥಿತಿ' : 'Availability Status'}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'available' | 'inactive')}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                >
                  <option value="available">Available</option>
                  <option value="inactive">Inactive / Draft</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
              {isKn ? 'ಸ್ಥಳ (ಗ್ರಾಮ, ಜಿಲ್ಲೆ, ರಾಜ್ಯ)' : 'Farm Location (Village, District, State)'}
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2F4A3B] mb-1.5">
              {isKn ? 'ಬೆಳೆ ವಿವರಣೆ ಮತ್ತು ಗುಣಮಟ್ಟ' : 'Harvest Description & Quality Notes'}
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include grade, moisture level, organic certification, or packaging details..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#D5CEBE] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          {/* Image Upload + Preset Selector */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2">
            <div className="md:col-span-4 aspect-[4/3] rounded-lg overflow-hidden border border-[#E3DDD0] bg-[#FAF8F3]">
              <ResilientImage src={imageUrl} alt={cropName || 'Crop preview'} />
            </div>
            <div className="md:col-span-8 space-y-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#FAF8F3] border border-[#D5CEBE] rounded-lg text-xs font-semibold text-[#143D29] hover:bg-[#EFECE4] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{isKn ? 'ಬೆಳೆ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ' : 'Upload Crop Photo (Auto-compressed)'}</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>

              <div>
                <div className="text-xs text-[#5C7064] mb-1.5">
                  {isKn ? 'ಅಥವಾ ಸಿದ್ಧ ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ:' : 'Or choose a verified crop photo:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {CROP_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                        imageUrl === preset.url
                          ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                          : 'bg-white text-[#4A5E52] border-[#D5CEBE] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      {isKn ? preset.labelKn : preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EFECE4]">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="px-4 py-2 text-sm font-medium text-[#4A5E52] hover:text-[#11261B] cursor-pointer"
            >
              {isKn ? 'ರದ್ದುಮಾಡಿ' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? isKn
                  ? 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...'
                  : 'Saving...'
                : editingId
                  ? isKn
                    ? 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ'
                    : 'Update Listing'
                  : isKn
                    ? 'ಪಟ್ಟಿ ಪ್ರಕಟಿಸಿ'
                    : 'Publish Listing'}
            </button>
          </div>
        </form>
      )}

      {/* Farmer Listings Table / Cards */}
      {myListings.length === 0 ? (
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-10 text-center">
          <p className="text-sm text-[#4A5E52] mb-4">
            {isKn
              ? 'ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಬೆಳೆ ಪಟ್ಟಿಯನ್ನು ರಚಿಸಿಲ್ಲ.'
              : 'You have not published any crop listings yet. Create your first listing to earn +50 reward points and receive buyer bids.'}
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {isKn ? 'ಮೊದಲ ಬೆಳೆ ಸೇರಿಸಿ' : 'Create First Listing'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myListings.map((item) => {
            const pendingCount = bids.filter(
              (b) => b.listingId === item.id && b.status === 'pending',
            ).length;
            return (
              <div
                key={item.id}
                className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-44 h-40 sm:h-auto bg-[#EFECE4] shrink-0">
                    <ResilientImage src={item.imageUrl} alt={item.cropName} />
                  </div>
                  <div className="p-5 flex-1">
                    <div className="text-xs text-[#5C7064] mb-1">
                      {item.cropType} · <strong className="uppercase text-[#1B4D3E]">{item.status}</strong>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#11261B] mb-1">
                      {item.cropName}
                    </h3>
                    <div className="text-xs text-[#4A5E52] mb-3">
                      {item.quantity} {item.unit} · {item.location}
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <span className="text-[#5C7064]">Expected: </span>
                        <span className="font-mono font-bold text-[#11261B] tabular-nums">
                          ₹{item.expectedPrice.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5C7064]">Bids: </span>
                        <span className="font-mono font-bold text-[#2E7D32] tabular-nums">
                          {item.bidCount} ({pendingCount} pending)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#FAF8F3] border-t border-[#E3DDD0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectListing(item)}
                      className="px-3 py-1.5 bg-[#1B4D3E] text-white text-xs font-semibold rounded-md hover:bg-[#143D29] cursor-pointer"
                    >
                      Inspect Bids ({pendingCount})
                    </button>
                    {item.status !== 'sold' && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSimulateBid(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#D5CEBE] text-[#143D29] text-xs font-medium rounded-md hover:bg-[#EFECE4] cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#2E7D32]" />
                        Simulate Buyer Bid
                      </button>
                    )}
                  </div>

                  {item.status !== 'sold' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        aria-label="Edit listing"
                        className="p-1.5 text-[#4A5E52] hover:text-[#11261B] rounded-md hover:bg-white cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete listing"
                        className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

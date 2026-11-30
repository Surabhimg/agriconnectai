import React, { useState } from 'react';
import { MapPin, Info } from 'lucide-react';
import type { EquipmentItem, Language } from '../types/agri';
import { ResilientImage } from './ResilientImage';

interface EquipmentMarketplaceViewProps {
  language: Language;
  equipment: EquipmentItem[];
}

export const EquipmentMarketplaceView: React.FC<EquipmentMarketplaceViewProps> = ({
  language,
  equipment,
}) => {
  const isKn = language === 'kn';
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [inquiryItem, setInquiryItem] = useState<EquipmentItem | null>(null);

  const categories = ['All', 'Sensors & IoT', 'Irrigation', 'Soil & Tillage', 'Harvesting'];
  const filtered = equipment.filter(
    (item) => selectedCategory === 'All' || item.category === selectedCategory,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
          {isKn ? 'ಕೃಷಿ ಉಪಕರಣಗಳು ಮತ್ತು ಯಂತ್ರೋಪಕರಣ ಮಾರುಕಟ್ಟೆ' : 'Agricultural Equipment Marketplace'}
        </h1>
        <p className="text-sm text-[#4A5E52] mt-1">
          {isKn
            ? 'ಕೃಷಿ ಉಪಕರಣಗಳು, ಸೆನ್ಸರ್‌ಗಳು ಮತ್ತು ನೀರಾವರಿ ಕಿಟ್‌ಗಳ ಮಾದರಿ ಪಟ್ಟಿ.'
            : 'Browse farm tools, IoT moisture sensors, irrigation kits, and machinery from regional suppliers.'}
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-[#FEF9EC] border border-[#F3DDA2] flex items-center gap-2.5 text-xs text-[#6B4E16]">
        <Info className="w-4 h-4 shrink-0 text-[#B45309]" />
        <span>
          <strong>Sample Catalog Prices:</strong> Equipment listings display sample reference pricing
          and dealer information for demonstration.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#1B4D3E] text-white'
                : 'bg-white text-[#4A5E52] border border-[#E3DDD0] hover:text-[#11261B]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-[#E3DDD0] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] bg-[#EFECE4] overflow-hidden">
                <ResilientImage
                  src={item.imageUrl}
                  alt={item.name}
                  fallbackLabel={item.name}
                />
              </div>
              <div className="p-5">
                <div className="text-xs text-[#5C7064] mb-1">
                  {item.category} · Sample Price
                </div>
                <h3 className="font-display text-lg font-bold text-[#11261B] mb-2">
                  {item.name}
                </h3>
                <p className="text-xs text-[#4A5E52] leading-relaxed mb-4">{item.description}</p>
                <div className="text-xs text-[#4A5E52] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" />
                  <span>
                    {item.sellerName} · {item.sellerLocation}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#FAF8F3] border-t border-[#E3DDD0] flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-[#5C7064]">Sample Price</div>
                <div className="font-mono text-base font-bold text-[#143D29] tabular-nums">
                  ₹{item.samplePrice.toLocaleString('en-IN')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInquiryItem(item)}
                className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] cursor-pointer"
              >
                {isKn ? 'ಮಾರಾಟಗಾರರ ವಿವರ' : 'View Seller Info'}
              </button>
            </div>
          </article>
        ))}
      </div>

      {inquiryItem && (
        <div className="fixed inset-0 z-50 bg-[#11261B]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DDD0] rounded-xl max-w-md w-full p-6">
            <h3 className="font-display text-lg font-bold text-[#11261B] mb-2">
              {inquiryItem.name}
            </h3>
            <p className="text-xs text-[#4A5E52] mb-4">{inquiryItem.description}</p>
            <div className="p-4 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0] text-xs space-y-1.5 mb-5">
              <div>
                <strong>Supplier:</strong> {inquiryItem.sellerName}
              </div>
              <div>
                <strong>Location:</strong> {inquiryItem.sellerLocation}
              </div>
              <div>
                <strong>Sample Reference Price:</strong>{' '}
                <span className="font-mono font-bold">
                  ₹{inquiryItem.samplePrice.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInquiryItem(null)}
                className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg hover:bg-[#143D29] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

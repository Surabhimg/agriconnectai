import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { Info } from 'lucide-react';
import type { Language } from '../types/agri';
import { SAMPLE_MARKET_COMPARISONS, SAMPLE_PRICE_TRENDS } from '../data/sampleData';

interface MarketIntelligenceViewProps {
  language: Language;
}

export const MarketIntelligenceView: React.FC<MarketIntelligenceViewProps> = ({ language }) => {
  const isKn = language === 'kn';

  const barData = SAMPLE_MARKET_COMPARISONS.map((row) => ({
    name: isKn ? row.cropKn : row.crop.split(' (')[0],
    'Sample Mandi Avg': row.sampleMandiAvg,
    'Direct Farm Bid Avg': row.directFarmBidAvg,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight">
          {isKn ? 'ಮಾರುಕಟ್ಟೆ ಬುದ್ಧಿಮತ್ತೆ ಮತ್ತು ಬೆಲೆ ವಿಶ್ಲೇಷಣೆ' : 'Market Intelligence Dashboard'}
        </h1>
        <p className="text-sm text-[#4A5E52] mt-1">
          {isKn
            ? 'ಬೆಳೆ-ವಾರು ಮಾದರಿ ಬೆಲೆ ಹೋಲಿಕೆ, ಪ್ರವೃತ್ತಿ ಚಾರ್ಟ್‌ಗಳು ಮತ್ತು ಮಾರಾಟ ಮಾರ್ಗದರ್ಶನ.'
            : 'Crop-wise price comparison, 6-month sample trends, and selling guidance.'}
        </p>
      </div>

      {/* Mandatory Sample Reference Data Disclaimer */}
      <div className="p-4 rounded-xl bg-[#FEF9EC] border border-[#F3DDA2] flex items-start gap-3 text-xs text-[#6B4E16]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
        <div>
          <strong className="font-semibold">
            {isKn
              ? 'ಗಮನಿಸಿ — ಮಾದರಿ ಉಲ್ಲೇಖ ದತ್ತಾಂಶ (ನೇರ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಲ್ಲ):'
              : 'Sample Reference Data Notice (Not Live Market Prices):'}
          </strong>{' '}
          {isKn
            ? 'ಈ ಚಾರ್ಟ್‌ಗಳು ಮತ್ತು ಕೋಷ್ಟಕಗಳಲ್ಲಿರುವ ಬೆಲೆಗಳು ಪ್ರದರ್ಶನಕ್ಕಾಗಿರುವ ಮಾದರಿ ಉಲ್ಲೇಖ ದತ್ತಾಂಶವಾಗಿದೆ. ದೃಢೀಕೃತ ಲೈವ್ ಮಂಡಿ ಫೀಡ್ ಸಂಪರ್ಕಿಸುವವರೆಗೆ ಇವುಗಳನ್ನು ನೈಜ-ಸಮಯದ ಬೆಲೆಗಳೆಂದು ಪರಿಗಣಿಸಬೇಡಿ.'
            : 'All benchmark figures below are clearly labelled sample reference data for hackathon demonstration until a verified live mandi price API feed is connected.'}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E3DDD0] rounded-xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-[#11261B]">
              {isKn
                ? 'ಬೆಳೆ-ವಾರು ಬೆಲೆ ಹೋಲಿಕೆ (ಮಾದರಿ ₹)'
                : 'Crop-Wise Price Comparison (Sample ₹ / Unit)'}
            </h2>
            <p className="text-xs text-[#5C7064]">
              Sample Mandi Average vs. Direct Farm-Gate Bid Average
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4A5E52' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4A5E52' }} />
                <Tooltip
                  formatter={(value) => `₹${Number(value ?? 0).toLocaleString('en-IN')}`}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E3DDD0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Sample Mandi Avg" fill="#9AA89F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Direct Farm Bid Avg" fill="#1B4D3E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#E3DDD0] rounded-xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-[#11261B]">
              {isKn
                ? '6-ತಿಂಗಳ ಮಾದರಿ ಬೆಲೆ ಪ್ರವೃತ್ತಿ (₹)'
                : '6-Month Sample Price Trend (INR)'}
            </h2>
            <p className="text-xs text-[#5C7064]">
              Historical sample index across key Karnataka crops (Jun – Nov)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SAMPLE_PRICE_TRENDS} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#4A5E52' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4A5E52' }} />
                <Tooltip
                  formatter={(value) => `₹${Number(value ?? 0).toLocaleString('en-IN')}`}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E3DDD0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="ragi"
                  name="Ragi (Sample)"
                  stroke="#2E7D32"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="turmeric"
                  name="Turmeric (Sample)"
                  stroke="#D97706"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="coffee"
                  name="Arabica (Sample)"
                  stroke="#143D29"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Comparison Table & Selling Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#E3DDD0] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#E3DDD0]">
            <h3 className="font-display text-base font-bold text-[#11261B]">
              {isKn ? 'ಮಾದರಿ ಬೆಲೆ ಹೋಲಿಕೆ ಕೋಷ್ಟಕ' : 'Sample Crop Reference Benchmarks'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F3] border-b border-[#E3DDD0] text-xs font-semibold text-[#4A5E52]">
                  <th className="py-3 px-4">Crop</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4 text-right">Sample Mandi</th>
                  <th className="py-3 px-4 text-right">Direct Bid Avg</th>
                  <th className="py-3 px-4">Demand</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-sm">
                {SAMPLE_MARKET_COMPARISONS.map((row) => (
                  <tr key={row.crop}>
                    <td className="py-3 px-4 font-semibold text-[#11261B]">
                      {isKn ? row.cropKn : row.crop}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C7064]">{row.unit}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#5C7064]">
                      ₹{row.sampleMandiAvg.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#143D29]">
                      ₹{row.directFarmBidAvg.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#2E7D32]">
                      {row.demandSignal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#11261B]">
            {isKn ? 'ರೈತ ಮಾರಾಟ ಮಾರ್ಗದರ್ಶನ' : 'Farmer Selling Guidance'}
          </h3>
          <div className="space-y-3 text-sm text-[#4A5E52]">
            <div className="p-3.5 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0]">
              <div className="font-semibold text-[#11261B] text-xs mb-1">
                01. Document Moisture &amp; Grade Clearly
              </div>
              <p className="text-xs leading-relaxed">
                Listings that include moisture percentage (e.g., 11–12% for millets) and bag weights
                attract faster competitive bids from wholesale buyers.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0]">
              <div className="font-semibold text-[#11261B] text-xs mb-1">
                02. Compare Multiple Bids Before Confirming
              </div>
              <p className="text-xs leading-relaxed">
                Leave listings open during peak buyer browsing hours and verify transport pickup
                notes before confirming final bid acceptance.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#FAF8F3] border border-[#E3DDD0]">
              <div className="font-semibold text-[#11261B] text-xs mb-1">
                03. Verify Current Local Rates
              </div>
              <p className="text-xs leading-relaxed">
                Use these sample charts only as reference orientation; confirm current local APMC or
                buyer quotes before locking large-volume trades.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

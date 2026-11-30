import React, { useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import {
  SCHEDULED_INDIAN_LANGUAGES,
  getLanguageMeta,
} from '../i18n/i18n.ts';
import type { SupportedLang } from '../types/platform.ts';

interface LanguageSelectorProps {
  currentLang: string;
  onSelect: (lang: SupportedLang) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLang,
  onSelect,
}) => {
  const [open, setOpen] = useState(false);
  const currentMeta = getLanguageMeta(currentLang);
  const quickCodes: SupportedLang[] = ['en', 'kn', 'hi'];
  const isQuick = quickCodes.includes(currentMeta.code);

  return (
    <div className="relative flex items-center gap-1.5">
      <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/15">
        {quickCodes.map((code) => {
          const meta = getLanguageMeta(code);
          const active = currentMeta.code === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => onSelect(code)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#d99a1e] text-[#14392a] font-semibold'
                  : 'text-[#efe9d6]/85 hover:text-white'
              }`}
            >
              {code === 'en' ? 'EN' : meta.native}
            </button>
          );
        })}

        {!isQuick && (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#d99a1e] text-[#14392a]">
            {currentMeta.native}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Select any of 23 Indian languages"
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-[#efe9d6] transition-colors"
      >
        <Globe className="w-3.5 h-3.5 text-[#e8b24a]" />
        <span className="hidden sm:inline">22+</span>
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-[#fffef9] dark:bg-[#18231a] text-[#1c2b1f] dark:text-[#efe9d6] border border-[#e3dac0] dark:border-[#2b3a2c] shadow-2xl z-50 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#e3dac0] dark:border-[#2b3a2c] text-[11px] font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
              All 23 Active Languages (EN + 22 Scheduled)
            </div>
            <div className="max-h-72 overflow-y-auto grid grid-cols-1 divide-y divide-[#e3dac0]/50 dark:divide-[#2b3a2c]">
              {SCHEDULED_INDIAN_LANGUAGES.map((lang) => {
                const selected = lang.code === currentMeta.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      onSelect(lang.code);
                      setOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 text-left text-xs flex items-center justify-between hover:bg-[#f3efe0] dark:hover:bg-[#111b13] transition-colors ${
                      selected ? 'bg-[#f3efe0]/80 dark:bg-[#14392a]/40 font-semibold' : ''
                    }`}
                  >
                    <span>
                      <strong className="text-sm mr-2">{lang.native}</strong>
                      <span className="text-[#667060] dark:text-[#a8b5a0]">
                        {lang.label}
                      </span>
                    </span>
                    {selected && (
                      <Check className="w-4 h-4 text-[#16452d] dark:text-[#6cc08a]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

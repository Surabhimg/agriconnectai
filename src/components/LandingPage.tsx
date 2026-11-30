import React from 'react';
import { ArrowRight, Check, Globe } from 'lucide-react';
import type { Language, UserRole } from '../types/agri';
import { TRANSLATIONS } from '../i18n/translations';
import { HERO_IMAGE_PATH } from '../data/sampleData';
import { ResilientImage } from './ResilientImage';

interface LandingPageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenAuth: (role: UserRole) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onLanguageChange,
  onOpenAuth,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#11261B] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E3DDD0]">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#143D29] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5E52]">
            <a
              href="#features"
              className="hover:text-[#143D29] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navMarketplace}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#143D29] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHowItWorks}
            </a>
            <a
              href="#benefits"
              className="hover:text-[#143D29] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navBenefits}
            </a>
            <a
              href="#insights-preview"
              className="hover:text-[#143D29] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navMarketIntel}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              onClick={() => onOpenAuth('farmer')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.getStarted}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-[1200px] mx-auto px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <span className="text-xs font-semibold tracking-wide text-[#2E7D32]">
                    {t.heroTag}
                  </span>

                  {/* Bilingual Switcher placed inside hero toolbar */}
                  <div
                    role="group"
                    aria-label="Language switcher"
                    className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] border border-[#E3DDD0] rounded-lg"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#4A5E52] ml-2 mr-1" />
                    <button
                      type="button"
                      onClick={() => onLanguageChange('en')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        language === 'en'
                          ? 'bg-white text-[#143D29] shadow-sm'
                          : 'text-[#4A5E52] hover:text-[#143D29]'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => onLanguageChange('kn')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        language === 'kn'
                          ? 'bg-white text-[#143D29] shadow-sm'
                          : 'text-[#4A5E52] hover:text-[#143D29]'
                      }`}
                    >
                      ಕನ್ನಡ
                    </button>
                  </div>
                </div>

                <h1
                  className="font-display font-bold tracking-tight text-[#11261B] leading-[1.1] mb-5"
                  style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.4rem)', textWrap: 'balance' }}
                >
                  {t.heroTitle}
                </h1>

                <p className="text-base text-[#4A5E52] leading-relaxed max-w-[58ch] mb-8">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => onOpenAuth('farmer')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t.getStarted}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onOpenAuth('farmer')}
                    className="px-5 py-3 bg-white text-[#143D29] border border-[#D5CEBE] text-sm font-semibold rounded-lg hover:bg-[#F4F1EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t.farmerLogin}
                  </button>
                  <button
                    onClick={() => onOpenAuth('buyer')}
                    className="px-5 py-3 bg-white text-[#143D29] border border-[#D5CEBE] text-sm font-semibold rounded-lg hover:bg-[#F4F1EA] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t.buyerLogin}
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-[#5C7064]">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('admin')}
                    className="underline underline-offset-4 hover:text-[#143D29] transition-colors cursor-pointer"
                  >
                    {t.adminLogin}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>Google Sign-In &amp; Firestore Verified</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="w-full h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-[#E3DDD0] bg-[#EFECE4]">
                <ResilientImage
                  src={HERO_IMAGE_PATH}
                  alt="Farmers packing freshly harvested grain, tomatoes, and spices across lush terraced fields"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-[#E3DDD0] py-6">
            {t.proofItems.map((item) => (
              <div key={item.label} className="px-2">
                <div className="font-display text-2xl font-bold text-[#143D29] tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs text-[#4A5E52] mt-1 leading-snug">{item.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Features Asymmetric Grid */}
        <section id="features" className="bg-white border-t border-b border-[#E3DDD0] py-16">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight mb-3">
                {t.featuresTitle}
              </h2>
              <p className="text-base text-[#4A5E52] leading-relaxed">{t.featuresSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {t.features.map((feat, idx) => (
                <div
                  key={feat.index}
                  className={`p-7 rounded-xl border border-[#E3DDD0] ${
                    idx === 0 || idx === 3 ? 'bg-[#FAF8F3]' : 'bg-white'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#2E7D32] tabular-nums mb-2">
                    {feat.index}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#11261B] mb-2">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#4A5E52] leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 max-w-[1200px] mx-auto px-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#11261B] tracking-tight mb-10">
            {t.howItWorksTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.howItWorksSteps.map((s) => (
              <div
                key={s.step}
                className="bg-white border border-[#E3DDD0] rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-[#2E7D32] mb-2">{s.step}</div>
                  <h3 className="font-display text-lg font-semibold text-[#11261B] mb-2">
                    {s.title}
                  </h3>
                  <p className="text-sm text-[#4A5E52] leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits for Farmers & Buyers */}
        <section id="benefits" className="bg-[#143D29] text-white py-16">
          <div className="max-w-[1200px] mx-auto px-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-10">
              {t.benefitsTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-[#1B4D3E] border border-white/15 rounded-xl p-8">
                <h3 className="font-display text-xl font-semibold mb-5">{t.farmerBenefitsTitle}</h3>
                <ul className="space-y-3.5">
                  {t.farmerBenefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3 text-sm text-[#E5EFE9]">
                      <Check className="w-4 h-4 text-[#86EFAC] shrink-0 mt-0.5" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#1B4D3E] border border-white/15 rounded-xl p-8">
                <h3 className="font-display text-xl font-semibold mb-5">{t.buyerBenefitsTitle}</h3>
                <ul className="space-y-3.5">
                  {t.buyerBenefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3 text-sm text-[#E5EFE9]">
                      <Check className="w-4 h-4 text-[#86EFAC] shrink-0 mt-0.5" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Market Insights & AI Preview CTA */}
        <section id="insights-preview" className="max-w-[1200px] mx-auto px-6 py-16">
          <div className="bg-white border border-[#E3DDD0] rounded-xl p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold text-[#11261B] mb-2">
                {language === 'kn'
                  ? 'ನೇರ ಮಾರುಕಟ್ಟೆ ಮತ್ತು AI ಕೃಷಿ ಮಾರ್ಗದರ್ಶನಕ್ಕೆ ಸಿದ್ಧರಿದ್ದೀರಾ?'
                  : 'Ready to list your harvest or bid directly on farm produce?'}
              </h2>
              <p className="text-sm text-[#4A5E52] leading-relaxed">
                {language === 'kn'
                  ? 'ರೈತರು ಅಥವಾ ಖರೀದಿದಾರರಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ — ಬೆಳೆ ಪಟ್ಟಿಗಳು, ಸ್ಪರ್ಧಾತ್ಮಕ ಬಿಡ್ಡಿಂಗ್, ಮಾರುಕಟ್ಟೆ ಚಾರ್ಟ್‌ಗಳು ಮತ್ತು ಜೆಮಿನಿ AI ಸಹಾಯವನ್ನು ಬಳಸಿ.'
                  : 'Sign in with Google to enter the live workspace — list crops, run competitive bids, inspect clearly labelled sample market intelligence, and chat with the Gemini agricultural assistant.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={() => onOpenAuth('farmer')}
                className="px-6 py-3 bg-[#1B4D3E] text-white text-sm font-semibold rounded-lg hover:bg-[#143D29] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.farmerLogin}
              </button>
              <button
                onClick={() => onOpenAuth('buyer')}
                className="px-6 py-3 bg-[#FAF8F3] text-[#143D29] border border-[#D5CEBE] text-sm font-semibold rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.buyerLogin}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E3DDD0] bg-[#FAF8F3] py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C7064]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-[#143D29]">{t.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footerNotice}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onLanguageChange(language === 'en' ? 'kn' : 'en')}
              className="underline underline-offset-4 hover:text-[#143D29] cursor-pointer"
            >
              {language === 'en' ? 'ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ' : 'Switch to English'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

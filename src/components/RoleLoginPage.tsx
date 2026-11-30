import React, { useEffect, useState } from 'react';
import {
  Sprout,
  ShoppingBag,
  Truck,
  Building2,
  ShieldCheck,
  Sun,
  Moon,
  Globe,
  Phone,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  Mic,
  Languages,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DemoAccountRow, PlatformRole, PlatformUser, SupportedLang } from '../types/platform.ts';
import { SCHEDULED_INDIAN_LANGUAGES } from '../i18n/i18n.ts';
import { apiFetch, setAuthToken } from '../lib/apiClient.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface RoleLoginPageProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (user: PlatformUser, token: string) => void;
}

const ROLE_CARDS: {
  role: PlatformRole;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { role: 'farmer', icon: Sprout, accent: 'from-[#16452d] to-[#2e8b57]' },
  { role: 'buyer', icon: ShoppingBag, accent: 'from-[#1c4b37] to-[#2e7d53]' },
  { role: 'logistics_partner', icon: Truck, accent: 'from-[#1a3e2e] to-[#34694f]' },
  { role: 'trading_centre', icon: Building2, accent: 'from-[#22452f] to-[#3f6f46]' },
  { role: 'admin', icon: ShieldCheck, accent: 'from-[#14392a] to-[#56451b]' },
];

export const RoleLoginPage: React.FC<RoleLoginPageProps> = ({
  darkMode,
  onToggleTheme,
  onAuthenticated,
}) => {
  const { t, i18n } = useTranslation();
  const [selectedRole, setSelectedRole] = useState<PlatformRole>('farmer');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountRow[]>([]);
  const [mobile, setMobile] = useState('9845011111');
  const [fullName, setFullName] = useState('Ramesh Gowda');
  const [location, setLocation] = useState('Shivamogga, Karnataka');
  const [otp, setOtp] = useState('123456');
  const [otpSent, setOtpSent] = useState(false);
  const [preferredLang, setPreferredLang] = useState<SupportedLang>(
    (i18n.language as SupportedLang) || 'en',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAllLangs, setShowAllLangs] = useState(false);

  useEffect(() => {
    apiFetch<{ demoOtp: string; accounts: DemoAccountRow[] }>('/api/demo-accounts')
      .then((res) => {
        setDemoAccounts(res.accounts);
      })
      .catch(() => {
        // Silent fallback if demo list fails to load
      });
  }, []);

  const roleAccounts = demoAccounts.filter((acc) => acc.role === selectedRole);

  const handleSelectRole = (role: PlatformRole) => {
    setSelectedRole(role);
    setError('');
    setOtpSent(false);
    const match = demoAccounts.find((a) => a.role === role);
    if (match) {
      setMobile(match.mobile);
      setFullName(match.full_name);
      setLocation(match.location);
    }
  };

  const handlePickDemoAccount = (acc: DemoAccountRow) => {
    setSelectedRole(acc.role);
    setMobile(acc.mobile);
    setFullName(acc.full_name);
    setLocation(acc.location);
    setPreferredLang(acc.preferred_language);
    i18n.changeLanguage(acc.preferred_language);
    setOtp('123456');
    setOtpSent(true);
    setError('');
  };

  const handleSwitchLanguage = (lang: SupportedLang) => {
    setPreferredLang(lang);
    i18n.changeLanguage(lang);
  };

  const handleRequestOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await apiFetch('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: mobile.trim(), role: selectedRole }),
      });
      setOtpSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send Demo OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PlatformUser }>('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          mobile: mobile.trim(),
          otp: otp.trim(),
          role: selectedRole,
          fullName: fullName.trim(),
          location: location.trim(),
          preferredLanguage: preferredLang,
        }),
      });
      setAuthToken(res.token);
      i18n.changeLanguage(res.user.preferredLanguage);
      onAuthenticated(res.user, res.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#14392a] via-[#16452d] to-[#0f2419] dark:from-[#08150f] dark:via-[#0f1710] dark:to-[#0a2418] text-[#efe9d6] flex flex-col">
      {/* Top Bar */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#d99a1e] to-[#b87b0e] flex items-center justify-center text-[#14392a] shadow-md">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-tight text-[#fffef9]">
              {t('brand')}
            </div>
            <div className="text-xs text-[#d6dfc8]">{t('tagline')}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher */}
          <div className="flex items-center bg-white/10 rounded-full p-1 border border-white/15">
            {(['en', 'kn', 'hi'] as SupportedLang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleSwitchLanguage(code)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  preferredLang === code
                    ? 'bg-[#d99a1e] text-[#14392a] font-semibold'
                    : 'text-[#efe9d6]/80 hover:text-white'
                }`}
              >
                {code === 'en' ? 'EN' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAllLangs((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-[#efe9d6] transition-colors"
            title="22 Scheduled Indian Languages Architecture"
          >
            <Languages className="w-3.5 h-3.5 text-[#e8b24a]" />
            <span className="hidden sm:inline">22 Languages Ready</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark theme"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-[#efe9d6] transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#e8b24a]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {showAllLangs && (
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3">
          <div className="rounded-2xl bg-[#fffef9] dark:bg-[#18231a] text-[#1c2b1f] dark:text-[#efe9d6] p-4 border border-[#e3dac0] dark:border-[#2b3a2c] shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
                22 Scheduled Indian Languages Architecture (English, Kannada & Hindi Active)
              </div>
              <button
                type="button"
                onClick={() => setShowAllLangs(false)}
                className="text-xs font-semibold text-[#16452d] dark:text-[#6cc08a]"
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {SCHEDULED_INDIAN_LANGUAGES.map((lang) => (
                <span
                  key={lang.code}
                  className={
                    lang.active
                      ? 'font-semibold text-[#16452d] dark:text-[#6cc08a]'
                      : 'text-[#667060] dark:text-[#93a08b]'
                  }
                >
                  {lang.native} ({lang.label}){lang.active ? ' · Active' : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Hero Showcase & 5 Role Cards */}
        <section className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl overflow-hidden border border-white/15 bg-[#0f2b1d]/80 shadow-xl">
            <div className="grid sm:grid-cols-5 items-stretch">
              <div className="sm:col-span-3 p-6 sm:p-7 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="text-xs uppercase tracking-[0.14em] font-semibold text-[#e8b24a]">
                    JNNCE Shivamogga · Direct Farm-to-Market Platform
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[#fffef9]">
                    {t('tagline')}
                  </h1>
                  <p className="text-sm text-[#dce5d1] leading-relaxed">
                    Direct live crop bidding, perishable early-order pre-booking with 20% advance protection, cold-chain dispatch, and voice-first agricultural intelligence.
                  </p>
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#e8b24a] font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {t('freeBanner')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#dce5d1]">
                    <Mic className="w-3.5 h-3.5 text-[#6cc08a]" />
                    Voice Ready (EN · KN · HI)
                  </span>
                </div>
              </div>
              <div className="sm:col-span-2 min-h-[200px] sm:min-h-full relative">
                <ResilientImage
                  src="/src/assets/images/hero_agriconnect_harvest_1796042009495.jpg"
                  alt="Karnataka harvest field and fresh farm produce"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 5 Role Selection Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#fffef9]">
                {t('loginTitle')}
              </h2>
              <span className="text-xs text-[#c7d3bd]">5 Role-Authorized Workspaces</span>
            </div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {ROLE_CARDS.map(({ role, icon: Icon }) => {
                const active = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleSelectRole(role)}
                    className={`text-left rounded-2xl p-4 border transition-all duration-150 hover:-translate-y-0.5 ${
                      active
                        ? 'bg-[#fffef9] dark:bg-[#18231a] text-[#1c2b1f] dark:text-[#efe9d6] border-[#d99a1e] ring-2 ring-[#d99a1e]/40 shadow-lg'
                        : 'bg-white/10 hover:bg-white/15 text-[#efe9d6] border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          active
                            ? 'bg-[#16452d] text-[#e8b24a]'
                            : 'bg-white/10 text-[#e8b24a]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      {active && (
                        <span className="text-[11px] font-semibold text-[#16452d] dark:text-[#6cc08a]">
                          Selected
                        </span>
                      )}
                    </div>
                    <div className="font-display text-base font-bold mb-1">
                      {t(`roles.${role}`)}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        active
                          ? 'text-[#667060] dark:text-[#b4c2ac]'
                          : 'text-[#d3dec9]/85'
                      }`}
                    >
                      {t(`roleDesc.${role}`)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Mobile + Demo OTP Sign In Card */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl bg-[#fffef9] dark:bg-[#18231a] text-[#1c2b1f] dark:text-[#efe9d6] border border-[#e3dac0] dark:border-[#2b3a2c] p-6 sm:p-7 shadow-2xl space-y-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#d99a1e] mb-1">
                {t(`roles.${selectedRole}`)} Portal · Simulated Demo OTP
              </div>
              <h2 className="font-display text-2xl font-bold text-[#1c2b1f] dark:text-[#efe9d6]">
                Sign In or Register Instantly
              </h2>
              <p className="text-xs text-[#667060] dark:text-[#a8b5a0] mt-1">
                {t('loginSubtitle')}
              </p>
            </div>

            {/* Quick 1-Click Demo Profiles for Selected Role */}
            {roleAccounts.length > 0 && (
              <div className="rounded-2xl bg-[#f3efe0] dark:bg-[#111b13] border border-[#e3dac0] dark:border-[#2b3a2c] p-3.5 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667060] dark:text-[#a8b5a0]">
                  Quick Demo Accounts ({t(`roles.${selectedRole}`)})
                </div>
                <div className="flex flex-wrap gap-2">
                  {roleAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handlePickDemoAccount(acc)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        mobile === acc.mobile
                          ? 'bg-[#16452d] text-[#fffef9] border-[#16452d]'
                          : 'bg-[#fffef9] dark:bg-[#18231a] text-[#1c2b1f] dark:text-[#efe9d6] border-[#e3dac0] dark:border-[#2b3a2c] hover:border-[#d99a1e]'
                      }`}
                    >
                      {acc.full_name} · {acc.mobile}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleVerifyLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1c2b1f] dark:text-[#efe9d6] mb-1.5">
                  10-Digit Mobile Number
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-[#667060] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9845011111"
                      className="w-full pl-10 pr-3 py-3 rounded-xl bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm tabular-nums focus:outline-none focus:border-[#2e8b57]"
                      required
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={loading || mobile.length !== 10}
                    className="px-4 py-3 rounded-xl bg-[#e3dac0] dark:bg-[#2b3a2c] hover:bg-[#d99a1e] hover:text-[#14392a] text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
                  >
                    {t('actions.requestOtp')}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1c2b1f] dark:text-[#efe9d6] mb-1.5">
                    Name / Organization
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm focus:outline-none focus:border-[#2e8b57]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1c2b1f] dark:text-[#efe9d6] mb-1.5">
                    Village / City Hub
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Shivamogga, Karnataka"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm focus:outline-none focus:border-[#2e8b57]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1c2b1f] dark:text-[#efe9d6] mb-1.5">
                    Demo OTP (Always 123456)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#667060] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm font-mono tabular-nums tracking-widest focus:outline-none focus:border-[#2e8b57]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1c2b1f] dark:text-[#efe9d6] mb-1.5">
                    Preferred Language
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-[#667060] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={preferredLang}
                      onChange={(e) => handleSwitchLanguage(e.target.value as SupportedLang)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#f3efe0]/70 dark:bg-[#0f1710] border border-[#e3dac0] dark:border-[#2b3a2c] text-sm focus:outline-none focus:border-[#2e8b57]"
                    >
                      <option value="en">English (Active)</option>
                      <option value="kn">ಕನ್ನಡ — Kannada (Active)</option>
                      <option value="hi">हिन्दी — Hindi (Active)</option>
                    </select>
                  </div>
                </div>
              </div>

              {otpSent && (
                <div className="rounded-xl bg-[#e8f5ec] dark:bg-[#14392a]/50 border border-[#2e8b57]/30 px-3.5 py-2.5 text-xs text-[#16452d] dark:text-[#6cc08a]">
                  Simulated Demo OTP <span className="font-mono font-bold">123456</span> sent for {mobile}. No SMS charges apply.
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-[#b23a2b]/10 border border-[#b23a2b]/30 px-3.5 py-2.5 text-xs text-[#b23a2b] dark:text-[#f28b7d]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || mobile.length !== 10 || otp.length !== 6}
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#16452d] to-[#2e8b57] hover:from-[#123824] hover:to-[#257348] text-[#fffef9] font-semibold text-sm shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{loading ? 'Signing in...' : t('actions.verifyLogin')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-3 border-t border-[#e3dac0] dark:border-[#2b3a2c] text-[11px] text-[#667060] dark:text-[#a8b5a0] flex items-center justify-between">
              <span>Role-based JWT authorization active</span>
              <span className="font-semibold text-[#16452d] dark:text-[#6cc08a]">
                {selectedRole === 'farmer' ? '100% Free for Farmers' : 'Demo Sandbox Mode'}
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

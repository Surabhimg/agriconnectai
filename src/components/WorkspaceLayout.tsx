import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Sprout,
  Clock,
  Receipt,
  Wallet,
  Award,
  Building2,
  Truck,
  Mic,
  ShieldCheck,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  CheckCheck,
  Radio,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  NotificationRow,
  PlatformRole,
  PlatformUser,
  SupportedLang,
} from '../types/platform.ts';

interface NavItem {
  to: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: PlatformRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/dashboard',
    labelKey: 'nav.dashboard',
    icon: LayoutDashboard,
    roles: ['farmer', 'buyer', 'logistics_partner', 'trading_centre', 'admin'],
  },
  {
    to: '/marketplace',
    labelKey: 'nav.marketplace',
    icon: Store,
    roles: ['farmer', 'buyer', 'trading_centre', 'admin'],
  },
  {
    to: '/my-crops',
    labelKey: 'nav.myCrops',
    icon: Sprout,
    roles: ['farmer', 'admin'],
  },
  {
    to: '/early-orders',
    labelKey: 'nav.earlyOrders',
    icon: Clock,
    roles: ['farmer', 'buyer', 'trading_centre', 'logistics_partner', 'admin'],
  },
  {
    to: '/transactions',
    labelKey: 'nav.transactions',
    icon: Receipt,
    roles: ['farmer', 'buyer', 'trading_centre', 'admin'],
  },
  {
    to: '/wallet',
    labelKey: 'nav.wallet',
    icon: Wallet,
    roles: ['buyer', 'trading_centre', 'farmer', 'admin'],
  },
  {
    to: '/rewards',
    labelKey: 'nav.rewards',
    icon: Award,
    roles: ['farmer', 'admin'],
  },
  {
    to: '/trading-centre',
    labelKey: 'nav.tradingCentre',
    icon: Building2,
    roles: ['trading_centre', 'farmer', 'buyer', 'admin'],
  },
  {
    to: '/logistics',
    labelKey: 'nav.logistics',
    icon: Truck,
    roles: ['logistics_partner', 'farmer', 'buyer', 'admin'],
  },
  {
    to: '/assistant',
    labelKey: 'nav.assistant',
    icon: Mic,
    roles: ['farmer', 'buyer', 'logistics_partner', 'trading_centre', 'admin'],
  },
  {
    to: '/admin',
    labelKey: 'nav.admin',
    icon: ShieldCheck,
    roles: ['admin'],
  },
];

interface WorkspaceLayoutProps {
  user: PlatformUser;
  darkMode: boolean;
  wsConnected: boolean;
  notifications: NotificationRow[];
  onToggleTheme: () => void;
  onChangeLanguage: (lang: SupportedLang) => void;
  onMarkNotificationsRead: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  user,
  darkMode,
  wsConnected,
  notifications,
  onToggleTheme,
  onChangeLanguage,
  onMarkNotificationsRead,
  onSignOut,
  children,
}) => {
  const { t, i18n } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen flex bg-[#f3efe0] dark:bg-[#0f1710] text-[#1c2b1f] dark:text-[#efe9d6]">
      {/* Desktop Dark-Green Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#14392a] dark:bg-[#0a2418] text-[#efe9d6] border-r border-white/10 z-30">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#d99a1e] to-[#b87b0e] flex items-center justify-center text-[#14392a] shadow-sm shrink-0">
            <Sprout className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold text-[#fffef9] truncate">
              {t('brand')}
            </div>
            <div className="text-[11px] text-[#d99a1e] font-medium truncate">
              {t(`roles.${user.role}`)} Workspace
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#d99a1e] text-[#14392a] font-semibold shadow-sm'
                      : 'text-[#e3ebd7] hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(item.labelKey)}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/10 px-3 py-2.5 text-xs">
            <div className="font-semibold text-[#fffef9] truncate">{user.fullName}</div>
            <div className="text-[#c8d5bc] truncate mt-0.5">{user.location}</div>
            <div className="text-[#e8b24a] mt-1 tabular-nums">{user.mobile}</div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-full bg-white/10 hover:bg-[#b23a2b] text-xs font-semibold text-[#fffef9] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('actions.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#14392a] dark:bg-[#0a2418] text-[#efe9d6] flex flex-col h-full shadow-2xl">
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="font-display text-lg font-bold text-[#fffef9]">{t('brand')}</div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-[#d99a1e] text-[#14392a] font-semibold'
                          : 'text-[#e3ebd7] hover:bg-white/10'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t(item.labelKey)}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full py-2.5 rounded-full bg-[#b23a2b] text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                {t('actions.signOut')}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#14392a] dark:bg-[#0a2418] text-[#efe9d6] border-b border-white/10 px-4 sm:px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="text-xs text-[#e8b24a] font-medium flex items-center gap-2">
                  <span>{t(`roles.${user.role}`)}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[#b7dfc2]">
                    <Radio className="w-3 h-3" />
                    {wsConnected ? 'Live WS Sync' : 'HTTP Sync'}
                  </span>
                </div>
                <div className="font-display text-base sm:text-lg font-bold text-[#fffef9] truncate">
                  {user.fullName}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Language Switch */}
              <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/15">
                {(['en', 'kn', 'hi'] as SupportedLang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLanguage(code)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                      i18n.language === code
                        ? 'bg-[#d99a1e] text-[#14392a] font-semibold'
                        : 'text-[#efe9d6]/85 hover:text-white'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                  </button>
                ))}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle Light or Dark mode"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-[#e8b24a]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#efe9d6]" />
                )}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#d99a1e] text-[#14392a] text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#fffef9] dark:bg-[#18231a] text-[#1c2b1f] dark:text-[#efe9d6] border border-[#e3dac0] dark:border-[#2b3a2c] shadow-2xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#e3dac0] dark:border-[#2b3a2c] flex items-center justify-between">
                      <span className="font-display font-bold text-sm">Live Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkNotificationsRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#16452d] dark:text-[#6cc08a]"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#e3dac0] dark:divide-[#2b3a2c]">
                      {notifications.length === 0 ? (
                        <div className="p-5 text-xs text-[#667060] dark:text-[#a8b5a0] text-center">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-xs ${
                              n.is_read
                                ? 'opacity-75'
                                : 'bg-[#f3efe0]/60 dark:bg-[#14392a]/25'
                            }`}
                          >
                            <div className="font-semibold text-[#1c2b1f] dark:text-[#efe9d6]">
                              {n.title}
                            </div>
                            <p className="text-[#667060] dark:text-[#a8b5a0] mt-0.5 leading-relaxed">
                              {n.body}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#b23a2b] text-xs font-semibold transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('actions.signOut')}</span>
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Quick Nav */}
          <div className="lg:hidden mt-2.5 -mx-1 px-1 flex items-center gap-1.5 overflow-x-auto pb-1 safe-area-pb">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#d99a1e] text-[#14392a] font-semibold'
                        : 'bg-white/10 text-[#efe9d6]'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t(item.labelKey)}</span>
                </NavLink>
              );
            })}
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};

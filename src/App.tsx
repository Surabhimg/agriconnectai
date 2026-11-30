import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { RoleLoginPage } from './components/RoleLoginPage.tsx';
import { WorkspaceLayout } from './components/WorkspaceLayout.tsx';
import { RoleDashboardView } from './components/RoleDashboardView.tsx';
import { CropManagerView } from './components/CropManagerView.tsx';
import { LiveMarketplaceView } from './components/LiveMarketplaceView.tsx';
import { EarlyOrdersView } from './components/EarlyOrdersView.tsx';
import { SandboxWalletView } from './components/SandboxWalletView.tsx';
import { RewardsView } from './components/RewardsView.tsx';
import { TransactionsView } from './components/TransactionsView.tsx';
import { TradingCentreView } from './components/TradingCentreView.tsx';
import { LogisticsPreviewView } from './components/LogisticsPreviewView.tsx';
import { AdminOverviewView } from './components/AdminOverviewView.tsx';
import { VoiceAssistantView } from './components/VoiceAssistantView.tsx';
import { apiFetch, createLiveSocket, setAuthToken } from './lib/apiClient.ts';
import type {
  AggregatedEarlyOrder,
  BidRow,
  CropListingRow,
  DemoAccountRow,
  EarlyOrderRow,
  InvoiceRow,
  NotificationRow,
  PlatformUser,
  RewardTxRow,
  RewardsRow,
  SupportedLang,
  TransactionRow,
  WalletRow,
  WalletTxRow,
} from './types/platform.ts';

interface PriceBoardRow {
  id: string;
  crop_name: string;
  market_hub: string;
  price_per_kg: number;
  transport_cost_per_kg: number;
  week_label: string;
  is_simulated: number;
}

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

function AppContent() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();

  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  const [listings, setListings] = useState<CropListingRow[]>([]);
  const [bids, setBids] = useState<BidRow[]>([]);
  const [earlyOrders, setEarlyOrders] = useState<EarlyOrderRow[]>([]);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [wallet, setWallet] = useState<WalletRow | null>(null);
  const [walletHistory, setWalletHistory] = useState<WalletTxRow[]>([]);
  const [rewards, setRewards] = useState<RewardsRow | null>(null);
  const [rewardHistory, setRewardHistory] = useState<RewardTxRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [aggregatedDemand, setAggregatedDemand] = useState<AggregatedEarlyOrder[]>([]);
  const [priceBoard, setPriceBoard] = useState<PriceBoardRow[]>([]);
  const [coldChainLoads, setColdChainLoads] = useState<EarlyOrderRow[]>([]);
  const [openShipments, setOpenShipments] = useState<ShipmentPreviewRow[]>([]);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountRow[]>([]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const loadWorkspaceData = useCallback(async () => {
    if (!token) return;
    try {
      const [
        listingsRes,
        bidsRes,
        eoRes,
        txRes,
        invRes,
        walletRes,
        rewardsRes,
        notifRes,
        tcRes,
        logRes,
        demoRes,
      ] = await Promise.all([
        apiFetch<{ listings: CropListingRow[] }>('/api/listings'),
        apiFetch<{ bids: BidRow[] }>('/api/bids'),
        apiFetch<{ earlyOrders: EarlyOrderRow[] }>('/api/early-orders'),
        apiFetch<{ transactions: TransactionRow[] }>('/api/transactions'),
        apiFetch<{ invoices: InvoiceRow[] }>('/api/invoices'),
        apiFetch<{ wallet: WalletRow; history: WalletTxRow[] }>('/api/wallet'),
        apiFetch<{ rewards: RewardsRow; history: RewardTxRow[] }>('/api/rewards'),
        apiFetch<{ notifications: NotificationRow[] }>('/api/notifications'),
        apiFetch<{ aggregatedEarlyOrders: AggregatedEarlyOrder[]; priceBoard: PriceBoardRow[] }>(
          '/api/trading-centre/overview',
        ),
        apiFetch<{ coldChainEarlyOrders: EarlyOrderRow[]; openShipments: ShipmentPreviewRow[] }>(
          '/api/logistics/cold-chain-loads',
        ),
        apiFetch<{ accounts: DemoAccountRow[] }>('/api/demo-accounts'),
      ]);

      setListings(listingsRes.listings);
      setBids(bidsRes.bids);
      setEarlyOrders(eoRes.earlyOrders);
      setTransactions(txRes.transactions);
      setInvoices(invRes.invoices);
      setWallet(walletRes.wallet);
      setWalletHistory(walletRes.history);
      setRewards(rewardsRes.rewards);
      setRewardHistory(rewardsRes.history);
      setNotifications(notifRes.notifications);
      setAggregatedDemand(tcRes.aggregatedEarlyOrders);
      setPriceBoard(tcRes.priceBoard);
      setColdChainLoads(logRes.coldChainEarlyOrders);
      setOpenShipments(logRes.openShipments);
      setDemoAccounts(demoRes.accounts);
    } catch {
      // Ignore transient network errors
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) return;
    loadWorkspaceData();

    const ws = createLiveSocket(token, (ev) => {
      if (ev.type === 'auth:ok') {
        setWsConnected(true);
      } else if (
        [
          'bid:created',
          'bid:accepted',
          'bid:rejected',
          'listing:created',
          'early_order:updated',
          'invoice:generated',
          'notification:new',
          'rewards:updated',
        ].includes(ev.type)
      ) {
        loadWorkspaceData();
      }
    });

    ws.addEventListener('close', () => setWsConnected(false));
    ws.addEventListener('error', () => setWsConnected(false));

    return () => {
      ws.close();
      setWsConnected(false);
    };
  }, [token, user, loadWorkspaceData]);

  const handleAuthenticated = (authedUser: PlatformUser, jwt: string) => {
    setAuthToken(jwt);
    setToken(jwt);
    setUser(authedUser);
    navigate('/dashboard');
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    navigate('/login');
  };

  const handleChangeLanguage = async (lang: SupportedLang) => {
    i18n.changeLanguage(lang);
    if (user && token) {
      setUser({ ...user, preferredLanguage: lang });
      try {
        await apiFetch('/api/profile', {
          method: 'PUT',
          body: JSON.stringify({ preferredLanguage: lang }),
        });
      } catch {
        // Silent fallback
      }
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      // Ignore
    }
  };

  if (!user || !token) {
    return (
      <Routes>
        <Route
          path="*"
          element={
            <RoleLoginPage
              darkMode={darkMode}
              onToggleTheme={() => setDarkMode((v) => !v)}
              onAuthenticated={handleAuthenticated}
            />
          }
        />
      </Routes>
    );
  }

  return (
    <WorkspaceLayout
      user={user}
      darkMode={darkMode}
      wsConnected={wsConnected}
      notifications={notifications}
      onToggleTheme={() => setDarkMode((v) => !v)}
      onChangeLanguage={handleChangeLanguage}
      onMarkNotificationsRead={handleMarkNotificationsRead}
      onSignOut={handleSignOut}
    >
      <Routes>
        <Route
          path="/dashboard"
          element={
            <RoleDashboardView
              user={user}
              listings={listings}
              bids={bids}
              earlyOrders={earlyOrders}
              transactions={transactions}
              wallet={wallet}
              rewards={rewards}
              aggregatedDemand={aggregatedDemand}
              coldChainLoadCount={coldChainLoads.length}
              openShipmentCount={openShipments.length}
            />
          }
        />
        <Route
          path="/marketplace"
          element={
            <LiveMarketplaceView
              user={user}
              listings={listings}
              bids={bids}
              wallet={wallet}
              onRefresh={loadWorkspaceData}
            />
          }
        />
        <Route
          path="/my-crops"
          element={
            ['farmer', 'admin'].includes(user.role) ? (
              <CropManagerView
                user={user}
                listings={listings}
                bids={bids}
                onRefresh={loadWorkspaceData}
              />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />
        <Route
          path="/early-orders"
          element={
            <EarlyOrdersView
              user={user}
              earlyOrders={earlyOrders}
              aggregatedDemand={aggregatedDemand}
              coldChainLoads={coldChainLoads}
              onRefresh={loadWorkspaceData}
            />
          }
        />
        <Route
          path="/transactions"
          element={
            <TransactionsView
              user={user}
              transactions={transactions}
              invoices={invoices}
              onRefresh={loadWorkspaceData}
            />
          }
        />
        <Route
          path="/invoices"
          element={
            <TransactionsView
              user={user}
              transactions={transactions}
              invoices={invoices}
              onRefresh={loadWorkspaceData}
            />
          }
        />
        <Route
          path="/wallet"
          element={
            <SandboxWalletView
              user={user}
              wallet={wallet}
              walletHistory={walletHistory}
              transactions={transactions}
              onRefresh={loadWorkspaceData}
            />
          }
        />
        <Route
          path="/rewards"
          element={
            ['farmer', 'admin'].includes(user.role) ? (
              <RewardsView
                rewards={rewards}
                history={rewardHistory}
                onRefresh={loadWorkspaceData}
              />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />
        <Route
          path="/trading-centre"
          element={
            <TradingCentreView
              aggregatedDemand={aggregatedDemand}
              priceBoard={priceBoard}
              listings={listings}
            />
          }
        />
        <Route
          path="/logistics"
          element={
            <LogisticsPreviewView
              coldChainLoads={coldChainLoads}
              openShipments={openShipments}
            />
          }
        />
        <Route
          path="/assistant"
          element={
            <VoiceAssistantView
              user={user}
              onChangeLanguage={handleChangeLanguage}
            />
          }
        />
        <Route
          path="/admin"
          element={
            user.role === 'admin' ? (
              <AdminOverviewView
                demoAccounts={demoAccounts}
                listings={listings}
                earlyOrders={earlyOrders}
                transactions={transactions}
              />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  fetchHealth,
  fetchCurrentUser,
  fetchMethods,
  fetchMethodById,
  setAuthToken,
} from './lib/api';
import {
  loadDemoMethods,
  saveDemoMethods,
  DEFAULT_DEMO_PROFILES,
} from './lib/demoStore';
import Navbar from './components/Navbar';
import MethodList from './components/MethodList';
import MethodDetail from './components/MethodDetail';
import AdminPanel from './components/AdminPanel';
import PricingPage from './components/PricingPage';
import AuthModal from './components/AuthModal';
import PremiumGateModal from './components/PremiumGateModal';

export default function App() {
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [supportTelegram, setSupportTelegram] = useState(null);

  // Auth state (Telegram VIP User)
  const [user, setUser] = useState(null);
  const [demoRole, setDemoRole] = useState('admin');
  const [demoProfiles, setDemoProfiles] = useState(DEFAULT_DEMO_PROFILES);

  // Navigation & Modals
  const [activeView, setActiveView] = useState('vault'); // 'vault' | 'detail' | 'pricing' | 'admin'
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [lockedMethod, setLockedMethod] = useState(null);

  // Methods state
  const [methods, setMethods] = useState([]);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadMethods = useCallback(
    async (demoOverride) => {
      const useDemo = demoOverride ?? isDemoMode;
      setLoadingMethods(true);
      try {
        if (useDemo) {
          setMethods(loadDemoMethods());
        } else {
          const list = await fetchMethods();
          setMethods(list);
        }
      } catch (err) {
        console.error('Failed to load methods:', err);
      } finally {
        setLoadingMethods(false);
      }
    },
    [isDemoMode]
  );

  // Bootstrap: check if Express backend is reachable
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const health = await fetchHealth();
        if (!mounted) return;
        setSupportTelegram(health.supportTelegram || health.botUsername || null);
        if (!health.databaseConfigured) {
          setIsDemoMode(true);
          loadMethods(true);
          return;
        }
        setIsDemoMode(false);
        const [me] = await Promise.all([
          fetchCurrentUser().catch(() => null),
          loadMethods(false),
        ]);
        if (mounted) setUser(me);
      } catch {
        if (!mounted) return;
        setIsDemoMode(true);
        loadMethods(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Sync Demo Role to active user
  useEffect(() => {
    if (!isDemoMode) return;
    if (demoRole === 'guest') {
      setUser(null);
      if (activeView === 'admin') setActiveView('vault');
    } else if (demoRole === 'admin') {
      setUser(demoProfiles[0]);
    } else if (demoRole === 'vip') {
      setUser(demoProfiles[1]);
      if (activeView === 'admin') setActiveView('vault');
    } else {
      setUser(demoProfiles[2]);
      if (activeView === 'admin') {
        setActiveView('vault');
      }
    }
  }, [isDemoMode, demoRole, demoProfiles, activeView]);

  const isAdmin = user?.role === 'admin';
  const isPremium = Boolean(user?.is_premium || isAdmin);

  const { freeMethodCount, vipMethodCount } = useMemo(() => {
    let free = 0;
    let vip = 0;
    methods.forEach((m) => {
      if (m.access_tier === 'free') free += 1;
      else vip += 1;
    });
    return { freeMethodCount: free, vipMethodCount: vip };
  }, [methods]);

  async function handleSelectMethod(methodSummary) {
    const isFreeMethod = methodSummary.access_tier === 'free';
    if (!isFreeMethod && !isPremium) {
      setLockedMethod(methodSummary);
      return;
    }

    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (isDemoMode) {
      setSelectedMethod(methodSummary);
      return;
    }

    setLoadingDetail(true);
    setSelectedMethod(null);
    try {
      const fullMethod = await fetchMethodById(methodSummary.id);
      setSelectedMethod(fullMethod);
    } catch (err) {
      console.error(err);
      setActiveView('vault');
      setLockedMethod(methodSummary);
    } finally {
      setLoadingDetail(false);
    }
  }

  function handleLogout() {
    setAuthToken('');
    setUser(null);
    setActiveView('vault');
    loadMethods(false);
  }

  async function handleMethodsChanged(updatedDemoList) {
    if (isDemoMode && Array.isArray(updatedDemoList)) {
      saveDemoMethods(updatedDemoList);
      setMethods(updatedDemoList);
    } else {
      await loadMethods(false);
    }
  }

  const canViewSelectedDetail =
    activeView === 'detail' &&
    (loadingDetail || selectedMethod?.access_tier === 'free' || isPremium);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        user={user}
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        isDemoMode={isDemoMode}
        demoRole={demoRole}
        onSwitchDemoRole={setDemoRole}
      />

      <main className="flex-1">
        {activeView === 'admin' && isAdmin ? (
          <AdminPanel
            methods={methods}
            onMethodsChanged={handleMethodsChanged}
            onPreviewMethod={handleSelectMethod}
            isDemoMode={isDemoMode}
            demoProfiles={demoProfiles}
            onUpdateDemoProfiles={setDemoProfiles}
          />
        ) : activeView === 'pricing' ? (
          <PricingPage
            user={user}
            isPremium={isPremium}
            freeMethodCount={freeMethodCount}
            vipMethodCount={vipMethodCount}
            supportTelegram={supportTelegram}
            onOpenAuth={() => setAuthModalOpen(true)}
            onGoToVault={() => setActiveView('vault')}
          />
        ) : canViewSelectedDetail ? (
          <MethodDetail
            method={selectedMethod}
            loading={loadingDetail}
            onBack={() => setActiveView('vault')}
          />
        ) : (
          <MethodList
            methods={methods}
            loading={loadingMethods}
            isPremium={isPremium}
            isAdmin={isAdmin}
            onSelectMethod={handleSelectMethod}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenPricing={() => {
              setActiveView('pricing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            user={user}
          />
        )}
      </main>

      <footer className="mt-16 border-t border-white/10 bg-obsidian-950/80 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5 text-slate-400">
            <img
              src="/nexvora-logo.jpg"
              alt="Nexvora VIP"
              className="h-7 w-7 rounded-lg border border-gold-400/35 object-cover"
            />
            <span className="gold-gradient-text font-display font-bold">
              Nexvora VIP
            </span>
            <span>— অফিশিয়াল প্রিমিয়াম মেথড শেয়ারিং প্ল্যাটফর্ম</span>
          </div>
          <p>© {new Date().getFullYear()} Nexvora VIP. সর্বস্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          loadMethods(false);
        }}
      />

      <PremiumGateModal
        method={lockedMethod}
        user={user}
        onClose={() => setLockedMethod(null)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenPricing={() => {
          setActiveView('pricing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}

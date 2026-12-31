import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  fetchHealth,
  fetchCurrentUser,
  fetchMethods,
  fetchMethodById,
  fetchMethodPreview,
  setAuthToken,
  checkTelegramLoginStatus,
} from './lib/api';
import {
  loadDemoMethods,
  saveDemoMethods,
  DEFAULT_DEMO_PROFILES,
} from './lib/demoStore';
import { TRANSLATIONS, getSavedLang, saveLang } from './lib/i18n';
import Navbar from './components/Navbar';
import MethodList from './components/MethodList';
import MethodDetail from './components/MethodDetail';
import MethodShareLanding from './components/MethodShareLanding';
import AdminPanel from './components/AdminPanel';
import PricingPage from './components/PricingPage';
import AuthModal, { PENDING_LOGIN_KEY } from './components/AuthModal';
import PremiumGateModal from './components/PremiumGateModal';
import BuyNowModal from './components/BuyNowModal';

export default function App() {
  const [lang, setLang] = useState(() => getSavedLang());
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const [booting, setBooting] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [supportTelegram, setSupportTelegram] = useState(null);

  const [user, setUser] = useState(null);
  const [demoRole, setDemoRole] = useState('vip');
  const [demoProfiles, setDemoProfiles] = useState(DEFAULT_DEMO_PROFILES);

  const [activeView, setActiveView] = useState(() =>
    window.location.pathname === '/admin' ? 'admin' : 'vault'
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [buyNowModalOpen, setBuyNowModalOpen] = useState(false);
  const [lockedMethod, setLockedMethod] = useState(null);

  const [methods, setMethods] = useState([]);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [sharedTeaserMethod, setSharedTeaserMethod] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  function handleChangeLang(nextLang) {
    setLang(nextLang);
    saveLang(nextLang);
  }

  const loadMethods = useCallback(
    async (demoOverride, silent = false) => {
      const useDemo = demoOverride ?? isDemoMode;
      if (!silent) setLoadingMethods(true);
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
        if (!silent) setLoadingMethods(false);
      }
    },
    [isDemoMode]
  );

  // Initial full-data hydration before revealing UI (zero flicker / zero layout jump on reload)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const health = await fetchHealth();
        if (!mounted) return;
        setSupportTelegram(health.supportTelegram || health.botUsername || null);
        if (!health.databaseConfigured) {
          setIsDemoMode(true);
          setMethods(loadDemoMethods());
          return;
        }
        setIsDemoMode(false);
        let [me, list] = await Promise.all([
          fetchCurrentUser().catch(() => null),
          fetchMethods().catch(() => []),
        ]);
        // Auto-complete pending Telegram login if user returned after tapping START
        if (!me) {
          try {
            const pendingCode = localStorage.getItem(PENDING_LOGIN_KEY);
            if (pendingCode) {
              const st = await checkTelegramLoginStatus(pendingCode).catch(() => null);
              if (st?.status === 'approved' && st.token) {
                setAuthToken(st.token);
                localStorage.removeItem(PENDING_LOGIN_KEY);
                me = st.user;
                list = await fetchMethods().catch(() => list);
              } else if (st?.status === 'expired' || st?.status === 'consumed') {
                localStorage.removeItem(PENDING_LOGIN_KEY);
              }
            }
          } catch {}
        }
        if (mounted) {
          setUser(me);
          setMethods(list);
          const methodMatch = window.location.pathname.match(/^\/method\/([^/]+)$/);
          if (methodMatch) {
            const targetId = decodeURIComponent(methodMatch[1]);
            const canReadVip = Boolean(me?.is_premium || me?.role === 'admin');
            const preview = await fetchMethodPreview(targetId).catch(() => null);
            if (preview && mounted) {
              if (me && (preview.access_tier === 'free' || canReadVip)) {
                const full = await fetchMethodById(targetId).catch(() => null);
                if (full && mounted) {
                  setSelectedMethod(full);
                  setActiveView('detail');
                }
              } else {
                setSharedTeaserMethod(preview);
                setActiveView('teaser');
              }
            }
          } else if (me?.role === 'admin' && window.location.pathname === '/admin') {
            setActiveView('admin');
          }
        }
      } catch {
        if (!mounted) return;
        setIsDemoMode(true);
        setMethods(loadDemoMethods());
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Silent real-time background sync (every 15s + on tab return) with zero UI flicker
  useEffect(() => {
    if (booting || isDemoMode) return;
    const syncSilently = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const [me, list] = await Promise.all([
          fetchCurrentUser().catch(() => undefined),
          fetchMethods().catch(() => undefined),
        ]);
        if (me !== undefined) setUser(me);
        if (Array.isArray(list)) setMethods(list);
      } catch {
        // ignore silent background errors
      }
    };
    const interval = setInterval(syncSilently, 15000);
    window.addEventListener('focus', syncSilently);
    document.addEventListener('visibilitychange', syncSilently);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', syncSilently);
      document.removeEventListener('visibilitychange', syncSilently);
    };
  }, [booting, isDemoMode]);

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

  function navigateHome() {
    setActiveView('vault');
    setSharedTeaserMethod(null);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSelectMethod(methodSummary) {
    const isFreeMethod = methodSummary.access_tier === 'free';
    if (!user) {
      if (isFreeMethod) {
        setSharedTeaserMethod(methodSummary);
        setAuthModalOpen(true);
      } else {
        setLockedMethod(methodSummary);
      }
      return;
    }
    if (!isFreeMethod && !isPremium) {
      setLockedMethod(methodSummary);
      return;
    }

    setActiveView('detail');
    if (window.location.pathname !== `/method/${methodSummary.id}`) {
      window.history.pushState({}, '', `/method/${methodSummary.id}`);
    }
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
    Boolean(user) &&
    (loadingDetail || selectedMethod?.access_tier === 'free' || isPremium);

  if (booting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian-950 px-4">
        <div className="relative flex flex-col items-center">
          <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-gold-400/50 bg-obsidian-950 shadow-gold">
            <img
              src="/nexvora-logo.jpg"
              alt="Nexvora VIP"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-5 flex items-center gap-2">
            <span className="h-2 w-2 animate-bounce rounded-full bg-gold-400 [animation-delay:-0.2s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gold-500 [animation-delay:-0.1s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gold-600" />
          </div>
        </div>
      </div>
    );
  }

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
        lang={lang}
        onChangeLang={handleChangeLang}
        t={t}
      />

      <main className="flex-1">
        {activeView === 'admin' && isAdmin ? (
          <AdminPanel
            methods={methods}
            onMethodsChanged={handleMethodsChanged}
            onPreviewMethod={handleSelectMethod}
            onBackToVault={() => setActiveView('vault')}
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
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenBuyNow={() => setBuyNowModalOpen(true)}
            onGoToVault={() => setActiveView('vault')}
            t={t}
          />
        ) : activeView === 'teaser' && sharedTeaserMethod ? (
          <MethodShareLanding
            method={sharedTeaserMethod}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenBuyNow={() => setBuyNowModalOpen(true)}
            onOpenPricing={() => {
              setActiveView('pricing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToVault={navigateHome}
            t={t}
          />
        ) : canViewSelectedDetail ? (
          <MethodDetail
            method={selectedMethod}
            loading={loadingDetail}
            onBack={navigateHome}
            t={t}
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
            t={t}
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
            <span>— {t.footerTagline}</span>
          </div>
          <p>
            © {new Date().getFullYear()} Nexvora VIP. {t.footerRights}
          </p>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={async (loggedInUser) => {
          setUser(loggedInUser);
          if (loggedInUser?.role === 'admin' && !sharedTeaserMethod) {
            setActiveView('admin');
          } else if (
            sharedTeaserMethod &&
            (sharedTeaserMethod.access_tier === 'free' ||
              loggedInUser?.is_premium ||
              loggedInUser?.role === 'admin')
          ) {
            const full = await fetchMethodById(sharedTeaserMethod.id).catch(() => null);
            if (full) {
              setSelectedMethod(full);
              setSharedTeaserMethod(null);
              setActiveView('detail');
            }
          }
          loadMethods(false, true);
        }}
        t={t}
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
        t={t}
      />

      <BuyNowModal
        isOpen={buyNowModalOpen}
        onClose={() => setBuyNowModalOpen(false)}
        isDemoMode={isDemoMode}
        onUpgraded={async (upgradedUser) => {
          if (upgradedUser) setUser(upgradedUser);
          if (sharedTeaserMethod) {
            const full = await fetchMethodById(sharedTeaserMethod.id).catch(() => null);
            if (full) {
              setSelectedMethod(full);
              setSharedTeaserMethod(null);
              setActiveView('detail');
            }
          }
          loadMethods(false, true);
        }}
      />
    </div>
  );
}

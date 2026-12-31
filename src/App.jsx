import React, { useEffect, useState, useCallback } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  fetchMethodTitles,
  fetchMethodDetail,
} from './lib/supabase';
import {
  loadDemoMethods,
  saveDemoMethods,
  DEFAULT_DEMO_PROFILES,
} from './lib/demoStore';
import Navbar from './components/Navbar';
import MethodList from './components/MethodList';
import MethodDetail from './components/MethodDetail';
import AdminPanel from './components/AdminPanel';
import AuthModal from './components/AuthModal';
import PremiumGateModal from './components/PremiumGateModal';
import { Crown } from 'lucide-react';

export default function App() {
  const isDemoMode = !isSupabaseConfigured;

  // Auth & Profile state
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [demoRole, setDemoRole] = useState('admin'); // 'admin' | 'vip' | 'free' | 'guest'
  const [demoProfiles, setDemoProfiles] = useState(DEFAULT_DEMO_PROFILES);

  // Navigation & Modals
  const [activeView, setActiveView] = useState('vault'); // 'vault' | 'detail' | 'admin'
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [lockedMethod, setLockedMethod] = useState(null);

  // Methods state
  const [methods, setMethods] = useState([]);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadUserProfile = useCallback(async (authUser) => {
    if (!authUser || !supabase) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();
    setProfile(
      data || {
        id: authUser.id,
        email: authUser.email,
        full_name: authUser.user_metadata?.full_name || authUser.email,
        role: 'member',
        is_premium: false,
      }
    );
  }, []);

  const loadMethods = useCallback(async () => {
    setLoadingMethods(true);
    try {
      if (isDemoMode) {
        setMethods(loadDemoMethods());
      } else {
        const list = await fetchMethodTitles();
        setMethods(list);
      }
    } catch (err) {
      console.error('Failed to load methods:', err);
    } finally {
      setLoadingMethods(false);
    }
  }, [isDemoMode]);

  // Initialize Auth & Methods
  useEffect(() => {
    loadMethods();

    if (isDemoMode) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      loadUserProfile(currentUser);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      loadUserProfile(currentUser);
      loadMethods();
    });

    return () => subscription.unsubscribe();
  }, [isDemoMode, loadMethods, loadUserProfile]);

  // Sync Demo Role to active user/profile
  useEffect(() => {
    if (!isDemoMode) return;
    if (demoRole === 'guest') {
      setUser(null);
      setProfile(null);
      if (activeView === 'admin') setActiveView('vault');
    } else if (demoRole === 'admin') {
      const admin = demoProfiles[0];
      setUser({ id: admin.id, email: admin.email });
      setProfile(admin);
    } else if (demoRole === 'vip') {
      const vip = demoProfiles[1];
      setUser({ id: vip.id, email: vip.email });
      setProfile(vip);
      if (activeView === 'admin') setActiveView('vault');
    } else {
      const free = demoProfiles[2];
      setUser({ id: free.id, email: free.email });
      setProfile(free);
      if (activeView === 'admin' || activeView === 'detail') {
        setActiveView('vault');
      }
    }
  }, [isDemoMode, demoRole, demoProfiles, activeView]);

  const isAdmin = profile?.role === 'admin';
  const isPremium = Boolean(profile?.is_premium || isAdmin);

  async function handleSelectMethod(methodSummary) {
    if (!isPremium) {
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
      const fullMethod = await fetchMethodDetail(methodSummary.id);
      setSelectedMethod(fullMethod);
    } catch (err) {
      console.error(err);
      setActiveView('vault');
      setLockedMethod(methodSummary);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setActiveView('vault');
  }

  async function handleMethodsChanged(updatedDemoList) {
    if (isDemoMode && Array.isArray(updatedDemoList)) {
      saveDemoMethods(updatedDemoList);
      setMethods(updatedDemoList);
    } else {
      await loadMethods();
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        user={user}
        profile={profile}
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
            currentUserId={user?.id}
          />
        ) : activeView === 'detail' && isPremium ? (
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
            <span className="gold-gradient-text font-display font-bold">Nexvora VIP</span>
            <span>— অফিশিয়াল প্রিমিয়াম মেথড শেয়ারিং প্ল্যাটফর্ম</span>
          </div>
          <p>© {new Date().getFullYear()} Nexvora. সর্বস্বত্ব সংরক্ষিত।</p>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => loadMethods()}
      />

      <PremiumGateModal
        method={lockedMethod}
        user={user}
        onClose={() => setLockedMethod(null)}
        onOpenAuth={() => setAuthModalOpen(true)}
      />
    </div>
  );
}

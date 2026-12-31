import React, { useState, useRef, useEffect } from 'react';
import {
  LogOut,
  Send,
  Sparkles,
  Crown,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { LANGUAGES } from '../lib/i18n';

function UserAvatar({ user, size = 'h-8 w-8' }) {
  const [imgError, setImgError] = useState(false);
  const initials = (user?.full_name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (user?.avatar_url && !imgError) {
    return (
      <img
        src={user.avatar_url}
        alt={user.full_name}
        onError={() => setImgError(true)}
        className={`${size} shrink-0 rounded-full border border-gold-400/50 object-cover shadow-gold`}
      />
    );
  }

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full border border-gold-400/50 bg-gradient-to-br from-gold-400/30 to-gold-600/40 text-xs font-extrabold text-gold-200`}
    >
      {initials}
    </div>
  );
}

export default function Navbar({
  user,
  activeView,
  setActiveView,
  onOpenAuth,
  onLogout,
  isDemoMode,
  demoRole,
  onSwitchDemoRole,
  lang,
  onChangeLang,
  t,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isAdmin = user?.role === 'admin';
  const isPremium = Boolean(user?.is_premium || isAdmin);

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  function handleDesktopProfileClick() {
    if (!isAdmin) return;
    setActiveView(activeView === 'admin' ? 'vault' : 'admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const currentLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-obsidian-950/90 backdrop-blur-xl">
      {isDemoMode && (
        <div className="border-b border-gold-400/20 bg-gold-400/10 px-3 py-2 text-center text-xs text-gold-300">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Demo Preview Mode
            </span>
            <span className="hidden text-gold-400/50 sm:inline">|</span>
            <div className="inline-flex items-center gap-1.5">
              {[
                { id: 'vip', label: 'VIP' },
                { id: 'free', label: 'Free' },
                { id: 'guest', label: 'Guest' },
                { id: 'admin', label: 'Admin' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSwitchDemoRole(item.id)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    demoRole === item.id
                      ? 'bg-gold-400 font-bold text-obsidian-950'
                      : 'bg-obsidian-800/80 text-slate-300 hover:bg-obsidian-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5">
        {/* Left: Brand Logo */}
        <button
          onClick={() => {
            setActiveView('vault');
            setMobileMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="group flex shrink-0 items-center gap-2 text-left sm:gap-3"
        >
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-gold-400/45 bg-obsidian-950 shadow-gold transition group-hover:scale-105 sm:h-11 sm:w-11">
            <img
              src="/nexvora-logo.jpg"
              alt="Nexvora VIP Logo"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="gold-gradient-text font-display text-sm font-extrabold tracking-wider sm:text-lg">
                NEXVORA
              </span>
              <span className="rounded bg-gold-400/15 border border-gold-400/40 px-1 py-0.5 text-[9px] font-bold tracking-wider text-gold-300 sm:rounded-md sm:px-1.5 sm:text-[10px]">
                VIP
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              {t.brandSubtitle}
            </p>
          </div>
        </button>

        {/* Right: Clean Mobile & Desktop Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Pricing Button */}
          <button
            onClick={() => {
              setActiveView(activeView === 'pricing' ? 'vault' : 'pricing');
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
              activeView === 'pricing'
                ? 'border-gold-400 bg-gold-400/20 text-gold-200 shadow-gold'
                : 'border-gold-400/30 bg-gold-400/10 text-gold-300 hover:border-gold-400/60 hover:bg-gold-400/20'
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-gold-400 sm:h-4 sm:w-4" />
            <span>{t.navPricing}</span>
          </button>

          {/* Compact Language Switcher (shows EN/BN on mobile, full name on desktop) */}
          <div className="relative flex shrink-0 items-center rounded-xl border border-white/10 bg-obsidian-900 px-2 py-1.5 sm:px-2.5 sm:py-2">
            <Globe className="mr-1 h-3.5 w-3.5 shrink-0 text-gold-400" />
            <span className="pointer-events-none text-[11px] font-bold text-slate-200 sm:hidden">
              {currentLangObj.short}
            </span>
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 sm:static sm:w-auto sm:bg-transparent sm:text-xs sm:font-semibold sm:text-slate-200 sm:opacity-100 sm:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option
                  key={l.code}
                  value={l.code}
                  className="bg-obsidian-900 text-white"
                >
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {user ? (
            <div className="relative flex shrink-0 items-center gap-2" ref={menuRef}>
              {/* Mobile: Crisp Circular Avatar -> opens clean Profile Dropdown */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="flex items-center justify-center rounded-full p-0.5 ring-1 ring-gold-400/40 transition active:scale-95 sm:hidden"
                aria-label="Account menu"
              >
                <UserAvatar user={user} size="h-8 w-8" />
              </button>

              {/* Mobile Profile Popover Card */}
              {mobileMenuOpen && (
                <div className="glass-panel absolute right-0 top-11 z-50 w-56 rounded-2xl border border-gold-400/30 p-3.5 shadow-card sm:hidden">
                  <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
                    <UserAvatar user={user} size="h-10 w-10" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {user.full_name}
                      </p>
                      <p
                        className={`text-[11px] font-semibold ${
                          isAdmin
                            ? 'text-gold-300'
                            : isPremium
                            ? 'text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {isAdmin
                          ? t.roleAdmin
                          : isPremium
                          ? t.roleVip
                          : t.roleFree}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveView(activeView === 'admin' ? 'vault' : 'admin');
                          setMobileMenuOpen(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="flex w-full items-center gap-2 rounded-xl bg-gold-400/15 px-3 py-2 text-xs font-bold text-gold-300"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                          {activeView === 'admin'
                            ? 'View Member Vault'
                            : 'Admin Dashboard'}
                        </span>
                      </button>
                    )}

                    {!isDemoMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onLogout();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-bold text-red-300"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{t.logout}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Desktop: Full Profile Pill + Logout */}
              <button
                type="button"
                onClick={handleDesktopProfileClick}
                title={isAdmin ? 'Open Admin Dashboard' : user.full_name}
                className={`hidden items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition sm:flex ${
                  isAdmin
                    ? 'cursor-pointer border-gold-400/40 bg-obsidian-850 hover:border-gold-400 hover:shadow-gold'
                    : 'cursor-default border-white/10 bg-obsidian-850'
                }`}
              >
                <UserAvatar user={user} />
                <div className="max-w-[130px] leading-tight">
                  <p className="truncate text-xs font-bold text-white">
                    {user.full_name}
                  </p>
                  <p
                    className={`truncate text-[10px] font-semibold ${
                      isAdmin
                        ? 'text-gold-300'
                        : isPremium
                        ? 'text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {isAdmin
                      ? t.roleAdmin
                      : isPremium
                      ? t.roleVip
                      : t.roleFree}
                  </p>
                </div>
              </button>

              {!isDemoMode && (
                <button
                  onClick={onLogout}
                  title={t.logout}
                  className="hidden items-center justify-center rounded-xl border border-white/10 bg-obsidian-850 p-2 text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 sm:inline-flex"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="gold-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm"
            >
              <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{t.loginTelegram}</span>
              <span className="sm:hidden">Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

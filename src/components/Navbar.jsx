import React, { useState } from 'react';
import {
  ShieldCheck,
  LogOut,
  Send,
  LayoutGrid,
  Sparkles,
  Crown,
  Globe,
} from 'lucide-react';
import { LANGUAGES } from '../lib/i18n';

function UserAvatar({ user }) {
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
        className="h-8 w-8 rounded-full border border-gold-400/50 object-cover shadow-gold"
      />
    );
  }

  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gold-400/50 bg-gradient-to-br from-gold-400/30 to-gold-600/40 text-xs font-extrabold text-gold-200">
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
  const isAdmin = user?.role === 'admin';
  const isPremium = Boolean(user?.is_premium || isAdmin);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-obsidian-950/85 backdrop-blur-xl">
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
                  { id: 'admin', label: 'Admin' },
                  { id: 'vip', label: 'VIP' },
                  { id: 'free', label: 'Free' },
                  { id: 'guest', label: 'Guest' },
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

        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6 sm:py-3.5">
          {/* Brand */}
          <button
            onClick={() => setActiveView('vault')}
            className="group flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-gold-400/40 bg-obsidian-950 shadow-gold transition group-hover:scale-105 sm:h-11 sm:w-11">
              <img
                src="/nexvora-logo.jpg"
                alt="Nexvora VIP Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="gold-gradient-text font-display text-base font-extrabold tracking-wider sm:text-lg">
                  NEXVORA
                </span>
                <span className="rounded-md border border-gold-400/40 bg-gold-400/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-gold-300">
                  VIP
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                {t.brandSubtitle}
              </p>
            </div>
          </button>

          {/* Desktop Navigation (hidden on small mobile, shown md+) */}
          <nav className="hidden items-center gap-2 md:flex">
            <button
              onClick={() => setActiveView('vault')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                activeView === 'vault' || activeView === 'detail'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>{t.navVault}</span>
            </button>

            <button
              onClick={() => setActiveView('pricing')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                activeView === 'pricing'
                  ? 'border border-gold-400/40 bg-gold-400/15 text-gold-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-gold-300'
              }`}
            >
              <Crown className="h-4 w-4 text-gold-400" />
              <span>{t.navPricing}</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => setActiveView('admin')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  activeView === 'admin'
                    ? 'border border-gold-400/40 bg-gold-400/15 text-gold-300'
                    : 'text-slate-300 hover:bg-white/5 hover:text-gold-300'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{t.navAdmin}</span>
              </button>
            )}
          </nav>

          {/* Right Side: Language Switcher + Telegram Profile / Login */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="relative flex items-center rounded-xl border border-white/10 bg-obsidian-900 px-2 py-1.5">
              <Globe className="mr-1 h-3.5 w-3.5 shrink-0 text-gold-400" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => onChangeLang(e.target.value)}
                className="cursor-pointer bg-transparent text-xs font-semibold text-slate-200 outline-none"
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
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-obsidian-850 px-2 py-1.5 sm:px-2.5">
                  <UserAvatar user={user} />
                  <div className="max-w-[90px] text-left leading-tight sm:max-w-[140px]">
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
                </div>

                {!isDemoMode && (
                  <button
                    onClick={onLogout}
                    title={t.logout}
                    className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-obsidian-850 p-2 text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="gold-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:px-4 sm:text-sm"
              >
                <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">{t.loginTelegram}</span>
                <span className="sm:hidden">Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Native-Style Bottom Navigation Bar (only on phones/tablets < md) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-obsidian-950/95 px-2 py-2 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          <button
            onClick={() => {
              setActiveView('vault');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
              activeView === 'vault' || activeView === 'detail'
                ? 'bg-gold-400/15 text-gold-300'
                : 'text-slate-400'
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
            <span>{t.navVault}</span>
          </button>

          <button
            onClick={() => {
              setActiveView('pricing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
              activeView === 'pricing'
                ? 'bg-gold-400/15 text-gold-300'
                : 'text-slate-400'
            }`}
          >
            <Crown className="h-5 w-5" />
            <span>{t.navPricing}</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                activeView === 'admin'
                  ? 'bg-gold-400/15 text-gold-300'
                  : 'text-slate-400'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
              <span>{t.navAdmin}</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}

import React, { useMemo, useState } from 'react';
import {
  Crown,
  Search,
  Lock,
  Unlock,
  PlayCircle,
  ChevronRight,
  Calendar,
  Sparkles,
  FileText,
  Layers,
  Send,
  Flame,
  ShieldCheck,
} from 'lucide-react';

function formatDate(dateString) {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return new Date(dateString).toLocaleDateString();
  }
}

export default function MethodList({
  methods,
  loading,
  isPremium,
  isAdmin,
  onSelectMethod,
  onOpenAuth,
  onOpenPricing,
  user,
  t,
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('__ALL__');
  const [selectedTier, setSelectedTier] = useState('all');

  const categories = useMemo(() => {
    const set = new Set(['__ALL__']);
    methods.forEach((m) => {
      if (m.category) set.add(m.category);
    });
    return Array.from(set);
  }, [methods]);

  const { freeCount, vipCount } = useMemo(() => {
    let free = 0;
    let vip = 0;
    methods.forEach((m) => {
      if (m.access_tier === 'free') free += 1;
      else vip += 1;
    });
    return { freeCount: free, vipCount: vip };
  }, [methods]);

  const filteredMethods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return methods.filter((m) => {
      const tier = m.access_tier || 'vip';
      const matchesTier = selectedTier === 'all' || tier === selectedTier;
      const matchesCat =
        selectedCategory === '__ALL__' || m.category === selectedCategory;
      const matchesQuery =
        !q ||
        m.title?.toLowerCase().includes(q) ||
        m.category?.toLowerCase().includes(q) ||
        m.summary?.toLowerCase().includes(q);
      return matchesTier && matchesCat && matchesQuery;
    });
  }, [methods, search, selectedCategory, selectedTier]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-11">
      {/* Hero VIP Dashboard Banner */}
      <section className="glass-panel relative mb-8 overflow-hidden rounded-3xl p-6 shadow-card sm:p-9">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gold-600/15 blur-3xl" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-gold-400/45 bg-obsidian-950 shadow-gold sm:h-28 sm:w-28">
              <img
                src="/nexvora-logo.jpg"
                alt="Nexvora VIP Official Logo"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="max-w-xl">
              <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/15 px-3.5 py-1 text-xs font-bold tracking-wide text-gold-300">
                <Crown className="h-3.5 w-3.5" />
                <span>{t.heroBadge}</span>
              </div>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                {t.heroTitlePrefix}{' '}
                <span className="gold-gradient-text">{t.heroTitleAccent}</span>
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                {t.heroDesc}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-2.5">
              <div className="rounded-2xl border border-white/10 bg-obsidian-900/90 px-3.5 py-2.5 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total
                </p>
                <p className="font-display text-lg font-extrabold text-white">
                  {methods.length}
                </p>
              </div>
              <div className="rounded-2xl border border-gold-400/30 bg-gold-400/10 px-3.5 py-2.5 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-300">
                  VIP
                </p>
                <p className="font-display text-lg font-extrabold text-gold-300">
                  {vipCount}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Free
                </p>
                <p className="font-display text-lg font-extrabold text-emerald-300">
                  {freeCount}
                </p>
              </div>
            </div>

            {isPremium ? (
              <div className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-300">
                <Unlock className="h-3.5 w-3.5" />
                <span>{isAdmin ? t.adminActive : t.vipActive}</span>
              </div>
            ) : !user ? (
              <button
                onClick={onOpenAuth}
                className="gold-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold shadow-gold"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.loginTelegram}</span>
              </button>
            ) : (
              <button
                onClick={onOpenPricing}
                className="gold-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shadow-gold"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>{t.getVipCta}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Plan Filter Tabs + Search */}
      <div className="mb-5 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: t.tabAll },
            { id: 'vip', label: `${t.tabVip} (${vipCount})` },
            { id: 'free', label: `${t.tabFree} (${freeCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTier(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                selectedTier === tab.id
                  ? tab.id === 'free'
                    ? 'bg-emerald-500 text-obsidian-950'
                    : 'bg-gold-400 text-obsidian-950 shadow-gold'
                  : 'border border-white/10 bg-obsidian-900 text-slate-300 hover:border-gold-400/40 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-white/10 bg-obsidian-900/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-gold-400/60"
          />
        </div>
      </div>

      {/* Category Pills (smooth horizontal scroll on mobile) */}
      <div className="no-scrollbar mb-7 flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCategory === cat
                ? 'border border-gold-400/50 bg-gold-400/20 text-gold-200'
                : 'border border-white/10 bg-obsidian-900/70 text-slate-400 hover:border-white/20 hover:text-white'
            }`}
          >
            {cat === '__ALL__' ? t.allCategories : cat}
          </button>
        ))}
      </div>

      {/* Professional High-Impact Method Cards (Big Bold Titles!) */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-3xl border border-white/5 bg-obsidian-850/70"
            />
          ))}
        </div>
      ) : filteredMethods.length === 0 ? (
        <div className="glass-panel rounded-3xl px-6 py-16 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-slate-600" />
          <h3 className="text-lg font-bold text-white">{t.noMethodsTitle}</h3>
          <p className="mt-1 text-sm text-slate-400">{t.noMethodsDesc}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMethods.map((method, idx) => {
            const hasVideo = Boolean(method.has_video || method.video_url);
            const isFreeMethod = method.access_tier === 'free';
            const canAccess = Boolean(user) && (isFreeMethod || isPremium);

            return (
              <button
                key={method.id}
                onClick={() => onSelectMethod(method)}
                className={`group relative flex w-full flex-col justify-between gap-4 overflow-hidden rounded-3xl border p-5 text-left transition duration-300 hover:-translate-y-1 sm:flex-row sm:items-center sm:p-6 ${
                  isFreeMethod
                    ? 'border-emerald-400/20 bg-gradient-to-br from-obsidian-900/95 via-obsidian-900/85 to-emerald-950/25 hover:border-emerald-400/55'
                    : 'border-gold-400/20 bg-gradient-to-br from-obsidian-900/95 via-obsidian-850/90 to-obsidian-950 hover:border-gold-400/60 hover:shadow-gold'
                }`}
              >
                {/* Top subtle glowing line */}
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-60 transition group-hover:opacity-100 ${
                    isFreeMethod
                      ? 'bg-gradient-to-r from-transparent via-emerald-400 to-transparent'
                      : 'bg-gradient-to-r from-transparent via-gold-400 to-gold-600'
                  }`}
                />

                <div className="flex min-w-0 flex-1 items-start gap-4">
                  {/* Premium Crown Emblem for VIP Methods / Shield for Free Methods */}
                  <div
                    className={`mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition sm:h-14 sm:w-14 ${
                      isFreeMethod
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 group-hover:bg-emerald-400 group-hover:text-obsidian-950'
                        : 'border-gold-400/50 bg-gradient-to-br from-gold-400 via-gold-500 to-gold-600 text-white shadow-gold'
                    }`}
                  >
                    {isFreeMethod ? (
                      <ShieldCheck className="h-6 w-6" />
                    ) : (
                      <Crown className="h-6 w-6 stroke-[2.2]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Metadata Badges */}
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {isFreeMethod ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          {t.freeBadge}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-gold-400/25 to-gold-600/30 border border-gold-400/40 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-gold-200">
                          <Crown className="h-3 w-3 text-gold-300" />
                          VIP EXCLUSIVE
                        </span>
                      )}

                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                        {method.category || 'General'}
                      </span>

                      {hasVideo && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/30 bg-gold-400/10 px-2.5 py-0.5 text-[11px] font-bold text-gold-300">
                          <PlayCircle className="h-3 w-3" />
                          {t.videoBadge}
                        </span>
                      )}

                      {!method.is_published && isAdmin && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          {t.draftBadge}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="h-3 w-3" />
                        {formatDate(method.created_at)}
                      </span>
                    </div>

                    {/* BIG, BOLD, EYE-CATCHING METHOD TITLE */}
                    <h2 className="font-display text-xl font-extrabold leading-snug tracking-tight text-white transition group-hover:text-gold-300 sm:text-2xl">
                      {method.title}
                    </h2>

                    {method.summary && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                        {method.summary}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Action CTA */}
                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/5 pt-3 sm:border-t-0 sm:pt-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                      canAccess
                        ? isFreeMethod
                          ? 'bg-emerald-500/15 text-emerald-300 group-hover:bg-emerald-400 group-hover:text-obsidian-950'
                          : 'bg-white/10 text-white group-hover:bg-gold-400 group-hover:text-obsidian-950'
                        : 'gold-btn shadow-gold'
                    }`}
                  >
                    <span>
                      {canAccess
                        ? t.viewDetails
                        : isFreeMethod && !user
                        ? 'Login to Unlock Free'
                        : t.vipLocked}
                    </span>
                    <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

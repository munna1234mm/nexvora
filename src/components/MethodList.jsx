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
} from 'lucide-react';

function formatDate(dateString) {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleDateString('bn-BD', {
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
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('সব');
  const [selectedTier, setSelectedTier] = useState('all'); // 'all' | 'free' | 'vip'

  const categories = useMemo(() => {
    const set = new Set(['সব']);
    methods.forEach((m) => {
      if (m.category) set.add(m.category);
    });
    return Array.from(set);
  }, [methods]);

  const filteredMethods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return methods.filter((m) => {
      const tier = m.access_tier || 'vip';
      const matchesTier = selectedTier === 'all' || tier === selectedTier;
      const matchesCat =
        selectedCategory === 'সব' || m.category === selectedCategory;
      const matchesQuery =
        !q ||
        m.title?.toLowerCase().includes(q) ||
        m.category?.toLowerCase().includes(q) ||
        m.summary?.toLowerCase().includes(q);
      return matchesTier && matchesCat && matchesQuery;
    });
  }, [methods, search, selectedCategory, selectedTier]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero Banner */}
      <section className="glass-panel relative mb-10 overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gold-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-gold-600/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-gold-400/40 bg-obsidian-950 shadow-gold sm:h-28 sm:w-28">
              <img
                src="/nexvora-logo.jpg"
                alt="Nexvora VIP Official Logo"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="max-w-xl">
              <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-gold-400/35 bg-gold-400/10 px-3.5 py-1 text-xs font-semibold text-gold-300">
                <Crown className="h-3.5 w-3.5" />
                <span>NEXVORA VIP — OFFICIAL VAULT</span>
              </div>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                Nexvora <span className="gold-gradient-text">VIP মেথড লাইব্রেরি</span>
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                যেকোনো মেথডের টাইটেলে ক্লিক করে সম্পূর্ণ ধাপে ধাপে বিস্তারিত গাইড
                এবং এক্সক্লুসিভ ভিডিও টিউটোরিয়াল দেখুন। শুধুমাত্র প্রিমিয়াম VIP
                সদস্যদের জন্য সংরক্ষিত।
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-obsidian-900/90 px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-400/15 text-gold-400">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">মোট VIP মেথড</p>
                <p className="text-xl font-extrabold text-white">
                  {methods.length} টি
                </p>
              </div>
            </div>

            {isPremium ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <Unlock className="h-3.5 w-3.5" />
                <span>
                  {isAdmin
                    ? 'অ্যাডমিন ফুল অ্যাক্সেস সক্রিয়'
                    : 'আপনার VIP অ্যাক্সেস সক্রিয় আছে'}
                </span>
              </div>
            ) : !user ? (
              <button
                onClick={onOpenAuth}
                className="gold-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-gold"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Login with Telegram</span>
              </button>
            ) : (
              <button
                onClick={onOpenPricing}
                className="gold-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-gold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>VIP লাইফটাইম নিন ($40 → $20)</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Plan Filter Tabs (All / Free / VIP) */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: 'সব মেথড' },
          { id: 'free', label: 'ফ্রি প্ল্যান (Free)' },
          { id: 'vip', label: 'VIP প্রিমিয়াম' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedTier(tab.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              selectedTier === tab.id
                ? tab.id === 'free'
                  ? 'bg-emerald-500 text-obsidian-950'
                  : 'bg-gold-400 text-obsidian-950'
                : 'border border-white/10 bg-obsidian-900 text-slate-300 hover:border-gold-400/40 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Category Filter */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="মেথডের টাইটেল খুঁজুন..."
            className="w-full rounded-xl border border-white/10 bg-obsidian-900/90 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-gold-400/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-gold-400 text-obsidian-950'
                  : 'border border-white/10 bg-obsidian-900 text-slate-300 hover:border-gold-400/40 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Method Title List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-white/5 bg-obsidian-850/70"
            />
          ))}
        </div>
      ) : filteredMethods.length === 0 ? (
        <div className="glass-panel rounded-2xl px-6 py-16 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-slate-600" />
          <h3 className="text-lg font-bold text-white">কোনো মেথড পাওয়া যায়নি</h3>
          <p className="mt-1 text-sm text-slate-400">
            অন্য কোনো কীওয়ার্ড দিয়ে খুঁজুন অথবা অ্যাডমিন প্যানেল থেকে নতুন মেথড যোগ করুন।
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredMethods.map((method, idx) => {
            const hasVideo = Boolean(method.has_video || method.video_url);
            const isFreeMethod = method.access_tier === 'free';
            const canAccess = isFreeMethod || isPremium;
            return (
              <button
                key={method.id}
                onClick={() => onSelectMethod(method)}
                className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian-900/80 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-gold-400/45 hover:bg-obsidian-850 hover:shadow-gold sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-4">
                  {/* Number / Lock Badge */}
                  <div
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold transition ${
                      isFreeMethod
                        ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300 group-hover:bg-emerald-400 group-hover:text-obsidian-950'
                        : canAccess
                        ? 'border-gold-400/30 bg-gold-400/10 text-gold-300 group-hover:bg-gold-400 group-hover:text-obsidian-950'
                        : 'border-white/10 bg-obsidian-800 text-slate-400 group-hover:border-gold-400/40 group-hover:text-gold-300'
                    }`}
                  >
                    {canAccess ? (
                      String(idx + 1).padStart(2, '0')
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      {isFreeMethod ? (
                        <span className="rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                          FREE প্ল্যান
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-gold-400/30 bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold text-gold-300">
                          <Crown className="h-3 w-3" />
                          VIP
                        </span>
                      )}

                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        {method.category || 'সাধারণ'}
                      </span>

                      {hasVideo && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-gold-400/25 bg-gold-400/10 px-2 py-0.5 text-[11px] font-semibold text-gold-300">
                          <PlayCircle className="h-3 w-3" />
                          ভিডিও টিউটোরিয়াল
                        </span>
                      )}

                      {!method.is_published && isAdmin && (
                        <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                          ড্রাফট
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="h-3 w-3" />
                        {formatDate(method.created_at)}
                      </span>
                    </div>

                    <h2 className="text-base font-bold leading-snug text-white transition group-hover:text-gold-300 sm:text-lg">
                      {method.title}
                    </h2>

                    {method.summary && (
                      <p className="mt-1 line-clamp-1 text-xs text-slate-400 sm:text-sm">
                        {method.summary}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`hidden rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:inline-flex sm:items-center sm:gap-1 ${
                      canAccess
                        ? 'bg-white/5 text-slate-200 group-hover:bg-gold-400 group-hover:text-obsidian-950'
                        : 'border border-gold-400/25 bg-gold-400/10 text-gold-300'
                    }`}
                  >
                    {canAccess ? 'বিস্তারিত দেখুন' : 'VIP লকড'}
                  </span>
                  <ChevronRight className="h-5 w-5 text-slate-500 transition group-hover:translate-x-1 group-hover:text-gold-300" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

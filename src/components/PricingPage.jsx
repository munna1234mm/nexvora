import React from 'react';
import {
  Crown,
  CheckCircle2,
  Flame,
  ShieldCheck,
  Zap,
  Infinity as InfinityIcon,
  Send,
  ArrowRight,
  Users,
  Gift,
  LockOpen,
} from 'lucide-react';

const FREE_FEATURES_EN = [
  'Instant free access to all Free Plan methods added by our admin',
  'Full preview of all VIP Vault titles and regular drop announcements',
  'One-click Telegram Login & secure profile sync',
  'Upgrade to Lifetime VIP anytime with one click',
];

const VIP_FEATURES_EN = [
  {
    title: 'Access a Massive Collection of Tested & Working Paid Methods',
    desc: 'Stop wasting time searching — get every verified, high-value method in one private vault.',
  },
  {
    title: 'Exclusive Private VIP Telegram Group Access',
    desc: 'Connect, learn, and grow alongside an active, private VIP community.',
  },
  {
    title: 'Regular Drops of Fresh Tricks, Tools & Hidden Updates',
    desc: 'Stay ahead with continuous releases of new working methods, private tools & secret updates.',
  },
  {
    title: 'HD Video Walkthroughs & Step-by-Step Guides',
    desc: 'Crystal-clear practical video demonstrations and easy-to-follow instructions.',
  },
  {
    title: '100% Lifetime Access — Pay Once & Stay Forever',
    desc: 'Pay a single one-time fee of $20 right now and keep full unlimited access forever.',
  },
  {
    title: 'Zero Monthly Subscriptions, Zero Hidden Charges',
    desc: 'No recurring bills, no renewal fees, and zero extra charges ever.',
  },
];

export default function PricingPage({
  user,
  isPremium,
  freeMethodCount,
  vipMethodCount,
  supportTelegram,
  onOpenAuth,
  onGoToVault,
  t,
}) {
  const telegramBuyUrl = supportTelegram
    ? `https://t.me/${supportTelegram}`
    : null;

  function handleUpgradeClick() {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (telegramBuyUrl) {
      window.open(telegramBuyUrl, '_blank', 'noopener,noreferrer');
    } else {
      alert(
        'Please contact our official Telegram Admin to activate your Lifetime VIP membership.'
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto mb-12 max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-4 py-1.5 text-xs font-bold tracking-wide text-gold-300 shadow-gold">
          <Flame className="h-4 w-4 text-gold-400" />
          <span>{t.pricingBadge}</span>
        </div>

        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          {t.pricingTitlePrefix}{' '}
          <span className="gold-gradient-text">{t.pricingTitleAccent}</span>{' '}
          {t.pricingTitleSuffix}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {t.pricingSubtitle}
        </p>
      </div>

      {/* Two Plans Grid */}
      <div className="mx-auto grid max-w-5xl items-stretch gap-7 lg:grid-cols-12">
        {/* Plan 1: Free Plan */}
        <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 shadow-card sm:p-8 lg:col-span-5">
          <div>
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <LockOpen className="h-3.5 w-3.5" />
              <span>{t.freePlanBadge}</span>
            </div>

            <h2 className="text-2xl font-extrabold text-white">
              {t.freePlanTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">{t.freePlanDesc}</p>

            <div className="my-6 flex items-baseline gap-2 border-y border-white/10 py-5">
              <span className="font-display text-4xl font-extrabold text-white">
                $0
              </span>
              <span className="text-sm text-slate-400">{t.foreverFree}</span>
            </div>

            <div className="mb-4 rounded-xl border border-white/10 bg-obsidian-900/70 px-4 py-2.5 text-xs text-slate-300">
              {t.freeMethodsAvail}{' '}
              <span className="font-bold text-emerald-300">
                {freeMethodCount}
              </span>
            </div>

            <ul className="space-y-3.5 text-sm text-slate-300">
              {FREE_FEATURES_EN.map((feat, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <button
              onClick={onGoToVault}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3.5 text-sm font-bold text-white transition hover:border-gold-400/40 hover:bg-white/10"
            >
              <span>{t.browseFreeBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Plan 2: Ultimate VIP Lifetime Plan ($40 -> $20) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-gold-400/60 bg-gradient-to-b from-obsidian-800/95 via-obsidian-900/95 to-obsidian-950 p-6 shadow-gold sm:p-8 lg:col-span-7">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gold-600/20 blur-3xl" />

          <div className="relative">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-gold">
                <Crown className="h-3.5 w-3.5" />
                {t.vipPlanBadge}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                <Gift className="h-3.5 w-3.5" />
                {t.discountBadge}
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              {t.vipPlanTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">{t.vipPlanDesc}</p>

            {/* Strikethrough $40 -> $20 Price Box */}
            <div className="my-6 rounded-2xl border border-gold-400/30 bg-obsidian-950/80 p-5">
              <div className="flex flex-wrap items-end gap-3">
                <span className="font-display text-2xl font-bold text-slate-500 line-through decoration-rose-500 decoration-2 sm:text-3xl">
                  $40
                </span>
                <span className="gold-gradient-text font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
                  $20
                </span>
                <div className="pb-1">
                  <span className="inline-block rounded-lg bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    {t.saveBadge}
                  </span>
                  <p className="mt-1 text-xs font-semibold text-slate-300">
                    {t.oneTimeLifetime}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-200">
                <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                <span>{t.urgencyText}</span>
              </div>
            </div>

            <div className="mb-4 flex items-center justify-between rounded-xl border border-gold-400/20 bg-gold-400/10 px-4 py-2.5 text-xs text-gold-200">
              <span>{t.vipVaultCountLabel}</span>
              <span className="font-extrabold text-white">
                {vipMethodCount}
                {t.vipVaultCountVal}
              </span>
            </div>

            <ul className="space-y-3.5">
              {VIP_FEATURES_EN.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />
                  <div>
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-8 space-y-3">
            {isPremium ? (
              <button
                onClick={onGoToVault}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-4 text-sm font-extrabold text-emerald-300"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>{t.vipAlreadyActiveBtn}</span>
              </button>
            ) : (
              <button
                onClick={handleUpgradeClick}
                className="gold-btn flex w-full items-center justify-center gap-2.5 rounded-xl py-4 text-base shadow-gold"
              >
                <Send className="h-5 w-5" />
                <span>{user ? t.vipBuyBtn : t.vipLoginBuyBtn}</span>
              </button>
            )}
            <p className="text-center text-xs text-slate-400">
              {t.pricingTrustNote}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Trust Highlights */}
      <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5 text-center">
          <InfinityIcon className="mx-auto mb-2.5 h-7 w-7 text-gold-400" />
          <h3 className="text-sm font-bold text-white">{t.trust1Title}</h3>
          <p className="mt-1 text-xs text-slate-400">{t.trust1Desc}</p>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center">
          <ShieldCheck className="mx-auto mb-2.5 h-7 w-7 text-gold-400" />
          <h3 className="text-sm font-bold text-white">{t.trust2Title}</h3>
          <p className="mt-1 text-xs text-slate-400">{t.trust2Desc}</p>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center">
          <Users className="mx-auto mb-2.5 h-7 w-7 text-gold-400" />
          <h3 className="text-sm font-bold text-white">{t.trust3Title}</h3>
          <p className="mt-1 text-xs text-slate-400">{t.trust3Desc}</p>
        </div>
      </div>
    </div>
  );
}

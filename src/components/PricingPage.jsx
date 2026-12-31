import React, { useEffect, useState } from 'react';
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
  Clock,
} from 'lucide-react';
import { fetchPaymentConfig } from '../lib/api';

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
    desc: 'Pay a single one-time fee right now and keep full unlimited access forever.',
  },
  {
    title: 'Zero Monthly Subscriptions, Zero Hidden Charges',
    desc: 'No recurring bills, no renewal fees, and zero extra charges ever.',
  },
];

function computeRemaining(endsAtIso) {
  if (!endsAtIso) return null;
  const diff = new Date(endsAtIso).getTime() - Date.now();
  if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { expired: false, days, hours, minutes, seconds };
}

export default function PricingPage({
  user,
  isPremium,
  freeMethodCount,
  vipMethodCount,
  onOpenAuth,
  onOpenBuyNow,
  onGoToVault,
  t,
}) {
  const [offer, setOffer] = useState({
    offer_active: true,
    offer_title: 'CRAZY LIMITED-TIME DEAL',
    offer_reason:
      'Strictly limited-time entry price! The price will go back up very soon.',
    original_price_usd: 40,
    offer_price_usd: 20,
    vip_price_usd: 20,
    offer_ends_at: null,
  });

  const [countdown, setCountdown] = useState(null);

  useEffect(() => {
    fetchPaymentConfig()
      .then((cfg) => {
        if (!cfg) return;
        setOffer({
          offer_active: Boolean(cfg.offer_active),
          offer_title: cfg.offer_title || 'CRAZY LIMITED-TIME DEAL',
          offer_reason: cfg.offer_reason || '',
          original_price_usd: Number(cfg.original_price_usd || 40),
          offer_price_usd: Number(cfg.offer_price_usd || 20),
          vip_price_usd: Number(cfg.vip_price_usd || 20),
          offer_ends_at: cfg.offer_ends_at || null,
        });
      })
      .catch(() => {});
  }, []);

  // Live 1-second digital clock countdown
  useEffect(() => {
    if (!offer.offer_ends_at) {
      setCountdown(null);
      return;
    }
    const tick = () => {
      const rem = computeRemaining(offer.offer_ends_at);
      setCountdown(rem);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [offer.offer_ends_at]);

  const isTimerExpired = Boolean(countdown?.expired);
  const showDiscount =
    offer.offer_active &&
    !isTimerExpired &&
    offer.offer_price_usd < offer.original_price_usd;

  const activePrice = showDiscount
    ? offer.offer_price_usd
    : offer.original_price_usd;
  const savedAmount = Math.max(
    0,
    Number((offer.original_price_usd - activePrice).toFixed(2))
  );
  const discountPct =
    offer.original_price_usd > 0
      ? Math.round((savedAmount / offer.original_price_usd) * 100)
      : 0;

  function handleUpgradeClick() {
    if (!user) {
      onOpenAuth();
      return;
    }
    onOpenBuyNow?.();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        {showDiscount && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-400/45 bg-gold-400/15 px-4 py-1.5 text-xs font-extrabold tracking-wide text-gold-300 shadow-gold">
            <Flame className="h-4 w-4 text-gold-400" />
            <span>
              {offer.offer_title} — {discountPct}% OFF
            </span>
          </div>
        )}

        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          {t.pricingTitlePrefix}{' '}
          <span className="gold-gradient-text">{t.pricingTitleAccent}</span>{' '}
          {t.pricingTitleSuffix}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {t.pricingSubtitle}
        </p>

        {/* LIVE DIGITAL COUNTDOWN CLOCK (if Admin set offer duration hours) */}
        {showDiscount && countdown && !countdown.expired && (
          <div className="mx-auto mt-6 inline-flex flex-col items-center rounded-2xl border border-rose-400/40 bg-gradient-to-r from-rose-500/10 via-obsidian-900/95 to-gold-400/10 px-5 py-4 shadow-gold">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-300">
              <Clock className="h-3.5 w-3.5 animate-pulse" />
              <span>{offer.offer_title} Ends In</span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {countdown.days > 0 && (
                <>
                  <div className="flex min-w-[54px] flex-col items-center rounded-xl border border-white/15 bg-obsidian-950 px-2.5 py-2 sm:min-w-[64px]">
                    <span className="font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                      {String(countdown.days).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                      Days
                    </span>
                  </div>
                  <span className="font-display text-xl font-extrabold text-gold-400">
                    :
                  </span>
                </>
              )}

              <div className="flex min-w-[54px] flex-col items-center rounded-xl border border-white/15 bg-obsidian-950 px-2.5 py-2 sm:min-w-[64px]">
                <span className="font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  {String(countdown.hours).padStart(2, '0')}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                  Hours
                </span>
              </div>

              <span className="font-display text-xl font-extrabold text-gold-400">
                :
              </span>

              <div className="flex min-w-[54px] flex-col items-center rounded-xl border border-white/15 bg-obsidian-950 px-2.5 py-2 sm:min-w-[64px]">
                <span className="font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                  {String(countdown.minutes).padStart(2, '0')}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                  Min
                </span>
              </div>

              <span className="font-display text-xl font-extrabold text-gold-400">
                :
              </span>

              <div className="flex min-w-[54px] flex-col items-center rounded-xl border border-gold-400/50 bg-obsidian-950 px-2.5 py-2 shadow-gold sm:min-w-[64px]">
                <span className="gold-gradient-text font-display text-2xl font-extrabold tabular-nums sm:text-3xl">
                  {String(countdown.seconds).padStart(2, '0')}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-gold-300">
                  Sec
                </span>
              </div>
            </div>
          </div>
        )}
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

        {/* Plan 2: Ultimate VIP Lifetime Plan */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-gold-400/60 bg-gradient-to-b from-obsidian-800/95 via-obsidian-900/95 to-obsidian-950 p-6 shadow-gold sm:p-8 lg:col-span-7">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gold-600/20 blur-3xl" />

          <div className="relative">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-gold">
                <Crown className="h-3.5 w-3.5" />
                {t.vipPlanBadge}
              </span>

              {showDiscount && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                  <Gift className="h-3.5 w-3.5" />
                  {offer.offer_title} ({discountPct}% OFF)
                </span>
              )}
            </div>

            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              {t.vipPlanTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">{t.vipPlanDesc}</p>

            {/* Dynamic Price Box */}
            <div className="my-6 rounded-2xl border border-gold-400/30 bg-obsidian-950/80 p-5">
              <div className="flex flex-wrap items-end gap-3">
                {showDiscount && (
                  <span className="font-display text-2xl font-bold text-slate-500 line-through decoration-rose-500 decoration-2 sm:text-3xl">
                    ${offer.original_price_usd}
                  </span>
                )}
                <span className="gold-gradient-text font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
                  ${activePrice}
                </span>
                <div className="pb-1">
                  {showDiscount && (
                    <span className="inline-block rounded-lg bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                      SAVE ${savedAmount} ({discountPct}% OFF)
                    </span>
                  )}
                  <p className="mt-1 text-xs font-semibold text-slate-300">
                    {t.oneTimeLifetime}
                  </p>
                </div>
              </div>

              {showDiscount && offer.offer_reason && (
                <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-200">
                  <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>{offer.offer_reason}</span>
                </div>
              )}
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
                <span>
                  {user
                    ? `Buy Lifetime VIP Now — Only $${activePrice}`
                    : `Login with Telegram to Claim $${activePrice} Deal`}
                </span>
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

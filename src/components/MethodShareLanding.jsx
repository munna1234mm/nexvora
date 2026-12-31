import React from 'react';
import {
  Crown,
  Lock,
  PlayCircle,
  CheckCircle2,
  Send,
  Flame,
  ArrowLeft,
  Sparkles,
  Calendar,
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
    return '';
  }
}

export default function MethodShareLanding({
  method,
  user,
  onOpenAuth,
  onOpenBuyNow,
  onOpenPricing,
  onBackToVault,
  t,
}) {
  if (!method) return null;

  const isFree = method.access_tier === 'free';
  const hasVideo = Boolean(method.has_video || method.video_url);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <button
        onClick={onBackToVault}
        className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-gold-300 sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.backToVault}</span>
      </button>

      {/* High-Converting VIP Method Teaser Card */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-gold-400/50 bg-gradient-to-br from-obsidian-900/95 via-obsidian-850/95 to-obsidian-950 p-6 shadow-gold sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-gold-600/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600" />

        {/* Badges */}
        <div className="relative mb-4 flex flex-wrap items-center gap-2">
          {isFree ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-1 text-xs font-extrabold tracking-wide text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              FREE PLAN METHOD
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-gold">
              <Crown className="h-3.5 w-3.5" />
              VIP EXCLUSIVE METHOD
            </span>
          )}

          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
            {method.category || 'General'}
          </span>

          {hasVideo && (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/40 bg-gold-400/15 px-3 py-1 text-xs font-bold text-gold-200">
              <PlayCircle className="h-3.5 w-3.5" />
              HD VIDEO INCLUDED
            </span>
          )}

          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            TESTED & WORKING
          </span>

          {method.created_at && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(method.created_at)}
            </span>
          )}
        </div>

        {/* MASSIVE METHOD TITLE */}
        <h1 className="relative font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          {method.title}
        </h1>

        {method.summary && (
          <p className="relative mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            {method.summary}
          </p>
        )}

        {/* Blurred Locked Preview Box */}
        <div className="relative mt-7 overflow-hidden rounded-2xl border border-gold-400/30 bg-obsidian-950/90 p-6 sm:p-8">
          <div className="pointer-events-none select-none space-y-3 blur-[6px] opacity-35">
            <div className="h-4 w-5/6 rounded bg-slate-400/40" />
            <div className="h-4 w-full rounded bg-slate-400/35" />
            <div className="h-4 w-4/5 rounded bg-slate-400/30" />
            <div className="h-4 w-2/3 rounded bg-slate-400/30" />
            <div className="h-4 w-3/4 rounded bg-slate-400/25" />
          </div>

          <div className="absolute inset-0 flex flex-col items-center justify-center bg-obsidian-950/55 px-4 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-400/50 bg-gold-400/20 text-gold-300 shadow-gold">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-white sm:text-xl">
              {isFree
                ? 'Login with Telegram to Unlock This Free Method'
                : 'Unlock Full Step-by-Step Guide & Video'}
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-300 sm:text-sm">
              {isFree ? (
                <>
                  This method is{' '}
                  <span className="font-extrabold text-emerald-300">
                    100% FREE
                  </span>{' '}
                  for registered members! Sign in with Telegram in one click to
                  view the full guide immediately.
                </>
              ) : (
                <>
                  Join{' '}
                  <span className="font-bold text-gold-300">Nexvora VIP</span>{' '}
                  with a one-time payment of{' '}
                  <span className="text-slate-400 line-through">$40</span>{' '}
                  <span className="font-extrabold text-gold-300">$20</span> for
                  100% Lifetime Access to this method and every future VIP drop!
                </>
              )}
            </p>
          </div>
        </div>

        {/* Direct Conversion Action Buttons */}
        <div className="relative mt-7 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {!user ? (
              <>
                <button
                  onClick={onOpenAuth}
                  className="gold-btn flex items-center justify-center gap-2 rounded-xl py-4 text-sm font-extrabold shadow-gold sm:text-base"
                >
                  <Send className="h-5 w-5" />
                  <span>Login with Telegram to Unlock</span>
                </button>
                <button
                  onClick={onOpenPricing}
                  className="flex items-center justify-center gap-2 rounded-xl border border-gold-400/40 bg-gold-400/10 py-4 text-sm font-bold text-gold-200 transition hover:bg-gold-400/20"
                >
                  <Flame className="h-4 w-4 text-gold-400" />
                  <span>See $20 Lifetime Deal (50% OFF)</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onOpenBuyNow}
                  className="gold-btn flex items-center justify-center gap-2 rounded-xl py-4 text-sm font-extrabold shadow-gold sm:text-base"
                >
                  <Crown className="h-5 w-5" />
                  <span>Buy Lifetime VIP Now — Only $20</span>
                </button>
                <button
                  onClick={onOpenPricing}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-4 text-sm font-bold text-white transition hover:border-gold-400/40 hover:bg-white/10"
                >
                  <Sparkles className="h-4 w-4 text-gold-400" />
                  <span>Compare Free vs VIP Plan</span>
                </button>
              </>
            )}
          </div>

          <div className="grid gap-2.5 rounded-2xl border border-white/10 bg-obsidian-900/70 p-4 text-xs text-slate-300 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
              <span>100% Lifetime Access (Pay Once)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Instant Binance Auto-Verification</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Private VIP Telegram Group Included</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

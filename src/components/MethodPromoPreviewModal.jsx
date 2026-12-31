import React, { useState } from 'react';
import {
  X,
  Crown,
  PlayCircle,
  Lock,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  Camera,
  Flame,
  ShieldCheck,
} from 'lucide-react';

export default function MethodPromoPreviewModal({ method, onClose }) {
  const [copiedCaption, setCopiedCaption] = useState(false);

  if (!method) return null;

  const isFree = method.access_tier === 'free';
  const hasVideo = Boolean(method.has_video || method.video_url);

  function handleCopyTelegramPost() {
    const shareLink = method.id
      ? `${window.location.origin}/method/${method.id}`
      : window.location.origin;
    const caption =
      `🔥 NEW ${isFree ? 'FREE' : 'VIP'} METHOD DROPPED ON NEXVORA VIP! 👑\n\n` +
      `📌 ${method.title}\n` +
      (method.summary ? `\n✨ ${method.summary}\n` : '') +
      (hasVideo ? `\n🎬 Includes Exclusive HD Video Walkthrough!\n` : '') +
      `\n✅ Tested & 100% Working\n` +
      (isFree
        ? `🎁 Available Now on our Free Plan!\n`
        : `💎 Unlock Full Access + Lifetime VIP for Only $20 (50% OFF — Limited Deal!)\n`) +
      `\n🔗 Open Method Here:\n${shareLink}`;

    navigator.clipboard?.writeText(caption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2200);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/90 p-3 backdrop-blur-md sm:p-6">
      <div className="relative my-auto w-full max-w-2xl space-y-4">
        {/* Top Admin Toolbar (outside the screenshot card) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-obsidian-900/90 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-gold-300">
            <Camera className="h-4 w-4" />
            <span>Telegram Channel Screenshot Preview</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyTelegramPost}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400/35 bg-gold-400/15 px-3 py-1.5 font-bold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950"
            >
              {copiedCaption ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Caption Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Channel Post Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ======================================================
            SCREENSHOT-READY PROMO SHOWCASE CARD
            ====================================================== */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-gold-400/60 bg-gradient-to-br from-[#060c1f] via-[#09122b] to-[#040712] p-6 shadow-[0_0_60px_-10px_rgba(56,189,248,0.45)] sm:p-10">
          {/* Ambient Neon Glows */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-400/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-gold-600/25 blur-3xl" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600" />

          {/* Brand Header inside Screenshot */}
          <div className="relative mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 overflow-hidden rounded-2xl border border-gold-400/50 bg-obsidian-950 shadow-gold">
                <img
                  src="/nexvora-logo.jpg"
                  alt="Nexvora VIP"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="gold-gradient-text font-display text-lg font-extrabold tracking-wider">
                    NEXVORA
                  </span>
                  <span className="rounded-md bg-gradient-to-r from-gold-400 to-gold-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    VIP
                  </span>
                </div>
                <p className="text-[11px] font-semibold tracking-wide text-slate-400">
                  OFFICIAL METHOD DROP
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/45 bg-rose-500/20 px-3 py-1 text-xs font-extrabold tracking-wide text-rose-200">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              NEW RELEASE
            </span>
          </div>

          {/* Badges */}
          <div className="relative mb-4 flex flex-wrap items-center gap-2">
            {isFree ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                FREE PLAN METHOD
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-gold">
                <Crown className="h-3.5 w-3.5" />
                VIP EXCLUSIVE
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
          </div>

          {/* HUGE, ULTRA-BOLD ATTRACTIVE TITLE FOR SCREENSHOTS */}
          <h2 className="relative font-display text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_2px_18px_rgba(56,189,248,0.28)] sm:text-4xl">
            {method.title}
          </h2>

          {method.summary && (
            <p className="relative mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {method.summary}
            </p>
          )}

          {/* Locked / Blurred Teaser Box (Protects secret steps in public channel screenshots!) */}
          <div className="relative mt-6 overflow-hidden rounded-2xl border border-gold-400/30 bg-obsidian-950/85 p-5">
            <div className="pointer-events-none select-none space-y-2.5 blur-[5px] opacity-40">
              <div className="h-3.5 w-5/6 rounded bg-slate-400/40" />
              <div className="h-3.5 w-full rounded bg-slate-400/35" />
              <div className="h-3.5 w-4/5 rounded bg-slate-400/30" />
              <div className="h-3.5 w-3/4 rounded bg-slate-400/25" />
            </div>

            <div className="absolute inset-0 flex flex-col items-center justify-center bg-obsidian-950/50 px-4 text-center">
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl border border-gold-400/50 bg-gold-400/20 text-gold-300 shadow-gold">
                <Lock className="h-5 w-5" />
              </div>
              <p className="text-sm font-extrabold text-white sm:text-base">
                {isFree
                  ? 'Full Step-by-Step Guide Unlocked Inside Nexvora'
                  : 'Complete Step-by-Step Guide & Video Inside VIP Vault'}
              </p>
              <p className="mt-0.5 text-xs text-gold-300">
                {isFree
                  ? 'Login with Telegram for instant free access'
                  : 'Pay Once ($20 Lifetime) • Instant Telegram Access'}
              </p>
            </div>
          </div>

          {/* Footer Bar inside Screenshot */}
          <div className="relative mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs">
            <div className="inline-flex items-center gap-1.5 font-bold text-gold-300">
              <Sparkles className="h-4 w-4" />
              <span>Nexvora VIP Vault • Instant Access</span>
            </div>
            {!isFree && (
              <div className="flex items-center gap-2">
                <span className="text-slate-500 line-through">$40</span>
                <span className="rounded-lg bg-gold-400 px-2.5 py-1 font-display font-extrabold text-obsidian-950">
                  ONLY $20 LIFETIME
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

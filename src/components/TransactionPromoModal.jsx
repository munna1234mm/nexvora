import React, { useState } from 'react';
import {
  X,
  Crown,
  CheckCircle2,
  Camera,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { NetworkIcon, UsdtLogo } from './CryptoIcons';

function maskStr(str) {
  if (!str) return '';
  if (str.length <= 4) return str[0] + '***';
  return str.slice(0, 2) + '***' + str.slice(-2);
}

function shortTx(txid) {
  if (!txid) return '';
  if (txid.length <= 16) return txid;
  return `${txid.slice(0, 8)}••••••${txid.slice(-6)}`;
}

export default function TransactionPromoModal({ transaction, onClose }) {
  const [privacyMode, setPrivacyMode] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  if (!transaction) return null;

  const displayName = privacyMode
    ? maskStr(transaction.full_name || 'VIP Member')
    : transaction.full_name || 'VIP Member';

  const displayUsername = transaction.telegram_username
    ? `@${privacyMode ? maskStr(transaction.telegram_username) : transaction.telegram_username}`
    : '';

  const initials = (transaction.full_name || 'V').slice(0, 2).toUpperCase();

  function handleCopyPost() {
    const text =
      `🎉 NEW VIP MEMBER JUST JOINED NEXVORA VIP! 👑\n\n` +
      `👤 Member: ${displayName}${displayUsername ? ` (${displayUsername})` : ''}\n` +
      `💎 Plan: Lifetime VIP Access\n` +
      `✅ Payment Verified: $${transaction.amount} ${transaction.coin || 'USDT'} (${transaction.network})\n` +
      `⚡ Activated Instantly via Auto-Verification!\n\n` +
      `🔥 Don't miss the Limited-Time Deal — Unlock All Paid Methods & HD Videos Forever:\n` +
      `🔗 ${window.location.origin}/pricing`;

    navigator.clipboard?.writeText(text);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2200);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/90 p-3 backdrop-blur-md sm:p-6">
      <div className="relative my-auto w-full max-w-xl space-y-4">
        {/* Admin Toolbar (outside screenshot frame) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-obsidian-900/90 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-gold-300">
            <Camera className="h-4 w-4" />
            <span>New VIP Member Proof Card</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPrivacyMode((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 font-semibold text-slate-300 hover:text-white"
            >
              {privacyMode ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show Full Name</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide Name</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyPost}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400/35 bg-gold-400/15 px-3 py-1.5 font-bold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950"
            >
              {copiedCaption ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Post Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ============================================================
            SCREENSHOT-READY NEW VIP MEMBER & PAYMENT PROOF CARD
           ============================================================ */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-gold-400/60 bg-gradient-to-br from-[#050b1d] via-[#09132e] to-[#040712] p-6 shadow-[0_0_60px_-10px_rgba(56,189,248,0.45)] sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gold-400/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-gold-400 to-gold-600" />

          {/* Brand Top Row */}
          <div className="relative mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-11 w-11 overflow-hidden rounded-xl border border-gold-400/50 bg-obsidian-950 shadow-gold">
                <img
                  src="/nexvora-logo.jpg"
                  alt="Nexvora VIP"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="gold-gradient-text font-display text-base font-extrabold tracking-wider">
                    NEXVORA
                  </span>
                  <span className="rounded bg-gradient-to-r from-gold-400 to-gold-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                    VIP
                  </span>
                </div>
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  VERIFIED VIP SUBSCRIPTION
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              PAYMENT VERIFIED
            </span>
          </div>

          {/* Center Member Spotlight */}
          <div className="relative rounded-2xl border border-white/10 bg-obsidian-950/80 p-5 text-center">
            <div className="mx-auto mb-3 relative inline-block">
              {transaction.avatar_url && !imgErr ? (
                <img
                  src={transaction.avatar_url}
                  alt={displayName}
                  onError={() => setImgErr(true)}
                  className="h-20 w-20 rounded-full border-2 border-gold-400 object-cover shadow-gold"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-gold-400 bg-gradient-to-br from-gold-400/30 to-gold-600/40 font-display text-2xl font-extrabold text-gold-200 shadow-gold">
                  {initials}
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-r from-gold-400 to-gold-600 text-white ring-2 ring-obsidian-950">
                <Crown className="h-4 w-4" />
              </div>
            </div>

            <p className="text-xs font-extrabold uppercase tracking-widest text-gold-300">
              🎉 Welcome New Lifetime VIP Member
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {displayName}
            </h2>
            {displayUsername && (
              <p className="mt-0.5 font-mono text-sm font-semibold text-gold-300">
                {displayUsername}
              </p>
            )}

            {/* Paid Amount & Network Box */}
            <div className="mt-5 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/80">
                  Amount Paid
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <UsdtLogo className="h-5 w-5" />
                  <span className="font-display text-xl font-extrabold text-emerald-300">
                    ${transaction.amount} USDT
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-gold-400/30 bg-gold-400/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold-300/80">
                  Network & Plan
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <NetworkIcon network={transaction.network} className="h-5 w-5" />
                  <span className="font-display text-sm font-extrabold text-white">
                    {transaction.network} • VIP
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-obsidian-900/90 px-3.5 py-2 text-[11px] text-slate-400">
              <span className="font-mono">TxID: {shortTx(transaction.txid)}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(transaction.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>

          {/* Footer CTA inside Proof Card */}
          <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs">
            <div className="inline-flex items-center gap-1.5 font-bold text-gold-300">
              <Sparkles className="h-4 w-4" />
              <span>Instant Auto-Activated • Nexvora VIP</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-gold-400 px-2.5 py-1 font-display text-[11px] font-extrabold text-obsidian-950">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% VERIFIED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

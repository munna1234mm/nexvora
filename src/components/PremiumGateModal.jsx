import React from 'react';
import { X, Lock, Crown, Sparkles, Send, CheckCircle2 } from 'lucide-react';

export default function PremiumGateModal({
  method,
  user,
  onClose,
  onOpenAuth,
  onOpenPricing,
  t,
}) {
  if (!method) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="glass-panel relative w-full max-w-lg overflow-hidden rounded-2xl border border-gold-400/30 p-6 shadow-gold sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gold-400/15 blur-2xl" />

        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-semibold text-gold-300">
          <Lock className="h-3.5 w-3.5" />
          <span>{t.gateBadge}</span>
        </div>

        <h3 className="text-xl font-bold leading-snug text-white">
          {method.title}
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          {t.gateDesc}
        </p>

        <div className="my-5 space-y-2.5 rounded-xl border border-white/10 bg-obsidian-900/80 p-4 text-sm text-slate-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
            <span>{t.gatePerk1}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
            <span>{t.gatePerk2}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
            <span>{t.gatePerk3}</span>
          </div>
        </div>

        {!user ? (
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="gold-btn flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm"
            >
              <Send className="h-4 w-4" />
              <span>{t.loginTelegram}</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
            >
              {t.close}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-gold-400/25 bg-gold-400/10 px-4 py-3 text-xs text-gold-200">
              <Sparkles className="h-4 w-4 shrink-0 text-gold-400" />
              <span>{t.gateDealNote}</span>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                onClick={() => {
                  onClose();
                  onOpenPricing?.();
                }}
                className="gold-btn flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm shadow-gold"
              >
                <Crown className="h-4 w-4" />
                <span>{t.gateUpgradeBtn}</span>
              </button>
              <button
                onClick={onClose}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

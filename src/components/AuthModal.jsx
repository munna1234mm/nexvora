import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Send,
  Loader2,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  startTelegramLogin,
  checkTelegramLoginStatus,
  setAuthToken,
} from '../lib/api';

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile|Telegram/i.test(navigator.userAgent);
}

export default function AuthModal({ isOpen, onClose, onSuccess, t }) {
  const [step, setStep] = useState('preparing'); // 'preparing' | 'ready' | 'waiting' | 'success'
  const [session, setSession] = useState(null); // { code, botUsername, telegramUrl, tgDeepLink }
  const [error, setError] = useState('');
  const pollRef = useRef(null);
  const codeRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const checkStatusOnce = useCallback(async () => {
    const code = codeRef.current;
    if (!code) return;
    try {
      const statusRes = await checkTelegramLoginStatus(code);
      if (statusRes.status === 'approved' && statusRes.token) {
        stopPolling();
        setAuthToken(statusRes.token);
        setStep('success');
        setTimeout(() => {
          onSuccess?.(statusRes.user);
          onClose();
        }, 700);
      } else if (statusRes.status === 'expired') {
        stopPolling();
        setSession(null);
        codeRef.current = null;
        setStep('ready');
        setError('Login session expired. Please tap Login with Telegram again.');
      }
    } catch {
      // ignore transient errors while polling
    }
  }, [onClose, onSuccess, stopPolling]);

  const prepareSession = useCallback(async () => {
    setError('');
    setStep('preparing');
    stopPolling();
    try {
      const data = await startTelegramLogin();
      const tgDeepLink =
        data.tgDeepLink ||
        `tg://resolve?domain=${data.botUsername}&start=login_${data.code}`;
      const prepared = { ...data, tgDeepLink };
      setSession(prepared);
      codeRef.current = data.code;
      setStep('ready');

      // Start polling immediately so the moment user taps START in Telegram, it logs in
      pollRef.current = setInterval(checkStatusOnce, 2000);
    } catch (err) {
      setStep('ready');
      setError(err.message || 'Failed to prepare Telegram login.');
    }
  }, [checkStatusOnce, stopPolling]);

  // Pre-generate login session immediately when modal opens so clicking the button
  // is a direct synchronous navigation (never blocked by mobile popup blockers!)
  useEffect(() => {
    if (isOpen) {
      prepareSession();
    } else {
      stopPolling();
      setSession(null);
      codeRef.current = null;
      setError('');
    }
    return () => stopPolling();
  }, [isOpen, prepareSession, stopPolling]);

  // Immediately re-check login status the instant user returns from Telegram app
  useEffect(() => {
    if (!isOpen) return;
    const handleReturn = () => {
      if (document.visibilityState === 'visible') {
        checkStatusOnce();
      }
    };
    window.addEventListener('focus', checkStatusOnce);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      window.removeEventListener('focus', checkStatusOnce);
      document.removeEventListener('visibilitychange', handleReturn);
    };
  }, [isOpen, checkStatusOnce]);

  if (!isOpen) return null;

  const mobile = isMobileDevice();

  function handleOpenTelegramClick(e) {
    if (!session) {
      e.preventDefault();
      prepareSession();
      return;
    }
    setStep('waiting');
    if (mobile) {
      // On mobile / Telegram in-app browser, trigger native tg:// deep-link directly
      // so the bot opens with START button even if user never chatted with the bot before.
      e.preventDefault();
      window.location.href = session.tgDeepLink;
      // Fallback to https://t.me/... if native scheme didn't hand off within 1.2s
      setTimeout(() => {
        if (document.visibilityState === 'visible') {
          window.location.href = session.telegramUrl;
        }
      }, 1200);
    }
    // On desktop, the <a> href={session.telegramUrl} target="_blank" opens natively without popup blocking!
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="glass-panel relative w-full max-w-md rounded-2xl p-6 shadow-card sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 h-16 w-16 overflow-hidden rounded-2xl border border-gold-400/40 bg-obsidian-950 shadow-gold">
            <img
              src="/nexvora-logo.jpg"
              alt="Nexvora VIP"
              className="h-full w-full object-cover"
            />
          </div>
          <h2 className="text-xl font-bold text-white">{t.authTitle}</h2>
          <p className="mt-1.5 text-sm text-slate-400">{t.authSubtitle}</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {step === 'success' ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-emerald-400" />
            <p className="text-base font-bold text-emerald-300">
              {t.authSuccessTitle}
            </p>
            <p className="mt-1 text-xs text-slate-300">{t.authSuccessDesc}</p>
          </div>
        ) : step === 'waiting' && session ? (
          <div className="space-y-3.5">
            <div className="rounded-2xl border border-gold-400/30 bg-obsidian-900/90 p-5 text-center">
              <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-gold-400" />
              <p className="text-sm font-bold text-white">
                {t.authWaitingTitle}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {t.authWaitingDesc}
              </p>
              <p className="mt-2 font-mono text-xs font-bold text-gold-300">
                @{session.botUsername}
              </p>
            </div>

            {/* Direct Native Telegram App Deep Link */}
            <a
              href={session.tgDeepLink}
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm shadow-gold"
            >
              <Smartphone className="h-4 w-4" />
              <span>Open Telegram App (@{session.botUsername})</span>
            </a>

            {/* Direct HTTPS t.me Link */}
            <a
              href={session.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold-400/35 bg-gold-400/10 py-3 text-xs font-bold text-gold-200 transition hover:bg-gold-400/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t.authFallbackBtn}</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-white/10 py-2.5 text-xs font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              {t.cancel}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {step === 'preparing' ? (
              <button
                type="button"
                disabled
                className="gold-btn flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm opacity-75"
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Preparing Telegram Login...</span>
              </button>
            ) : (
              <a
                href={session ? (mobile ? session.tgDeepLink : session.telegramUrl) : '#'}
                target={mobile ? undefined : '_blank'}
                rel={mobile ? undefined : 'noopener noreferrer'}
                onClick={handleOpenTelegramClick}
                className="gold-btn flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm shadow-gold"
              >
                <Send className="h-4 w-4" />
                <span>{t.loginTelegram}</span>
              </a>
            )}

            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              <span>{t.authAutoHint}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

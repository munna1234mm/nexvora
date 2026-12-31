import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Send,
  Loader2,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Copy,
  Check,
} from 'lucide-react';
import {
  startTelegramLogin,
  checkTelegramLoginStatus,
  setAuthToken,
} from '../lib/api';

export const PENDING_LOGIN_KEY = 'nexvora_pending_login_code';

export default function AuthModal({ isOpen, onClose, onSuccess, t }) {
  const [step, setStep] = useState('preparing'); // 'preparing' | 'ready' | 'waiting' | 'success'
  const [session, setSession] = useState(null); // { code, botUsername, telegramUrl }
  const [error, setError] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const pollRef = useRef(null);
  const codeRef = useRef(null);
  const initializedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onCloseRef.current = onClose;
    onSuccessRef.current = onSuccess;
  }, [onClose, onSuccess]);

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
        codeRef.current = null;
        try {
          localStorage.removeItem(PENDING_LOGIN_KEY);
        } catch {}
        setAuthToken(statusRes.token);
        setStep('success');
        setTimeout(() => {
          onSuccessRef.current?.(statusRes.user);
          onCloseRef.current?.();
        }, 650);
      } else if (statusRes.status === 'expired') {
        stopPolling();
        try {
          localStorage.removeItem(PENDING_LOGIN_KEY);
        } catch {}
        setSession(null);
        codeRef.current = null;
        initializedRef.current = false;
        setStep('ready');
        setError('Login session expired. Please tap Login with Telegram again.');
      }
    } catch {
      // retry silently
    }
  }, [stopPolling]);

  const prepareSession = useCallback(async () => {
    setError('');
    setStep('preparing');
    stopPolling();
    try {
      const data = await startTelegramLogin();
      setSession(data);
      codeRef.current = data.code;
      try {
        localStorage.setItem(PENDING_LOGIN_KEY, data.code);
      } catch {}
      setStep('ready');
      pollRef.current = setInterval(checkStatusOnce, 2000);
    } catch (err) {
      initializedRef.current = false;
      setStep('ready');
      setError(err.message || 'Failed to prepare Telegram login.');
    }
  }, [checkStatusOnce, stopPolling]);

  // Run prepareSession STRICTLY ONCE when modal opens (never reset on parent re-renders!)
  useEffect(() => {
    if (isOpen) {
      if (!initializedRef.current) {
        initializedRef.current = true;
        prepareSession();
      }
    } else {
      initializedRef.current = false;
      stopPolling();
      setSession(null);
      codeRef.current = null;
      setError('');
    }
  }, [isOpen, prepareSession, stopPolling]);

  // Cleanup interval on unmount
  useEffect(() => () => stopPolling(), [stopPolling]);

  // Immediately re-check login status when returning from Telegram app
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

  function handleCopyStartCmd() {
    if (!session?.code) return;
    navigator.clipboard?.writeText(`/start login_${session.code}`);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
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

            <a
              href={session.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm shadow-gold"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open @{session.botUsername} in Telegram</span>
            </a>

            <button
              type="button"
              onClick={handleCopyStartCmd}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-white"
            >
              {copiedCmd ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">
                    Copied! Paste in @{session.botUsername}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Login Code (Manual Fallback)</span>
                </>
              )}
            </button>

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
            {step === 'preparing' || !session ? (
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
                href={session.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setStep('waiting')}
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

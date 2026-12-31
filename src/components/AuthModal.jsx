import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Loader2, ExternalLink, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  startTelegramLogin,
  checkTelegramLoginStatus,
  setAuthToken,
} from '../lib/api';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const [step, setStep] = useState('idle'); // 'idle' | 'starting' | 'waiting' | 'success'
  const [telegramUrl, setTelegramUrl] = useState('');
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      stopPolling();
      setStep('idle');
      setTelegramUrl('');
      setError('');
    }
    return () => stopPolling();
  }, [isOpen]);

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  if (!isOpen) return null;

  async function handleStartTelegramLogin() {
    setError('');
    setStep('starting');
    stopPolling();

    try {
      const { code, telegramUrl: url } = await startTelegramLogin();
      setTelegramUrl(url);
      setStep('waiting');

      // Automatically open Telegram app / web
      window.open(url, '_blank', 'noopener,noreferrer');

      // Poll every 2 seconds until user taps Start in Telegram
      pollRef.current = setInterval(async () => {
        try {
          const statusRes = await checkTelegramLoginStatus(code);
          if (statusRes.status === 'approved' && statusRes.token) {
            stopPolling();
            setAuthToken(statusRes.token);
            setStep('success');
            setTimeout(() => {
              onSuccess?.(statusRes.user);
              onClose();
            }, 800);
          } else if (statusRes.status === 'expired') {
            stopPolling();
            setStep('idle');
            setError('সেশনের মেয়াদ শেষ হয়ে গেছে। আবার Login with Telegram বাটনে ক্লিক করুন।');
          }
        } catch {
          // keep polling briefly on transient network hiccup
        }
      }, 2000);
    } catch (err) {
      setStep('idle');
      setError(err.message || 'টেলিগ্রাম লগইন শুরু করতে সমস্যা হয়েছে।');
    }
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
          <h2 className="text-xl font-bold text-white">
            Nexvora VIP — টেলিগ্রাম লগইন
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            কোনো পাসওয়ার্ড লাগবে না — এক ক্লিকে আপনার টেলিগ্রাম অ্যাকাউন্ট দিয়ে নিরাপদে লগইন করুন।
          </p>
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
              টেলিগ্রাম লগইন সফল হয়েছে!
            </p>
            <p className="mt-1 text-xs text-slate-300">
              আপনার Nexvora VIP অ্যাকাউন্টে প্রবেশ করা হচ্ছে...
            </p>
          </div>
        ) : step === 'waiting' ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-gold-400/30 bg-obsidian-900/90 p-5 text-center">
              <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-gold-400" />
              <p className="text-sm font-bold text-white">
                টেলিগ্রামে কনফার্মেশনের অপেক্ষায়...
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                টেলিগ্রাম অ্যাপ ওপেন হলে নিচের <span className="font-bold text-gold-300">START</span> বাটনে ট্যাপ করুন। সাথে সাথেই ওয়েবসাইটে অটোমেটিক লগইন হয়ে যাবে!
              </p>
            </div>

            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
            >
              <ExternalLink className="h-4 w-4" />
              <span>টেলিগ্রাম ওপেন না হলে এখানে ক্লিক করুন</span>
            </a>

            <button
              type="button"
              onClick={() => {
                stopPolling();
                setStep('idle');
              }}
              className="w-full rounded-xl border border-white/10 py-2.5 text-xs font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              বাতিল করুন
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={step === 'starting'}
              onClick={handleStartTelegramLogin}
              className="gold-btn flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm shadow-gold disabled:opacity-60"
            >
              {step === 'starting' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Login with Telegram</span>
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              <span>বাটনে ক্লিক করলে অটো টেলিগ্রাম ওপেন হবে</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

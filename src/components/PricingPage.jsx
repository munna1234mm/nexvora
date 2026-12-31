import React from 'react';
import {
  Crown,
  CheckCircle2,
  Sparkles,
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

const FREE_FEATURES = [
  'অ্যাডমিনের যুক্ত করা সব Free Plan মেথডে সম্পূর্ণ ফ্রি অ্যাক্সেস',
  'সব VIP মেথডের টাইটেল লিস্ট ও নতুন আপডেট প্রিভিউ',
  '১-ক্লিক টেলিগ্রাম লগইন ও নিরাপদ অ্যাকাউন্ট',
  'যেকোনো সময় এক ক্লিকে VIP লাইফটাইম প্ল্যানে আপগ্রেড করার সুবিধা',
];

const VIP_FEATURES = [
  {
    title: 'সব টেস্টেড ও ১০০% কার্যকরী পেইড মেথড আনলক',
    desc: 'অযথা সময় নষ্ট না করে একটি প্রাইভেট ভল্টেই সব প্রুভেন ও ওয়ার্কিং মেথড পান।',
  },
  {
    title: 'এক্সক্লুসিভ প্রাইভেট VIP টেলিগ্রাম গ্রুপ অ্যাক্সেস',
    desc: 'একটি অ্যাক্টিভ ও প্রাইভেট VIP কমিউনিটির সাথে যুক্ত হয়ে শিখুন ও একসাথে এগিয়ে যান।',
  },
  {
    title: 'নিয়মিত নতুন ট্রিকস, টুলস ও হিডেন আপডেট ড্রপ',
    desc: 'প্রতি সপ্তাহে নতুন ওয়ার্কিং মেথড, প্রিমিয়াম টুলস ও সিক্রেট আপডেট সবার আগে পান।',
  },
  {
    title: 'HD ভিডিও টিউটোরিয়াল ও ধাপে ধাপে প্র্যাকটিক্যাল গাইড',
    desc: 'প্রতিটি মেথডের পরিষ্কার ভিডিও ডেমো ও সহজ বাংলা/ইংরেজি গাইডলাইন।',
  },
  {
    title: '১০০% লাইফটাইম অ্যাক্সেস (Pay Once, Stay Forever)',
    desc: 'একবার মাত্র $20 পেমেন্ট করে আজীবনের জন্য সম্পূর্ণ অ্যাক্সেস ধরে রাখুন।',
  },
  {
    title: 'কোনো মাসিক সাবস্ক্রিপশন বা হিডেন চার্জ নেই',
    desc: 'Zero monthly fees, zero renewal tension, zero extra charges — কখনোই আর টাকা দিতে হবে না।',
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
        'VIP অ্যাক্টিভেশনের জন্য অনুগ্রহ করে আমাদের অফিশিয়াল টেলিগ্রাম অ্যাডমিনের সাথে যোগাযোগ করুন।'
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Top Hero Header */}
      <div className="mx-auto mb-12 max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-4 py-1.5 text-xs font-bold tracking-wide text-gold-300 shadow-gold">
          <Flame className="h-4 w-4 text-gold-400" />
          <span>CRAZY LIMITED-TIME DEAL — 50% OFF LIFETIME VIP</span>
        </div>

        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          আনলক করুন{' '}
          <span className="gold-gradient-text">Ultimate Nexvora VIP</span>{' '}
          অ্যাক্সেস
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          কাজ করে এমন মেথড খুঁজতে আর অযথা সময় নষ্ট করবেন না! একটি প্রাইভেট
          ভল্টে এবং আমাদের এক্সক্লুসিভ VIP টেলিগ্রাম গ্রুপে যুক্ত হয়ে আজই আপনার
          লেভেল আপগ্রেড করুন।
        </p>
      </div>

      {/* Two Plans Grid */}
      <div className="mx-auto grid max-w-5xl items-stretch gap-7 lg:grid-cols-12">
        {/* Plan 1: Free Plan */}
        <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 shadow-card sm:p-8 lg:col-span-5">
          <div>
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <LockOpen className="h-3.5 w-3.5" />
              <span>ফ্রি স্টার্টার প্ল্যান</span>
            </div>

            <h2 className="text-2xl font-extrabold text-white">Free Plan</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              শুরু করার জন্য দারুণ — ফ্রি প্ল্যানে যুক্ত করা সব পদ্ধতি সম্পূর্ণ
              বিনামূল্যে দেখুন।
            </p>

            <div className="my-6 flex items-baseline gap-2 border-y border-white/10 py-5">
              <span className="font-display text-4xl font-extrabold text-white">
                $0
              </span>
              <span className="text-sm text-slate-400">/ চিরতরে ফ্রি</span>
            </div>

            <div className="mb-4 rounded-xl border border-white/10 bg-obsidian-900/70 px-4 py-2.5 text-xs text-slate-300">
              বর্তমানে ফ্রি প্ল্যানে উপলব্ধ মেথড:{' '}
              <span className="font-bold text-emerald-300">
                {freeMethodCount} টি
              </span>
            </div>

            <ul className="space-y-3.5 text-sm text-slate-300">
              {FREE_FEATURES.map((feat, i) => (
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
              <span>ফ্রি মেথডগুলো দেখুন</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Plan 2: Ultimate VIP Lifetime Plan ($40 -> $20 Discount) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-gold-400/60 bg-gradient-to-b from-obsidian-800/95 via-obsidian-900/95 to-obsidian-950 p-6 shadow-gold sm:p-8 lg:col-span-7">
          {/* Ambient Glow */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gold-600/20 blur-3xl" />

          <div className="relative">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-gold">
                <Crown className="h-3.5 w-3.5" />
                ULTIMATE VIP LIFETIME
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                <Gift className="h-3.5 w-3.5" />
                ৫০% ডিসকাউন্ট অফার
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              VIP Lifetime Access
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              সব পেইড মেথড, এক্সক্লুসিভ ভিডিও টিউটোরিয়াল এবং প্রাইভেট VIP
              টেলিগ্রাম গ্রুপ — একবার পেমেন্টে আজীবনের জন্য!
            </p>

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
                    $20 সাশ্রয় (50% OFF)
                  </span>
                  <p className="mt-1 text-xs font-semibold text-slate-300">
                    একবার পেমেন্ট • আজীবন অ্যাক্সেস (Lifetime)
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-200">
                <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  সীমিত সময়ের স্পেশাল ডিল! খুব শীঘ্রই প্রাইস আবার $40 হয়ে যাবে।
                </span>
              </div>
            </div>

            <div className="mb-4 flex items-center justify-between rounded-xl border border-gold-400/20 bg-gold-400/10 px-4 py-2.5 text-xs text-gold-200">
              <span>মোট এক্সক্লুসিভ VIP মেথড ভল্ট:</span>
              <span className="font-extrabold text-white">
                {vipMethodCount}+ প্রিমিয়াম মেথড + নিয়মিত নতুন ড্রপ
              </span>
            </div>

            <ul className="space-y-3.5">
              {VIP_FEATURES.map((item, idx) => (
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
                <span>আপনার VIP Lifetime অ্যাক্সেস সক্রিয় আছে — ভল্টে যান</span>
              </button>
            ) : (
              <button
                onClick={handleUpgradeClick}
                className="gold-btn flex w-full items-center justify-center gap-2.5 rounded-xl py-4 text-base shadow-gold"
              >
                <Send className="h-5 w-5" />
                <span>
                  {user
                    ? 'মাত্র $20 দিয়ে এখনই VIP আনলক করুন'
                    : 'Login with Telegram করে $20 ডিল নিন'}
                </span>
              </button>
            )}
            <p className="text-center text-xs text-slate-400">
              🔒 ইনস্ট্যান্ট টেলিগ্রাম ভেরিফিকেশন • কোনো মাসিক চার্জ বা হিডেন ফি নেই
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Trust Highlights */}
      <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5 text-center">
          <InfinityIcon className="mx-auto mb-2.5 h-7 w-7 text-gold-400" />
          <h3 className="text-sm font-bold text-white">১০০% লাইফটাইম অ্যাক্সেস</h3>
          <p className="mt-1 text-xs text-slate-400">
            একবার $20 পেমেন্ট করলে আর কখনো মাসিক বা বার্ষিক ফি দিতে হবে না।
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center">
          <ShieldCheck className="mx-auto mb-2.5 h-7 w-7 text-gold-400" />
          <h3 className="text-sm font-bold text-white">টেস্টেড ও প্রুভেন মেথড</h3>
          <p className="mt-1 text-xs text-slate-400">
            প্রতিটি মেথড যাচাই করা এবং ভিডিও ও বিস্তারিত গাইডসহ সাজানো।
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center">
          <Users className="mx-auto mb-2.5 h-7 w-7 text-gold-400" />
          <h3 className="text-sm font-bold text-white">প্রাইভেট VIP টেলিগ্রাম গ্রুপ</h3>
          <p className="mt-1 text-xs text-slate-400">
            অ্যাক্টিভ কমিউনিটি, নতুন টুলস ও হিডেন আপডেট সরাসরি টেলিগ্রামে।
          </p>
        </div>
      </div>
    </div>
  );
}

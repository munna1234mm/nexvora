import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Crown,
  PlayCircle,
  Copy,
  Check,
  Loader2,
  BookOpen,
} from 'lucide-react';

function getEmbedUrl(url) {
  if (!url) return null;
  try {
    const ytMatch = url.match(
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/
    );
    if (ytMatch) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
  } catch {
    return null;
  }
  return null;
}

function formatDate(dateString) {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleDateString('bn-BD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return new Date(dateString).toLocaleDateString();
  }
}

export default function MethodDetail({ method, loading, onBack }) {
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-slate-400">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-gold-400" />
        <p className="text-sm">মেথডের বিস্তারিত লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!method) return null;

  const embedUrl = getEmbedUrl(method.video_url);

  function handleCopy() {
    if (!method.content) return;
    navigator.clipboard?.writeText(`${method.title}\n\n${method.content}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <button
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-gold-400/40 hover:text-gold-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>সব মেথডের তালিকায় ফিরে যান</span>
      </button>

      <div className="glass-panel overflow-hidden rounded-3xl shadow-card">
        {/* Header */}
        <div className="border-b border-white/10 p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            {method.access_tier === 'free' ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-300">
                FREE প্ল্যান মেথড
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/30 bg-gold-400/15 px-3 py-1 text-xs font-bold text-gold-300">
                <Crown className="h-3.5 w-3.5" />
                VIP মেথড
              </span>
            )}
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
              {method.category || 'সাধারণ'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(method.created_at)}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold leading-snug text-white sm:text-3xl">
            {method.title}
          </h1>

          {method.summary && (
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {method.summary}
            </p>
          )}
        </div>

        {/* Video Section */}
        {method.video_url && (
          <div className="border-b border-white/10 bg-obsidian-950/70 p-6 sm:p-8">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-gold-300">
              <PlayCircle className="h-4 w-4" />
              <span>ভিডিও টিউটোরিয়াল</span>
            </div>

            {embedUrl ? (
              <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
                <iframe
                  src={embedUrl}
                  title={method.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
                <video
                  src={method.video_url}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[520px] w-full bg-black"
                >
                  আপনার ব্রাউজার এই ভিডিওটি সাপোর্ট করে না।
                </video>
              </div>
            )}
          </div>
        )}

        {/* Detailed Method Body */}
        <div className="p-6 sm:p-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <BookOpen className="h-4 w-4 text-gold-400" />
              <span>পদ্ধতির সম্পূর্ণ বিস্তারিত</span>
            </div>

            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-obsidian-850 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-gold-400/40 hover:text-gold-300"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>কপি করুন</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-2xl border border-white/5 bg-obsidian-950/60 p-5 text-[15px] leading-8 text-slate-200 whitespace-pre-line sm:p-6">
            {method.content}
          </div>
        </div>
      </div>
    </article>
  );
}

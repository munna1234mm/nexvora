import React, { useEffect, useState } from 'react';
import {
  PlusCircle,
  Upload,
  Trash2,
  Edit3,
  Eye,
  Film,
  Users,
  FileText,
  Crown,
  Loader2,
  CheckCircle2,
  X,
  Link as LinkIcon,
} from 'lucide-react';
import {
  createMethodApi,
  updateMethodApi,
  deleteMethodApi,
  uploadVideoFile,
  fetchAdminUsers,
  toggleUserPremiumApi,
  fetchMethodById,
} from '../lib/api';

const CATEGORIES = [
  'মার্কেটিং',
  'অটোমেশন',
  'বিজনেস',
  'টেক ও AI',
  'সিক্রেট টিপস',
  'সাধারণ',
];

const EMPTY_FORM = {
  title: '',
  category: 'মার্কেটিং',
  access_tier: 'vip',
  summary: '',
  content: '',
  video_url: '',
  video_path: null,
  is_published: true,
};

export default function AdminPanel({
  methods,
  onMethodsChanged,
  onPreviewMethod,
  isDemoMode,
  demoProfiles,
  onUpdateDemoProfiles,
}) {
  const [activeTab, setActiveTab] = useState('methods'); // 'methods' | 'members'
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const [profiles, setProfiles] = useState(demoProfiles || []);
  const [loadingProfiles, setLoadingProfiles] = useState(false);

  useEffect(() => {
    if (activeTab === 'members') {
      loadProfiles();
    }
  }, [activeTab]);

  async function loadProfiles() {
    if (isDemoMode) {
      setProfiles(demoProfiles);
      return;
    }
    setLoadingProfiles(true);
    try {
      const list = await fetchAdminUsers();
      setProfiles(list);
    } catch (err) {
      setMessage({
        type: 'error',
        text: 'সদস্যদের তালিকা লোড করতে সমস্যা হয়েছে: ' + err.message,
      });
    } finally {
      setLoadingProfiles(false);
    }
  }

  function handleVideoFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
    const objUrl = URL.createObjectURL(file);
    setVideoPreviewUrl(objUrl);
  }

  function clearVideoSelection() {
    setVideoFile(null);
    setVideoPreviewUrl('');
    setForm((prev) => ({ ...prev, video_url: '', video_path: null }));
  }

  async function handleEditClick(methodItem) {
    setMessage({ type: '', text: '' });
    setEditingId(methodItem.id);
    setVideoFile(null);

    if (isDemoMode) {
      setForm({
        title: methodItem.title || '',
        category: methodItem.category || 'সাধারণ',
        access_tier: methodItem.access_tier || 'vip',
        summary: methodItem.summary || '',
        content: methodItem.content || '',
        video_url: methodItem.video_url || '',
        video_path: methodItem.video_path || null,
        is_published: methodItem.is_published ?? true,
      });
      setVideoPreviewUrl(methodItem.video_url || '');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      const full = await fetchMethodById(methodItem.id);
      setForm({
        title: full.title || '',
        category: full.category || 'সাধারণ',
        access_tier: full.access_tier || 'vip',
        summary: full.summary || '',
        content: full.content || '',
        video_url: full.video_url || '',
        video_path: full.video_path || null,
        is_published: full.is_published ?? true,
      });
      setVideoPreviewUrl(full.video_url || '');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setMessage({ type: 'error', text: 'মেথড লোড করা যায়নি: ' + err.message });
    }
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setVideoFile(null);
    setVideoPreviewUrl('');
    setUploadStatus('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      setMessage({
        type: 'error',
        text: 'অনুগ্রহ করে মেথডের টাইটেল এবং বিস্তারিত লিখুন।',
      });
      return;
    }

    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      let finalVideoUrl = form.video_url?.trim() || '';
      let finalVideoPath = form.video_path || null;

      if (videoFile) {
        if (isDemoMode) {
          finalVideoUrl = URL.createObjectURL(videoFile);
        } else {
          setUploadStatus('Supabase Storage-এ ভিডিও আপলোড হচ্ছে...');
          const uploaded = await uploadVideoFile(videoFile);
          finalVideoUrl = uploaded.video_url;
          finalVideoPath = uploaded.video_path;
          setUploadStatus('');
        }
      }

      const payload = {
        title: form.title.trim(),
        category: form.category.trim() || 'সাধারণ',
        access_tier: form.access_tier === 'free' ? 'free' : 'vip',
        summary: form.summary.trim() || null,
        content: form.content.trim(),
        video_url: finalVideoUrl || null,
        video_path: finalVideoPath,
        is_published: form.is_published,
      };

      if (isDemoMode) {
        const nextList = editingId
          ? methods.map((m) =>
              m.id === editingId
                ? { ...m, ...payload, has_video: Boolean(finalVideoUrl) }
                : m
            )
          : [
              {
                id: `demo-${Date.now()}`,
                ...payload,
                has_video: Boolean(finalVideoUrl),
                created_at: new Date().toISOString(),
              },
              ...methods,
            ];
        onMethodsChanged(nextList);
      } else {
        if (editingId) {
          await updateMethodApi(editingId, payload);
        } else {
          await createMethodApi(payload);
        }
        await onMethodsChanged();
      }

      setMessage({
        type: 'success',
        text: editingId
          ? 'মেথডটি সফলভাবে আপডেট করা হয়েছে!'
          : 'নতুন VIP মেথডটি সফলভাবে সেভ ও প্রকাশিত হয়েছে!',
      });
      resetForm();
    } catch (err) {
      setMessage({
        type: 'error',
        text: 'সেভ করতে সমস্যা হয়েছে: ' + (err.message || 'অজানা ত্রুটি'),
      });
    } finally {
      setSaving(false);
      setUploadStatus('');
    }
  }

  async function handleDelete(methodItem) {
    const ok = window.confirm(
      `"${methodItem.title}" মেথডটি কি স্থায়ীভাবে ডিলিট করতে চান?`
    );
    if (!ok) return;

    try {
      if (isDemoMode) {
        onMethodsChanged(methods.filter((m) => m.id !== methodItem.id));
      } else {
        await deleteMethodApi(methodItem.id);
        await onMethodsChanged();
      }
      if (editingId === methodItem.id) resetForm();
      setMessage({ type: 'success', text: 'মেথডটি ডিলিট করা হয়েছে।' });
    } catch (err) {
      setMessage({ type: 'error', text: 'ডিলিট করা যায়নি: ' + err.message });
    }
  }

  async function handleTogglePremium(userProfile) {
    const nextStatus = !userProfile.is_premium;
    try {
      if (isDemoMode) {
        const updated = profiles.map((p) =>
          p.id === userProfile.id ? { ...p, is_premium: nextStatus } : p
        );
        setProfiles(updated);
        onUpdateDemoProfiles?.(updated);
      } else {
        await toggleUserPremiumApi(userProfile.id, nextStatus);
        setProfiles((prev) =>
          prev.map((p) =>
            p.id === userProfile.id ? { ...p, is_premium: nextStatus } : p
          )
        );
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: 'সদস্যের স্ট্যাটাস পরিবর্তন করা যায়নি: ' + err.message,
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            অ্যাডমিন কন্ট্রোল প্যানেল
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            নতুন মেথড ও ভিডিও আপলোড করুন এবং টেলিগ্রাম VIP সদস্যদের অ্যাক্সেস ম্যানেজ করুন।
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-obsidian-900 p-1">
          <button
            onClick={() => setActiveTab('methods')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'methods'
                ? 'bg-gold-400 text-obsidian-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>মেথড ও ভিডিও ({methods.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'members'
                ? 'bg-gold-400 text-obsidian-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>টেলিগ্রাম VIP সদস্য</span>
          </button>
        </div>
      </div>

      {message.text && (
        <div
          className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            message.type === 'error'
              ? 'border-red-500/30 bg-red-500/10 text-red-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' && <CheckCircle2 className="h-4 w-4" />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeTab === 'methods' ? (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="glass-panel rounded-2xl p-6 shadow-card"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <PlusCircle className="h-5 w-5 text-gold-400" />
                  <span>
                    {editingId ? 'মেথড এডিট করুন' : 'নতুন VIP মেথড যোগ করুন'}
                  </span>
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-medium text-slate-400 hover:text-white"
                  >
                    বাতিল করুন
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    মেথডের টাইটেল *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="যেমন: হাই-কনভার্টিং ডিজিটাল মার্কেটিং মেথড"
                    className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                {/* Access Tier: Free Plan vs VIP Paid Plan */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    কোন প্ল্যানের জন্য এই মেথড? *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, access_tier: 'free' }))
                      }
                      className={`rounded-xl border px-4 py-3 text-left transition ${
                        form.access_tier === 'free'
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/10 bg-obsidian-900 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      <p className="text-sm font-bold">Free Plan (ফ্রি)</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        সব ইউজার বিনামূল্যে দেখতে পারবে
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, access_tier: 'vip' }))
                      }
                      className={`rounded-xl border px-4 py-3 text-left transition ${
                        form.access_tier !== 'free'
                          ? 'border-gold-400/60 bg-gold-400/15 text-gold-200'
                          : 'border-white/10 bg-obsidian-900 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      <p className="text-sm font-bold">VIP Paid Plan ($20)</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        শুধুমাত্র VIP পেইড সদস্যদের জন্য
                      </p>
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      ক্যাটাগরি
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, category: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-400/60"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={form.summary}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, summary: e.target.value }))
                      }
                      placeholder="১ লাইনে মেথডের মূল বিষয়"
                      className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    পদ্ধতির বিস্তারিত বিবরণ *
                  </label>
                  <textarea
                    required
                    rows={8}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                    placeholder="ধাপে ধাপে সম্পূর্ণ পদ্ধতি এখানে লিখুন..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-3 text-sm leading-relaxed text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                <div className="rounded-2xl border border-dashed border-gold-400/30 bg-obsidian-900/70 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-bold text-gold-300">
                      <Film className="h-4 w-4" />
                      <span>ভিডিও আপলোড (MP4 / WebM / MOV)</span>
                    </label>
                    {(videoFile || form.video_url) && (
                      <button
                        type="button"
                        onClick={clearVideoSelection}
                        className="text-xs text-red-400 hover:underline"
                      >
                        ভিডিও সরান
                      </button>
                    )}
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-white/10 bg-obsidian-950/70 px-4 py-5 text-center transition hover:border-gold-400/40">
                    <Upload className="mb-2 h-6 w-6 text-gold-400" />
                    <span className="text-sm font-medium text-white">
                      {videoFile
                        ? videoFile.name
                        : 'ডিভাইস থেকে ভিডিও ফাইল সিলেক্ট করুন'}
                    </span>
                    <span className="mt-1 text-xs text-slate-400">
                      {videoFile
                        ? `${(videoFile.size / (1024 * 1024)).toFixed(2)} MB`
                        : 'সরাসরি Supabase Storage-এ সেভ হবে'}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/*"
                      onChange={handleVideoFileChange}
                      className="hidden"
                    />
                  </label>

                  <div className="mt-3">
                    <label className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <LinkIcon className="h-3 w-3" />
                      <span>অথবা সরাসরি ভিডিও / YouTube লিংক দিন (ঐচ্ছিক)</span>
                    </label>
                    <input
                      type="url"
                      value={form.video_url}
                      onChange={(e) => {
                        setVideoFile(null);
                        setForm((prev) => ({
                          ...prev,
                          video_url: e.target.value,
                        }));
                        setVideoPreviewUrl(e.target.value);
                      }}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-white/10 bg-obsidian-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                    />
                  </div>

                  {videoPreviewUrl &&
                    !videoPreviewUrl.includes('youtube') &&
                    !videoPreviewUrl.includes('youtu.be') && (
                      <video
                        src={videoPreviewUrl}
                        controls
                        className="mt-3 max-h-48 w-full rounded-xl border border-white/10 bg-black"
                      />
                    )}
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.is_published}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        is_published: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-gold-400"
                  />
                  <span>এখনই VIP সদস্যদের জন্য প্রকাশ (Publish) করুন</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {uploadStatus ||
                      (editingId ? 'পরিবর্তন সেভ করুন' : 'মেথড পাবলিশ করুন')}
                  </span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5">
            <div className="glass-panel rounded-2xl p-5 shadow-card">
              <h2 className="mb-4 text-base font-bold text-white">
                আপলোড করা সব মেথড ({methods.length})
              </h2>

              {methods.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  এখনো কোনো মেথড যোগ করা হয়নি।
                </p>
              ) : (
                <div className="space-y-3">
                  {methods.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-white/10 bg-obsidian-900/90 p-3.5"
                    >
                      <div className="mb-1 flex items-center gap-2">
                        {m.access_tier === 'free' ? (
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            FREE
                          </span>
                        ) : (
                          <span className="rounded bg-gold-400/15 px-2 py-0.5 text-[10px] font-bold text-gold-300">
                            VIP
                          </span>
                        )}
                        <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                          {m.category}
                        </span>
                        {(m.has_video || m.video_url) && (
                          <span className="rounded bg-gold-400/10 px-2 py-0.5 text-[10px] font-semibold text-gold-300">
                            ভিডিও আছে
                          </span>
                        )}
                        {!m.is_published && (
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">
                            ড্রাফট
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white line-clamp-2">
                        {m.title}
                      </h3>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          onClick={() => onPreviewMethod(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          দেখুন
                        </button>
                        <button
                          onClick={() => handleEditClick(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gold-400/10 px-2.5 py-1.5 text-xs text-gold-300 hover:bg-gold-400/20"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          এডিট
                        </button>
                        <button
                          onClick={() => handleDelete(m)}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          ডিলিট
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl shadow-card">
          <div className="border-b border-white/10 p-5">
            <h2 className="text-base font-bold text-white">
              টেলিগ্রাম সদস্যদের VIP অ্যাক্সেস ম্যানেজ করুন
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              VIP চালু করলে সদস্যের টেলিগ্রামে অটোমেটিক কনফার্মেশন মেসেজ চলে যাবে!
            </p>
          </div>

          {loadingProfiles ? (
            <div className="flex items-center justify-center py-14 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-obsidian-900/70 text-xs text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">টেলিগ্রাম সদস্য</th>
                    <th className="px-5 py-3.5">রোল</th>
                    <th className="px-5 py-3.5">স্ট্যাটাস</th>
                    <th className="px-5 py-3.5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {profiles.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">
                          {p.full_name || 'নাম নেই'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {p.telegram_username ? `@${p.telegram_username}` : ''}{' '}
                          {p.telegram_id ? `(ID: ${p.telegram_id})` : p.email}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-md bg-white/5 px-2.5 py-1 text-xs text-slate-300">
                          {p.role === 'admin' ? 'অ্যাডমিন' : 'সদস্য'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {p.is_premium || p.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                            <Crown className="h-3 w-3" />
                            VIP প্রিমিয়াম
                          </span>
                        ) : (
                          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-slate-400">
                            সাধারণ
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {p.role === 'admin' ? (
                          <span className="text-xs text-slate-500">
                            স্থায়ী অ্যাডমিন
                          </span>
                        ) : (
                          <button
                            onClick={() => handleTogglePremium(p)}
                            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                              p.is_premium
                                ? 'border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                                : 'gold-btn'
                            }`}
                          >
                            {p.is_premium ? 'VIP বন্ধ করুন' : 'VIP চালু করুন'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

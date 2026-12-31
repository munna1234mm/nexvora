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
  'Marketing',
  'Automation',
  'Business',
  'Tech & AI',
  'Secret Tips',
  'General',
];

const EMPTY_FORM = {
  title: '',
  category: 'Marketing',
  access_tier: 'vip',
  summary: '',
  content: '',
  video_url: '',
  video_path: null,
  is_published: true,
};

function MemberAvatar({ member }) {
  const [err, setErr] = useState(false);
  const initials = (member.full_name || 'U').slice(0, 2).toUpperCase();
  if (member.avatar_url && !err) {
    return (
      <img
        src={member.avatar_url}
        alt={member.full_name}
        onError={() => setErr(true)}
        className="h-9 w-9 rounded-full border border-gold-400/40 object-cover"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-400/40 bg-obsidian-800 text-xs font-bold text-gold-300">
      {initials}
    </div>
  );
}

export default function AdminPanel({
  methods,
  onMethodsChanged,
  onPreviewMethod,
  isDemoMode,
  demoProfiles,
  onUpdateDemoProfiles,
}) {
  const [activeTab, setActiveTab] = useState('methods');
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
        text: 'Failed to load members: ' + err.message,
      });
    } finally {
      setLoadingProfiles(false);
    }
  }

  function handleVideoFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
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
        category: methodItem.category || 'General',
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
        category: full.category || 'General',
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
      setMessage({ type: 'error', text: 'Failed to load method: ' + err.message });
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
        text: 'Please enter both the Method Title and Detailed Content.',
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
          setUploadStatus('Uploading video to Supabase Storage...');
          const uploaded = await uploadVideoFile(videoFile);
          finalVideoUrl = uploaded.video_url;
          finalVideoPath = uploaded.video_path;
          setUploadStatus('');
        }
      }

      const payload = {
        title: form.title.trim(),
        category: form.category.trim() || 'General',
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
          ? 'Method updated successfully!'
          : 'New method published successfully!',
      });
      resetForm();
    } catch (err) {
      setMessage({
        type: 'error',
        text: 'Failed to save: ' + (err.message || 'Unknown error'),
      });
    } finally {
      setSaving(false);
      setUploadStatus('');
    }
  }

  async function handleDelete(methodItem) {
    const ok = window.confirm(
      `Permanently delete "${methodItem.title}"?`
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
      setMessage({ type: 'success', text: 'Method deleted.' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Delete failed: ' + err.message });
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
        text: 'Failed to update VIP status: ' + err.message,
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Admin Control Panel
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Publish Free or VIP methods with video tutorials and manage Telegram VIP members.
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
            <span>Methods & Videos ({methods.length})</span>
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
            <span>Telegram VIP Members</span>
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
                  <span>{editingId ? 'Edit Method' : 'Add New Method'}</span>
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-medium text-slate-400 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Method Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. High-Converting Organic Traffic Blueprint"
                    className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Access Plan Tier *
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
                      <p className="text-sm font-bold">Free Plan ($0)</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        Open to all users for free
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
                        Exclusive for VIP Lifetime members
                      </p>
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Category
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
                      Short Summary (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.summary}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, summary: e.target.value }))
                      }
                      placeholder="1-line teaser of this method"
                      className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Detailed Method Instructions *
                  </label>
                  <textarea
                    required
                    rows={8}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                    placeholder="Write the complete step-by-step method here..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-3 text-sm leading-relaxed text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                <div className="rounded-2xl border border-dashed border-gold-400/30 bg-obsidian-900/70 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-bold text-gold-300">
                      <Film className="h-4 w-4" />
                      <span>Upload Video (MP4 / WebM / MOV)</span>
                    </label>
                    {(videoFile || form.video_url) && (
                      <button
                        type="button"
                        onClick={clearVideoSelection}
                        className="text-xs text-red-400 hover:underline"
                      >
                        Remove Video
                      </button>
                    )}
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-white/10 bg-obsidian-950/70 px-4 py-5 text-center transition hover:border-gold-400/40">
                    <Upload className="mb-2 h-6 w-6 text-gold-400" />
                    <span className="text-sm font-medium text-white">
                      {videoFile
                        ? videoFile.name
                        : 'Select video file from your device'}
                    </span>
                    <span className="mt-1 text-xs text-slate-400">
                      {videoFile
                        ? `${(videoFile.size / (1024 * 1024)).toFixed(2)} MB`
                        : 'Saved permanently in Supabase Storage'}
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
                      <span>Or paste a direct Video / YouTube URL (optional)</span>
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
                  <span>Publish immediately</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {uploadStatus ||
                      (editingId ? 'Save Changes' : 'Publish Method')}
                  </span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5">
            <div className="glass-panel rounded-2xl p-5 shadow-card">
              <h2 className="mb-4 text-base font-bold text-white">
                All Uploaded Methods ({methods.length})
              </h2>

              {methods.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  No methods added yet.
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
                            Video
                          </span>
                        )}
                      </div>
                      <h3 className="line-clamp-2 text-sm font-bold text-white">
                        {m.title}
                      </h3>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          onClick={() => onPreviewMethod(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          onClick={() => handleEditClick(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gold-400/10 px-2.5 py-1.5 text-xs text-gold-300 hover:bg-gold-400/20"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(m)}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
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
              Manage Telegram VIP Members
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Activating VIP automatically sends a confirmation message to the member on Telegram!
            </p>
          </div>

          {loadingProfiles ? (
            <div className="flex items-center justify-center py-14 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
            </div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-white/10 md:hidden">
                {profiles.map((p) => (
                  <div key={p.id} className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <MemberAvatar member={p} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">
                            {p.full_name || 'Unnamed User'}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {p.telegram_username ? `@${p.telegram_username}` : ''}{' '}
                            {p.telegram_id ? `(ID: ${p.telegram_id})` : p.email}
                          </p>
                        </div>
                      </div>
                      {p.is_premium || p.role === 'admin' ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <Crown className="h-3 w-3" />
                          VIP
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-400">
                          Free
                        </span>
                      )}
                    </div>

                    {p.role !== 'admin' && (
                      <button
                        onClick={() => handleTogglePremium(p)}
                        className={`w-full rounded-xl py-2.5 text-xs font-bold transition ${
                          p.is_premium
                            ? 'border border-red-500/30 bg-red-500/10 text-red-300'
                            : 'gold-btn'
                        }`}
                      >
                        {p.is_premium ? 'Revoke VIP' : 'Activate VIP'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-obsidian-900/70 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">Telegram Member</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {profiles.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <MemberAvatar member={p} />
                            <div>
                              <p className="font-semibold text-white">
                                {p.full_name || 'Unnamed User'}
                              </p>
                              <p className="text-xs text-slate-400">
                                {p.telegram_username ? `@${p.telegram_username}` : ''}{' '}
                                {p.telegram_id ? `(ID: ${p.telegram_id})` : p.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-md bg-white/5 px-2.5 py-1 text-xs capitalize text-slate-300">
                            {p.role}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {p.is_premium || p.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                              <Crown className="h-3 w-3" />
                              VIP Lifetime
                            </span>
                          ) : (
                            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-slate-400">
                              Free
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {p.role === 'admin' ? (
                            <span className="text-xs text-slate-500">
                              Permanent Admin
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
                              {p.is_premium ? 'Revoke VIP' : 'Activate VIP'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

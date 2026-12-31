import React, { useEffect, useMemo, useState } from 'react';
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
  Wallet,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Search,
  DollarSign,
  UserCheck,
  UserX,
  Copy,
  Check,
  Camera,
  Gift,
  Power,
} from 'lucide-react';
import MethodPromoPreviewModal from './MethodPromoPreviewModal';
import {
  createMethodApi,
  updateMethodApi,
  deleteMethodApi,
  uploadVideoFile,
  fetchAdminUsers,
  toggleUserPremiumApi,
  fetchMethodById,
  fetchAdminPaymentSettings,
  saveAdminPaymentSettings,
  testBinanceApiConnection,
  fetchAdminTransactions,
  reverifyTransactionApi,
  updateTransactionStatusApi,
  bulkUpdateUsersPremiumApi,
  fetchAdminInvitesApi,
  createAdminInviteApi,
  toggleAdminInviteApi,
  deleteAdminInviteApi,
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
        className="h-9 w-9 shrink-0 rounded-full border border-gold-400/40 object-cover"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-400/40 bg-obsidian-800 text-xs font-bold text-gold-300">
      {initials}
    </div>
  );
}

export default function AdminPanel({
  methods,
  onMethodsChanged,
  onPreviewMethod,
  onBackToVault,
  isDemoMode,
  demoProfiles,
  onUpdateDemoProfiles,
}) {
  const [activeTab, setActiveTab] = useState(() => {
    const param = new URLSearchParams(window.location.search).get('tab');
    return ['methods', 'members', 'invites', 'transactions', 'payments'].includes(param)
      ? param
      : 'methods';
  });

  function switchAdminTab(tabId) {
    setActiveTab(tabId);
    const url = tabId === 'methods' ? '/admin' : `/admin?tab=${tabId}`;
    if (window.location.pathname + window.location.search !== url) {
      window.history.replaceState({}, '', url);
    }
  }
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [promoPreviewMethod, setPromoPreviewMethod] = useState(null);

  // Members state + filtering
  const [profiles, setProfiles] = useState(demoProfiles || []);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [memberFilter, setMemberFilter] = useState('all'); // 'all' | 'paid' | 'free'
  const [memberSearch, setMemberSearch] = useState('');

  // Transactions & Analytics state
  const [transactions, setTransactions] = useState([]);
  const [loadingTx, setLoadingTx] = useState(false);
  const [stats, setStats] = useState({
    total_users: demoProfiles?.length || 0,
    paid_users: demoProfiles?.filter((p) => p.is_premium || p.role === 'admin').length || 0,
    free_users: demoProfiles?.filter((p) => !p.is_premium && p.role !== 'admin').length || 0,
    total_revenue_usd: 0,
    verified_tx_count: 0,
    pending_tx_count: 0,
  });
  const [copiedTx, setCopiedTx] = useState('');
  const [copiedMethodLink, setCopiedMethodLink] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Auto-VIP Invite Links state
  const [invites, setInvites] = useState([]);
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [inviteLabel, setInviteLabel] = useState('');
  const [inviteMaxUses, setInviteMaxUses] = useState(1);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedInviteCode, setCopiedInviteCode] = useState('');

  // Payment & Binance API Settings state
  const [payForm, setPayForm] = useState({
    vip_price_usd: 20,
    bep20_address: '',
    trc20_address: '',
    erc20_address: '',
    binance_api_key: '',
    binance_api_secret: '',
    binance_api_key_masked: '',
    has_binance_api_key: false,
    has_binance_api_secret: false,
  });
  const [loadingPaySettings, setLoadingPaySettings] = useState(false);
  const [savingPaySettings, setSavingPaySettings] = useState(false);
  const [testingBinance, setTestingBinance] = useState(false);

  // Load overview stats & members on mount
  useEffect(() => {
    loadProfiles();
    loadTransactions();
  }, [isDemoMode]);

  useEffect(() => {
    if (activeTab === 'members') loadProfiles();
    if (activeTab === 'transactions') loadTransactions();
    if (activeTab === 'payments') loadPaymentSettings();
    if (activeTab === 'invites') loadInvites();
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
      setMessage({ type: 'error', text: 'Failed to load users: ' + err.message });
    } finally {
      setLoadingProfiles(false);
    }
  }

  async function loadTransactions() {
    if (isDemoMode) return;
    setLoadingTx(true);
    try {
      const data = await fetchAdminTransactions();
      setTransactions(data.transactions || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load transactions: ' + err.message });
    } finally {
      setLoadingTx(false);
    }
  }

  async function loadPaymentSettings() {
    if (isDemoMode) return;
    setLoadingPaySettings(true);
    try {
      const s = await fetchAdminPaymentSettings();
      setPayForm((prev) => ({
        ...prev,
        vip_price_usd: s.vip_price_usd ?? 20,
        bep20_address: s.bep20_address || '',
        trc20_address: s.trc20_address || '',
        erc20_address: s.erc20_address || '',
        binance_api_key: '',
        binance_api_secret: '',
        binance_api_key_masked: s.binance_api_key_masked || '',
        has_binance_api_key: Boolean(s.has_binance_api_key),
        has_binance_api_secret: Boolean(s.has_binance_api_secret),
      }));
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load payment settings: ' + err.message });
    } finally {
      setLoadingPaySettings(false);
    }
  }

  // Live computed user counts (syncs instantly when VIP toggled)
  const liveUserCounts = useMemo(() => {
    const total = profiles.length || stats.total_users;
    const paid = profiles.length
      ? profiles.filter((p) => p.is_premium || p.role === 'admin').length
      : stats.paid_users;
    const free = profiles.length
      ? profiles.filter((p) => !p.is_premium && p.role !== 'admin').length
      : stats.free_users;
    return { total, paid, free };
  }, [profiles, stats]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      const isPaid = Boolean(p.is_premium || p.role === 'admin');
      const matchesFilter =
        memberFilter === 'all' ||
        (memberFilter === 'paid' && isPaid) ||
        (memberFilter === 'free' && !isPaid);
      const matchesSearch =
        !q ||
        p.full_name?.toLowerCase().includes(q) ||
        p.telegram_username?.toLowerCase().includes(q) ||
        String(p.telegram_id || '').includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [profiles, memberFilter, memberSearch]);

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
      setMessage({ type: 'error', text: 'Please enter both Title and Detailed Content.' });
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
        text: editingId ? 'Method updated successfully!' : 'New method published successfully!',
      });
      resetForm();
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save: ' + err.message });
    } finally {
      setSaving(false);
      setUploadStatus('');
    }
  }

  async function handleDelete(methodItem) {
    if (!window.confirm(`Permanently delete "${methodItem.title}"?`)) return;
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
      setMessage({ type: 'error', text: 'Failed to update VIP status: ' + err.message });
    }
  }

  async function handleSavePaymentSettings(e) {
    e.preventDefault();
    setSavingPaySettings(true);
    setMessage({ type: '', text: '' });
    try {
      if (!isDemoMode) {
        await saveAdminPaymentSettings({
          vip_price_usd: Number(payForm.vip_price_usd) || 20,
          bep20_address: payForm.bep20_address,
          trc20_address: payForm.trc20_address,
          erc20_address: payForm.erc20_address,
          binance_api_key: payForm.binance_api_key,
          binance_api_secret: payForm.binance_api_secret,
        });
        await loadPaymentSettings();
      }
      setMessage({
        type: 'success',
        text: 'Payment wallet addresses & Binance API settings saved securely!',
      });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save settings: ' + err.message });
    } finally {
      setSavingPaySettings(false);
    }
  }

  async function handleTestBinance() {
    setTestingBinance(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await testBinanceApiConnection();
      setMessage({ type: 'success', text: res.message });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setTestingBinance(false);
    }
  }

  async function handleReverifyTx(txId) {
    setMessage({ type: '', text: '' });
    try {
      const res = await reverifyTransactionApi(txId);
      setMessage({
        type: res.verified ? 'success' : 'error',
        text: res.message,
      });
      await Promise.all([loadTransactions(), loadProfiles()]);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleManualTxStatus(txId, status) {
    try {
      await updateTransactionStatusApi(txId, status);
      setMessage({
        type: 'success',
        text:
          status === 'verified'
            ? 'Transaction approved and VIP activated!'
            : 'Transaction marked as rejected.',
      });
      await Promise.all([loadTransactions(), loadProfiles()]);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  function handleCopyTx(txid) {
    navigator.clipboard?.writeText(txid);
    setCopiedTx(txid);
    setTimeout(() => setCopiedTx(''), 1800);
  }

  function handleCopyMethodLink(methodId) {
    const shareUrl = `${window.location.origin}/method/${methodId}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedMethodLink(methodId);
    setTimeout(() => setCopiedMethodLink(''), 2000);
  }

  async function handleBulkPremium(action) {
    const isPromote = action === 'promote_all_free';
    const ok = window.confirm(
      isPromote
        ? 'Upgrade ALL Free users to VIP Premium?'
        : 'Downgrade ALL VIP users (except Admin) back to Free?'
    );
    if (!ok) return;

    setBulkLoading(true);
    setMessage({ type: '', text: '' });
    try {
      if (isDemoMode) {
        const updated = profiles.map((p) =>
          p.role === 'admin' ? p : { ...p, is_premium: isPromote }
        );
        setProfiles(updated);
        onUpdateDemoProfiles?.(updated);
        setMessage({ type: 'success', text: 'Demo users updated!' });
      } else {
        const res = await bulkUpdateUsersPremiumApi(action);
        setMessage({ type: 'success', text: res.message });
        await loadProfiles();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBulkLoading(false);
    }
  }

  async function loadInvites() {
    if (isDemoMode) return;
    setLoadingInvites(true);
    try {
      const list = await fetchAdminInvitesApi();
      setInvites(list);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load invites: ' + err.message });
    } finally {
      setLoadingInvites(false);
    }
  }

  async function handleCreateInvite(e) {
    e.preventDefault();
    setCreatingInvite(true);
    setMessage({ type: '', text: '' });
    try {
      const created = await createAdminInviteApi({
        label: inviteLabel.trim() || 'VIP Invite',
        max_uses: Number(inviteMaxUses),
      });
      setInvites((prev) => [created, ...prev]);
      setInviteLabel('');
      const url = `${window.location.origin}/invite/${created.code}`;
      navigator.clipboard?.writeText(url);
      setCopiedInviteCode(created.code);
      setTimeout(() => setCopiedInviteCode(''), 2500);
      setMessage({
        type: 'success',
        text: 'Auto-VIP Invite Link created & copied to clipboard!',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setCreatingInvite(false);
    }
  }

  async function handleToggleInvite(id) {
    try {
      const updated = await toggleAdminInviteApi(id);
      setInvites((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleDeleteInvite(id) {
    if (!window.confirm('Delete this VIP invite link?')) return;
    try {
      await deleteAdminInviteApi(id);
      setInvites((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  function handleCopyInvite(code) {
    const url = `${window.location.origin}/invite/${code}`;
    navigator.clipboard?.writeText(url);
    setCopiedInviteCode(code);
    setTimeout(() => setCopiedInviteCode(''), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Admin Control Panel
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage Free & VIP methods, inspect Free vs Paid users, configure Binance API & Crypto addresses, and review deposits.
          </p>
        </div>
        {onBackToVault && (
          <button
            onClick={onBackToVault}
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2 text-xs font-bold text-slate-300 transition hover:border-gold-400/40 hover:text-white"
          >
            ← View Member Vault
          </button>
        )}
      </div>

      {/* Live Analytics Cards (Total Users, Free Users, Paid VIP Users, Revenue) */}
      <div className="mb-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Users</span>
            <Users className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {liveUserCounts.total}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Paid / VIP Users</span>
            <UserCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-300 sm:text-3xl">
            {liveUserCounts.paid}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Free Users</span>
            <UserX className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-200 sm:text-3xl">
            {liveUserCounts.free}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Verified Deposits</span>
            <DollarSign className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-gold-300 sm:text-3xl">
            ${stats.total_revenue_usd || 0}
          </p>
        </div>
      </div>

      {/* Scrollable Tabs Bar */}
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'methods', label: `Methods (${methods.length})`, icon: FileText },
          { id: 'members', label: `Users (${liveUserCounts.total})`, icon: Users },
          { id: 'invites', label: 'VIP Invite Links', icon: Gift },
          { id: 'transactions', label: `Transactions (${transactions.length})`, icon: Receipt },
          { id: 'payments', label: 'Payment & Binance API', icon: Wallet },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => switchAdminTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === tab.id
                  ? 'bg-gold-400 text-obsidian-950 shadow-gold'
                  : 'border border-white/10 bg-obsidian-900 text-slate-300 hover:border-gold-400/40 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {message.text && (
        <div
          className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            message.type === 'error'
              ? 'border-red-500/30 bg-red-500/10 text-red-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TAB 1: METHODS */}
      {activeTab === 'methods' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="glass-panel rounded-2xl p-5 shadow-card sm:p-6"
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
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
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
                      onClick={() => setForm((p) => ({ ...p, access_tier: 'free' }))}
                      className={`rounded-xl border px-3.5 py-3 text-left transition ${
                        form.access_tier === 'free'
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/10 bg-obsidian-900 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      <p className="text-sm font-bold">Free Plan ($0)</p>
                      <p className="mt-0.5 text-[11px] opacity-80">Open to all users</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, access_tier: 'vip' }))}
                      className={`rounded-xl border px-3.5 py-3 text-left transition ${
                        form.access_tier !== 'free'
                          ? 'border-gold-400/60 bg-gold-400/15 text-gold-200'
                          : 'border-white/10 bg-obsidian-900 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      <p className="text-sm font-bold">VIP Paid Plan ($20)</p>
                      <p className="mt-0.5 text-[11px] opacity-80">Paid VIP only</p>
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
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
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
                      onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                      placeholder="1-line teaser"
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
                    onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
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
                      {videoFile ? videoFile.name : 'Select video file from your device'}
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
                        setForm((p) => ({ ...p, video_url: e.target.value }));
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
                      setForm((p) => ({ ...p, is_published: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-gold-400"
                  />
                  <span>Publish immediately</span>
                </label>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="submit"
                    disabled={saving}
                    className="gold-btn flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>
                      {uploadStatus || (editingId ? 'Save Changes' : 'Publish Method')}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!form.title.trim()}
                    onClick={() =>
                      setPromoPreviewMethod({
                        title: form.title.trim(),
                        category: form.category,
                        summary: form.summary.trim(),
                        access_tier: form.access_tier,
                        has_video: Boolean(videoFile || form.video_url),
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gold-400/40 bg-gold-400/10 px-4 py-3 text-xs font-bold text-gold-300 transition hover:bg-gold-400/20 disabled:opacity-40"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Promo Preview</span>
                  </button>
                </div>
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
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleCopyMethodLink(m.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500 hover:text-obsidian-950"
                        >
                          {copiedMethodLink === m.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Link Copied!
                            </>
                          ) : (
                            <>
                              <LinkIcon className="h-3.5 w-3.5" />
                              Copy Link
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => setPromoPreviewMethod(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gold-400/35 bg-gold-400/15 px-2.5 py-1.5 text-xs font-bold text-gold-200 hover:bg-gold-400 hover:text-obsidian-950"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Promo Screenshot
                        </button>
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
      )}

      {/* TAB 2: USERS (FREE VS PAID VIP FILTER + BULK ACTIONS) */}
      {activeTab === 'members' && (
        <div className="glass-panel overflow-hidden rounded-2xl shadow-card">
          {/* Bulk Promote / Demote Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-obsidian-900/60 px-5 py-3.5">
            <span className="text-xs font-bold text-slate-300">
              Bulk VIP Controls:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkLoading || liveUserCounts.free === 0}
                onClick={() => handleBulkPremium('promote_all_free')}
                className="gold-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-40"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>Make All Free → VIP ({liveUserCounts.free})</span>
              </button>
              <button
                type="button"
                disabled={bulkLoading}
                onClick={() => handleBulkPremium('demote_all_vip')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/25 disabled:opacity-40"
              >
                <UserX className="h-3.5 w-3.5" />
                <span>Make All VIP → Free</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `All (${liveUserCounts.total})` },
                { id: 'paid', label: `Paid / VIP (${liveUserCounts.paid})` },
                { id: 'free', label: `Free (${liveUserCounts.free})` },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setMemberFilter(f.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    memberFilter === f.id
                      ? f.id === 'paid'
                        ? 'bg-emerald-500 text-obsidian-950'
                        : 'bg-gold-400 text-obsidian-950'
                      : 'border border-white/10 bg-obsidian-900 text-slate-300 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search name, @username, ID..."
                className="w-full rounded-xl border border-white/10 bg-obsidian-900 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
              />
            </div>
          </div>

          {loadingProfiles ? (
            <div className="flex items-center justify-center py-14 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
            </div>
          ) : filteredMembers.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No users match this filter.
            </p>
          ) : (
            <>
              <div className="divide-y divide-white/10 md:hidden">
                {filteredMembers.map((p) => (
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
                            {p.telegram_id ? `(ID: ${p.telegram_id})` : ''}
                          </p>
                        </div>
                      </div>
                      {p.is_premium || p.role === 'admin' ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <Crown className="h-3 w-3" />
                          Paid VIP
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

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-obsidian-900/70 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">Telegram Member</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Plan</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredMembers.map((p) => (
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
                                {p.telegram_id ? `(ID: ${p.telegram_id})` : ''}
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
                              Paid VIP
                            </span>
                          ) : (
                            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-slate-400">
                              Free User
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {p.role === 'admin' ? (
                            <span className="text-xs text-slate-500">Permanent Admin</span>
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

      {/* TAB 2.5: AUTO-VIP INVITE LINKS */}
      {activeTab === 'invites' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateInvite}
            className="glass-panel rounded-2xl p-5 shadow-card sm:p-6"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Gift className="h-5 w-5 text-gold-400" />
              <span>Generate Auto-VIP Invite Link</span>
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Anyone who opens this link and logs in with Telegram will automatically receive VIP Lifetime access!
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Invite Label / Note
                </label>
                <input
                  type="text"
                  value={inviteLabel}
                  onChange={(e) => setInviteLabel(e.target.value)}
                  placeholder="e.g. Manual Payment Buyer / Giveaway Winner"
                  className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Max Uses
                </label>
                <select
                  value={inviteMaxUses}
                  onChange={(e) => setInviteMaxUses(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-400/60"
                >
                  <option value={1}>1 User (Single Use)</option>
                  <option value={5}>5 Users</option>
                  <option value={10}>10 Users</option>
                  <option value={50}>50 Users</option>
                  <option value={100}>100 Users</option>
                  <option value={0}>Unlimited Users</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingInvite || isDemoMode}
              className="gold-btn mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shadow-gold disabled:opacity-50"
            >
              {creatingInvite ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle className="h-4 w-4" />
              )}
              <span>Create & Copy Auto-VIP Invite Link</span>
            </button>
          </form>

          <div className="glass-panel overflow-hidden rounded-2xl shadow-card">
            <div className="border-b border-white/10 p-5">
              <h3 className="text-base font-bold text-white">
                Created VIP Invite Links ({invites.length})
              </h3>
            </div>

            {loadingInvites ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
              </div>
            ) : invites.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">
                No VIP invite links created yet.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {invites.map((inv) => {
                  const fullUrl = `${window.location.origin}/invite/${inv.code}`;
                  const exhausted = inv.max_uses > 0 && inv.used_count >= inv.max_uses;
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">{inv.label}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              !inv.is_active || exhausted
                                ? 'bg-red-500/15 text-red-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {!inv.is_active
                              ? 'DISABLED'
                              : exhausted
                              ? 'USED UP'
                              : 'ACTIVE'}
                          </span>
                          <span className="rounded bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                            Used: {inv.used_count} /{' '}
                            {inv.max_uses === 0 ? '∞' : inv.max_uses}
                          </span>
                        </div>
                        <p className="truncate font-mono text-xs text-gold-300">
                          {fullUrl}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleCopyInvite(inv.code)}
                          className="inline-flex items-center gap-1 rounded-xl border border-gold-400/35 bg-gold-400/15 px-3 py-2 text-xs font-bold text-gold-200 hover:bg-gold-400 hover:text-obsidian-950"
                        >
                          {copiedInviteCode === inv.code ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Link
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleToggleInvite(inv.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {inv.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => handleDeleteInvite(inv.id)}
                          className="rounded-xl bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TRANSACTIONS */}
      {activeTab === 'transactions' && (
        <div className="glass-panel overflow-hidden rounded-2xl shadow-card">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div>
              <h2 className="text-base font-bold text-white">
                Crypto Deposit Transactions
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                All Binance Auto-Verified and Pending user deposits are logged here permanently.
              </p>
            </div>
            <button
              onClick={loadTransactions}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-obsidian-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-gold-400/40 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {loadingTx ? (
            <div className="flex items-center justify-center py-14 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
            </div>
          ) : transactions.length === 0 ? (
            <p className="py-14 text-center text-sm text-slate-400">
              No crypto deposit transactions submitted yet.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          tx.status === 'verified'
                            ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                            : tx.status === 'rejected'
                            ? 'border border-red-400/40 bg-red-500/15 text-red-300'
                            : 'border border-amber-400/40 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {tx.status === 'verified'
                          ? tx.verification_method === 'binance_auto'
                            ? 'AUTO-VERIFIED (BINANCE)'
                            : 'APPROVED'
                          : tx.status.toUpperCase()}
                      </span>
                      <span className="rounded bg-gold-400/15 px-2 py-0.5 text-[11px] font-bold text-gold-300">
                        ${tx.amount} {tx.coin} ({tx.network})
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {tx.full_name}
                        {tx.telegram_username ? ` (@${tx.telegram_username})` : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="truncate font-mono text-[11px] text-slate-300">
                        TxID: {tx.txid}
                      </span>
                      <button
                        onClick={() => handleCopyTx(tx.txid)}
                        className="shrink-0 rounded bg-white/5 p-1 text-slate-400 hover:text-white"
                      >
                        {copiedTx === tx.txid ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>

                    {tx.binance_note && (
                      <p className="text-[11px] text-slate-400">{tx.binance_note}</p>
                    )}
                    <p className="text-[10px] text-slate-500">
                      {new Date(tx.created_at).toLocaleString()}
                    </p>
                  </div>

                  {tx.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleReverifyTx(tx.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-gold-400/40 bg-gold-400/10 px-3 py-2 text-xs font-bold text-gold-300 hover:bg-gold-400/20"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Re-Verify Binance
                      </button>
                      <button
                        onClick={() => handleManualTxStatus(tx.id, 'verified')}
                        className="rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Approve VIP
                      </button>
                      <button
                        onClick={() => handleManualTxStatus(tx.id, 'rejected')}
                        className="rounded-xl bg-red-500/15 px-3 py-2 text-xs font-bold text-red-300 hover:bg-red-500/25"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PAYMENT ADDRESSES & BINANCE API SETTINGS */}
      {activeTab === 'payments' && (
        <div className="glass-panel rounded-2xl p-5 shadow-card sm:p-7">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">
                Crypto Deposit Addresses & Binance Auto-Verify API
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Add your Binance USDT deposit addresses (BEP20, TRC20, ERC20) and Read-Only Binance API keys for automatic deposit verification.
              </p>
            </div>
            <button
              type="button"
              disabled={testingBinance || isDemoMode}
              onClick={handleTestBinance}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gold-400/40 bg-gold-400/10 px-4 py-2.5 text-xs font-bold text-gold-300 transition hover:bg-gold-400/20 disabled:opacity-50"
            >
              {testingBinance ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>Test Binance API Connection</span>
            </button>
          </div>

          {loadingPaySettings ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
            </div>
          ) : (
            <form onSubmit={handleSavePaymentSettings} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    VIP Lifetime Price (USDT)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={payForm.vip_price_usd}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, vip_price_usd: e.target.value }))
                    }
                    className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-400/60"
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-white/10 bg-obsidian-900/60 p-4 sm:p-5">
                <h3 className="text-sm font-bold text-gold-300">
                  USDT Deposit Wallet Addresses
                </h3>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Binance BEP20 (BNB Smart Chain) Address
                  </label>
                  <input
                    type="text"
                    value={payForm.bep20_address}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, bep20_address: e.target.value }))
                    }
                    placeholder="0x..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    TRC20 (TRON Network) Address
                  </label>
                  <input
                    type="text"
                    value={payForm.trc20_address}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, trc20_address: e.target.value }))
                    }
                    placeholder="T..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    ERC20 (Ethereum Network) Address
                  </label>
                  <input
                    type="text"
                    value={payForm.erc20_address}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, erc20_address: e.target.value }))
                    }
                    placeholder="0x..."
                    className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-gold-400/25 bg-obsidian-900/60 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-gold-300">
                    Binance API Credentials (Auto Deposit Verification)
                  </h3>
                  {payForm.has_binance_api_key && payForm.has_binance_api_secret && (
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      API Configured ({payForm.binance_api_key_masked})
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400">
                  In Binance → API Management, create a System-Generated API Key with only <b>"Enable Reading"</b> checked (do NOT enable Withdrawals or Trading).
                </p>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Binance API Key {payForm.has_binance_api_key ? '(leave blank to keep current)' : ''}
                  </label>
                  <input
                    type="text"
                    value={payForm.binance_api_key}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, binance_api_key: e.target.value }))
                    }
                    placeholder={
                      payForm.has_binance_api_key
                        ? payForm.binance_api_key_masked
                        : 'Paste your Binance API Key'
                    }
                    className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Binance API Secret {payForm.has_binance_api_secret ? '(leave blank to keep current)' : ''}
                  </label>
                  <input
                    type="password"
                    value={payForm.binance_api_secret}
                    onChange={(e) =>
                      setPayForm((p) => ({ ...p, binance_api_secret: e.target.value }))
                    }
                    placeholder={
                      payForm.has_binance_api_secret
                        ? '••••••••••••••••••••••••'
                        : 'Paste your Binance API Secret'
                    }
                    className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPaySettings}
                className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm shadow-gold disabled:opacity-60"
              >
                {savingPaySettings && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Payment Addresses & Binance API</span>
              </button>
            </form>
          )}
        </div>
      )}
      <MethodPromoPreviewModal
        method={promoPreviewMethod}
        onClose={() => setPromoPreviewMethod(null)}
      />
    </div>
  );
}

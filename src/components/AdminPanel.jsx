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
  LayoutDashboard,
  Wifi,
  WifiOff,
  ArrowRight,
  Clock,
  Flame,
  Bell,
} from 'lucide-react';
import MethodPromoPreviewModal from './MethodPromoPreviewModal';
import TransactionPromoModal from './TransactionPromoModal';
import { BnbLogo, TronLogo, EthLogo, UsdtLogo, NetworkIcon } from './CryptoIcons';
import {
  createMethodApi,
  updateMethodApi,
  deleteMethodApi,
  broadcastMethodApi,
  uploadVideoFile,
  fetchAdminUsers,
  toggleUserPremiumApi,
  fetchMethodById,
  fetchAdminPaymentSettings,
  saveAdminPaymentSettings,
  testBinanceApiConnection,
  fetchBinanceLiveStatus,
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
  category: 'General',
  access_tier: 'vip',
  summary: '',
  content: '',
  video_url: '',
  video_path: null,
  is_published: true,
  notify_users: true,
};

const VALID_TABS = [
  'dashboard',
  'methods',
  'members',
  'invites',
  'offer',
  'transactions',
  'payments',
];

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
    return VALID_TABS.includes(param) ? param : 'dashboard';
  });

  function switchAdminTab(tabId) {
    setActiveTab(tabId);
    const url = tabId === 'dashboard' ? '/admin' : `/admin?tab=${tabId}`;
    if (window.location.pathname + window.location.search !== url) {
      window.history.replaceState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [promoPreviewMethod, setPromoPreviewMethod] = useState(null);
  const [promoTx, setPromoTx] = useState(null);

  // Members
  const [profiles, setProfiles] = useState(demoProfiles || []);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [memberFilter, setMemberFilter] = useState('all');
  const [memberSearch, setMemberSearch] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Transactions & KPIs
  const [transactions, setTransactions] = useState([]);
  const [loadingTx, setLoadingTx] = useState(false);
  const [stats, setStats] = useState({
    total_users: demoProfiles?.length || 0,
    paid_users:
      demoProfiles?.filter((p) => p.is_premium || p.role === 'admin').length ||
      0,
    free_users:
      demoProfiles?.filter((p) => !p.is_premium && p.role !== 'admin').length ||
      0,
    total_revenue_usd: 0,
    verified_tx_count: 0,
    pending_tx_count: 0,
  });
  const [copiedTx, setCopiedTx] = useState('');
  const [copiedMethodLink, setCopiedMethodLink] = useState('');
  const [broadcastingId, setBroadcastingId] = useState('');

  // Live Binance API Status & Balance
  const [binanceStatus, setBinanceStatus] = useState({
    loading: true,
    configured: false,
    connected: false,
    total_estimated_usd: 0,
    total_usdt: 0,
    spot_usdt: 0,
    funding_usdt: 0,
    earn_usdt: 0,
    wallet_breakdown: [],
    top_assets: [],
    error: '',
  });

  // Invites
  const [invites, setInvites] = useState([]);
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [inviteLabel, setInviteLabel] = useState('');
  const [inviteMaxUses, setInviteMaxUses] = useState(1);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedInviteCode, setCopiedInviteCode] = useState('');

  // Payment & Special Offer Settings
  const [payForm, setPayForm] = useState({
    vip_price_usd: 20,
    original_price_usd: 40,
    offer_enabled: true,
    offer_title: 'CRAZY LIMITED-TIME DEAL',
    offer_reason:
      'Strictly limited-time entry price! The price will go back up very soon.',
    offer_duration_hours: '',
    offer_ends_at: null,
    binance_pay_id: '',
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
  const [savingField, setSavingField] = useState('');
  const [savedField, setSavedField] = useState('');
  const [testingBinance, setTestingBinance] = useState(false);

  useEffect(() => {
    loadProfiles();
    loadTransactions();
    loadBinanceStatus();
  }, [isDemoMode]);

  useEffect(() => {
    if (activeTab === 'members') loadProfiles();
    if (activeTab === 'transactions') loadTransactions();
    if (activeTab === 'payments' || activeTab === 'offer') {
      loadPaymentSettings();
      if (activeTab === 'payments') loadBinanceStatus();
    }
    if (activeTab === 'invites') loadInvites();
  }, [activeTab]);

  async function loadBinanceStatus() {
    if (isDemoMode) {
      setBinanceStatus({
        loading: false,
        configured: false,
        connected: false,
        total_estimated_usd: 0,
        total_usdt: 0,
        spot_usdt: 0,
        funding_usdt: 0,
        top_assets: [],
        error: 'Demo mode — connect live Binance API in Wallets & Binance API.',
      });
      return;
    }
    setBinanceStatus((prev) => ({ ...prev, loading: true }));
    try {
      const data = await fetchBinanceLiveStatus();
      setBinanceStatus({
        loading: false,
        configured: Boolean(data.configured),
        connected: Boolean(data.connected),
        total_estimated_usd: data.total_estimated_usd || 0,
        total_usdt: data.total_usdt || 0,
        spot_usdt: data.spot_usdt || 0,
        funding_usdt: data.funding_usdt || 0,
        earn_usdt: data.earn_usdt || 0,
        wallet_breakdown: data.wallet_breakdown || [],
        top_assets: data.top_assets || [],
        error: data.error || '',
      });
    } catch (err) {
      setBinanceStatus((prev) => ({
        ...prev,
        loading: false,
        connected: false,
        error: err.message || 'Failed to check Binance API.',
      }));
    }
  }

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
      setMessage({
        type: 'error',
        text: 'Failed to load transactions: ' + err.message,
      });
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
        original_price_usd: s.original_price_usd ?? 40,
        offer_enabled: s.offer_enabled !== false,
        offer_title: s.offer_title || 'CRAZY LIMITED-TIME DEAL',
        offer_reason: s.offer_reason || '',
        offer_duration_hours: '',
        offer_ends_at: s.offer_ends_at || null,
        binance_pay_id: s.binance_pay_id || '',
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
      setMessage({
        type: 'error',
        text: 'Failed to load payment settings: ' + err.message,
      });
    } finally {
      setLoadingPaySettings(false);
    }
  }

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
      setMessage({
        type: 'error',
        text: 'Please enter both Title and Detailed Content.',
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
        notify_users: form.notify_users,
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
          : form.notify_users && form.is_published
          ? 'New method published & Telegram Bot notification is being sent to all users!'
          : 'New method published successfully!',
      });
      resetForm();
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save: ' + err.message });
    } finally {
      setSaving(false);
      setUploadStatus('');
    }
  }

  async function handleBroadcastMethod(methodItem) {
    if (
      !window.confirm(
        `Send a Telegram Bot notification for "${methodItem.title}" to ALL registered users?`
      )
    )
      return;
    setBroadcastingId(methodItem.id);
    setMessage({ type: '', text: '' });
    try {
      const res = await broadcastMethodApi(methodItem.id);
      setMessage({ type: 'success', text: res.message });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBroadcastingId('');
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
      setMessage({
        type: 'error',
        text: 'Failed to update VIP status: ' + err.message,
      });
    }
  }

  async function handleSaveOfferSettings(e, clearTimer = false) {
    e?.preventDefault?.();
    setSavingPaySettings(true);
    setMessage({ type: '', text: '' });
    try {
      if (!isDemoMode) {
        await saveAdminPaymentSettings({
          offer_enabled: payForm.offer_enabled,
          offer_title: payForm.offer_title,
          offer_reason: payForm.offer_reason,
          original_price_usd: Number(payForm.original_price_usd) || 40,
          vip_price_usd: Number(payForm.vip_price_usd) || 20,
          offer_duration_hours: clearTimer ? '' : payForm.offer_duration_hours,
          clear_timer: clearTimer,
        });
        await loadPaymentSettings();
      }
      setMessage({
        type: 'success',
        text: clearTimer
          ? 'Countdown timer cleared!'
          : 'Special Offer & Countdown Timer updated live on Pricing Page!',
      });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save offer: ' + err.message });
    } finally {
      setSavingPaySettings(false);
    }
  }

  async function handleSaveSingleAddress(fieldKey, label) {
    setSavingField(fieldKey);
    setMessage({ type: '', text: '' });
    try {
      if (!isDemoMode) {
        await saveAdminPaymentSettings({ [fieldKey]: payForm[fieldKey] });
      }
      setSavedField(fieldKey);
      setMessage({ type: 'success', text: `${label} saved!` });
      setTimeout(() => setSavedField(''), 2000);
    } catch (err) {
      setMessage({ type: 'error', text: `Failed to save ${label}: ${err.message}` });
    } finally {
      setSavingField('');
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
          binance_pay_id: payForm.binance_pay_id,
          bep20_address: payForm.bep20_address,
          trc20_address: payForm.trc20_address,
          erc20_address: payForm.erc20_address,
          binance_api_key: payForm.binance_api_key,
          binance_api_secret: payForm.binance_api_secret,
        });
        await Promise.all([loadPaymentSettings(), loadBinanceStatus()]);
      }
      setMessage({
        type: 'success',
        text: 'Wallet addresses & Binance API settings saved securely!',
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
      await loadBinanceStatus();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      await loadBinanceStatus();
    } finally {
      setTestingBinance(false);
    }
  }

  async function handleReverifyTx(txId) {
    setMessage({ type: '', text: '' });
    try {
      const res = await reverifyTransactionApi(txId);
      setMessage({ type: res.verified ? 'success' : 'error', text: res.message });
      await Promise.all([loadTransactions(), loadProfiles(), loadBinanceStatus()]);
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

  const NAV_SECTIONS = [
    {
      group: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard & Balance', icon: LayoutDashboard },
      ],
    },
    {
      group: 'Content',
      items: [
        { id: 'methods', label: `Methods (${methods.length})`, icon: FileText },
      ],
    },
    {
      group: 'Members',
      items: [
        { id: 'members', label: `Users (${liveUserCounts.total})`, icon: Users },
        { id: 'invites', label: 'VIP Invite Links', icon: Gift },
      ],
    },
    {
      group: 'Finance & Binance',
      items: [
        { id: 'offer', label: 'Special Offer & Timer', icon: Flame },
        {
          id: 'transactions',
          label: `Transactions (${transactions.length})`,
          icon: Receipt,
        },
        { id: 'payments', label: 'Wallets & Binance API', icon: Wallet },
      ],
    },
  ];

  const ALL_FLAT_TABS = NAV_SECTIONS.flatMap((s) => s.items);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Bar */}
      <div className="mb-6 flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Nexvora Admin Center
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Organized control panel for Methods, Users, VIP Invites, Crypto Deposits & Live Binance API.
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

      {/* Mobile Horizontal Navigation Pills (< lg) */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {ALL_FLAT_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => switchAdminTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-gold-400 text-obsidian-950 shadow-gold'
                  : 'border border-white/10 bg-obsidian-900 text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Sidebar + Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Desktop Grouped Sidebar (lg+) */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="glass-panel sticky top-24 space-y-5 rounded-2xl p-4 shadow-card">
            {NAV_SECTIONS.map((sec) => (
              <div key={sec.group}>
                <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                  {sec.group}
                </p>
                <div className="space-y-1">
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => switchAdminTab(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                          active
                            ? 'bg-gold-400/15 text-gold-300 border border-gold-400/40 shadow-gold'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Sidebar Mini Live Binance Indicator */}
            <div className="rounded-xl border border-white/10 bg-obsidian-950/70 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-400">Binance API</span>
                {binanceStatus.loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-400" />
                ) : binanceStatus.connected ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-rose-400">
                    <span className="h-2 w-2 rounded-full bg-rose-400" />
                    Offline
                  </span>
                )}
              </div>
              {binanceStatus.connected && (
                <p className="mt-1.5 font-display text-base font-extrabold text-gold-300">
                  ${binanceStatus.total_estimated_usd.toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Right Main Section Area */}
        <div className="min-w-0 lg:col-span-9">
          {message.text && (
            <div
              className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                message.type === 'error'
                  ? 'border-red-500/30 bg-red-500/10 text-red-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {message.type === 'success' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
              <button onClick={() => setMessage({ type: '', text: '' })}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ============================================================
              SECTION 1: OVERVIEW DASHBOARD & LIVE BINANCE BALANCE
             ============================================================ */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  Live Overview
                </h2>
                <button
                  onClick={() => {
                    loadProfiles();
                    loadTransactions();
                    loadBinanceStatus();
                    if (!isDemoMode) onMethodsChanged?.();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-obsidian-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-white"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      loadingProfiles || loadingTx || binanceStatus.loading
                        ? 'animate-spin text-gold-400'
                        : ''
                    }`}
                  />
                  <span>Refresh</span>
                </button>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <div className="glass-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Total Users</span>
                    <Users className="h-4 w-4 text-gold-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {liveUserCounts.total}
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Paid VIP Users</span>
                    <UserCheck className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-emerald-300 sm:text-3xl">
                    {liveUserCounts.paid}
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Free Users</span>
                    <UserX className="h-4 w-4 text-slate-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-slate-200 sm:text-3xl">
                    {liveUserCounts.free}
                  </p>
                </div>

                <div className="glass-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Verified Sales</span>
                    <DollarSign className="h-4 w-4 text-gold-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-gold-300 sm:text-3xl">
                    ${stats.total_revenue_usd || 0}
                  </p>
                </div>
              </div>

              {/* LIVE BINANCE API STATUS & TOTAL BALANCE CARD */}
              <div className="relative overflow-hidden rounded-3xl border border-[#F3BA2F]/35 bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-[#1a1506] p-5 shadow-card sm:p-7">
                <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#F3BA2F]/15 blur-3xl" />

                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <BnbLogo className="h-11 w-11 shrink-0" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-extrabold text-white">
                          Binance Live Wallet & API
                        </h2>
                        {binanceStatus.loading ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-300">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Checking...
                          </span>
                        ) : binanceStatus.connected ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                            <Wifi className="h-3 w-3" />
                            API Connected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                            <WifiOff className="h-3 w-3" />
                            Not Connected
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Real-time Spot + Funding balance & auto-deposit verification status
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={loadBinanceStatus}
                      disabled={binanceStatus.loading}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#F3BA2F]/60 hover:bg-[#F3BA2F]/15"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          binanceStatus.loading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Refresh Balance</span>
                    </button>
                    <button
                      onClick={() => switchAdminTab('payments')}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#F3BA2F] px-3.5 py-2 text-xs font-extrabold text-obsidian-950 transition hover:brightness-110"
                    >
                      <span>API Settings</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {binanceStatus.connected ? (
                  <div className="relative mt-6 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-[#F3BA2F]/30 bg-obsidian-950/80 p-4">
                        <p className="text-xs text-slate-400">
                          Total Estimated Balance
                        </p>
                        <p className="mt-1 font-display text-3xl font-extrabold text-[#F3BA2F]">
                          ${binanceStatus.total_estimated_usd.toLocaleString()}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Spot + Funding Wallets
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-obsidian-950/75 p-4">
                        <div className="flex items-center gap-1.5 text-xs text-slate-400">
                          <UsdtLogo className="h-4 w-4" />
                          <span>Total USDT Balance</span>
                        </div>
                        <p className="mt-1 font-display text-2xl font-extrabold text-emerald-300">
                          ${binanceStatus.total_usdt.toLocaleString()}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Spot: ${binanceStatus.spot_usdt} • Funding: $
                          {binanceStatus.funding_usdt}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-obsidian-950/75 p-4">
                        <p className="text-xs text-slate-400">
                          Auto-Verify Status
                        </p>
                        <p className="mt-1 text-lg font-extrabold text-emerald-300">
                          Active & Ready
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Instant USDT deposit checks enabled
                        </p>
                      </div>
                    </div>

                    {binanceStatus.wallet_breakdown?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11px] font-semibold text-slate-400">
                          Wallets:
                        </span>
                        {binanceStatus.wallet_breakdown.map((w) => (
                          <span
                            key={w.wallet}
                            className="rounded-lg border border-[#F3BA2F]/25 bg-obsidian-950/80 px-2.5 py-1 font-mono text-xs text-slate-200"
                          >
                            <b className="text-white">{w.wallet}:</b>{' '}
                            <span className="text-[#F3BA2F]">${w.usd}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {binanceStatus.top_assets?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11px] font-semibold text-slate-400">
                          Top Assets:
                        </span>
                        {binanceStatus.top_assets.map((a) => (
                          <span
                            key={a.asset}
                            className="rounded-lg border border-white/10 bg-obsidian-950/80 px-2.5 py-1 font-mono text-xs text-slate-200"
                          >
                            <b className="text-white">{a.asset}:</b> {a.amount}{' '}
                            <span className="text-emerald-300">(${a.usd})</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
                    <p className="font-bold">Binance API Not Connected</p>
                    <p className="mt-1 opacity-90">
                      {binanceStatus.error ||
                        'Add your Read-Only Binance API Key & Secret under Wallets & Binance API to see your live total balance and enable auto-verification.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="grid gap-3 sm:grid-cols-3">
                <button
                  onClick={() => switchAdminTab('methods')}
                  className="glass-panel group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-gold-400/50"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      Add / Manage Methods
                    </p>
                    <p className="text-xs text-slate-400">
                      {methods.length} methods published
                    </p>
                  </div>
                  <PlusCircle className="h-5 w-5 text-gold-400 transition group-hover:scale-110" />
                </button>

                <button
                  onClick={() => switchAdminTab('invites')}
                  className="glass-panel group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-gold-400/50"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      VIP Invite Links
                    </p>
                    <p className="text-xs text-slate-400">
                      Auto-activate VIP on login
                    </p>
                  </div>
                  <Gift className="h-5 w-5 text-gold-400 transition group-hover:scale-110" />
                </button>

                <button
                  onClick={() => switchAdminTab('transactions')}
                  className="glass-panel group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-gold-400/50"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      Deposit Transactions
                    </p>
                    <p className="text-xs text-slate-400">
                      {stats.pending_tx_count || 0} pending •{' '}
                      {stats.verified_tx_count || 0} verified
                    </p>
                  </div>
                  <Receipt className="h-5 w-5 text-gold-400 transition group-hover:scale-110" />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================
              SECTION 2: METHODS & VIDEOS
             ============================================================ */}
          {activeTab === 'methods' && (
            <div className="space-y-6">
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
                      onChange={(e) =>
                        setForm((p) => ({ ...p, title: e.target.value }))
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
                          setForm((p) => ({ ...p, access_tier: 'free' }))
                        }
                        className={`rounded-xl border px-3.5 py-3 text-left transition ${
                          form.access_tier === 'free'
                            ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                            : 'border-white/10 bg-obsidian-900 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <p className="text-sm font-bold">Free Plan ($0)</p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          Requires Telegram login
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, access_tier: 'vip' }))
                        }
                        className={`rounded-xl border px-3.5 py-3 text-left transition ${
                          form.access_tier !== 'free'
                            ? 'border-gold-400/60 bg-gold-400/15 text-gold-200'
                            : 'border-white/10 bg-obsidian-900 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <p className="text-sm font-bold">VIP Paid Plan ($20)</p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          Paid VIP members only
                        </p>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Short Summary (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.summary}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, summary: e.target.value }))
                      }
                      placeholder="1-line teaser"
                      className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Detailed Method Instructions *
                    </label>
                    <textarea
                      required
                      rows={7}
                      value={form.content}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, content: e.target.value }))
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

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-white/10 bg-obsidian-950/70 px-4 py-4 text-center transition hover:border-gold-400/40">
                      <Upload className="mb-1.5 h-5 w-5 text-gold-400" />
                      <span className="text-sm font-medium text-white">
                        {videoFile
                          ? videoFile.name
                          : 'Select video file from your device'}
                      </span>
                      <span className="mt-0.5 text-xs text-slate-400">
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

                  <div className="space-y-2.5">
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

                    {!editingId && (
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-gold-200">
                        <input
                          type="checkbox"
                          checked={form.notify_users}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              notify_users: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded accent-gold-400"
                        />
                        <span className="inline-flex items-center gap-1.5">
                          <Bell className="h-4 w-4 text-gold-400" />
                          Notify all registered Telegram users automatically via Bot
                        </span>
                      </label>
                    )}
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="submit"
                      disabled={saving}
                      className="gold-btn flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm disabled:opacity-60"
                    >
                      {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>
                        {uploadStatus ||
                          (editingId ? 'Save Changes' : 'Publish Method')}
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

              <div className="glass-panel rounded-2xl p-5 shadow-card">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-white">
                    All Uploaded Methods ({methods.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => !isDemoMode && onMethodsChanged?.()}
                    title="Refresh methods"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-obsidian-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>

                {methods.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-400">
                    No methods added yet.
                  </p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2">
                    {methods.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-white/10 bg-obsidian-900/90 p-4"
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          {m.access_tier === 'free' ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              FREE
                            </span>
                          ) : (
                            <span className="rounded bg-gold-400/15 px-2 py-0.5 text-[10px] font-bold text-gold-300">
                              VIP
                            </span>
                          )}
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
                                Copied!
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
                            Promo
                          </button>
                          <button
                            onClick={() => handleBroadcastMethod(m)}
                            disabled={broadcastingId === m.id || isDemoMode}
                            title="Notify all Telegram users via Bot"
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-400 hover:text-obsidian-950 disabled:opacity-50"
                          >
                            {broadcastingId === m.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Bell className="h-3.5 w-3.5" />
                            )}
                            Notify
                          </button>
                          <button
                            onClick={() => onPreviewMethod(m)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleEditClick(m)}
                            className="inline-flex items-center gap-1 rounded-lg bg-gold-400/10 px-2.5 py-1.5 text-xs text-gold-300 hover:bg-gold-400/20"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(m)}
                            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================
              SECTION 3: USERS (FREE / PAID + BULK CONTROLS)
             ============================================================ */}
          {activeTab === 'members' && (
            <div className="glass-panel overflow-hidden rounded-2xl shadow-card">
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
                    { id: 'paid', label: `Paid VIP (${liveUserCounts.paid})` },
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

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Search name, @username, ID..."
                      className="w-full rounded-xl border border-white/10 bg-obsidian-900 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={loadProfiles}
                    disabled={loadingProfiles}
                    title="Refresh users"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-obsidian-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        loadingProfiles ? 'animate-spin text-gold-400' : ''
                      }`}
                    />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                </div>
              </div>

              {loadingProfiles ? (
                <div className="flex items-center justify-center py-14">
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
                                {p.telegram_username
                                  ? `@${p.telegram_username}`
                                  : ''}{' '}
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
                                    {p.telegram_username
                                      ? `@${p.telegram_username}`
                                      : ''}{' '}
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

          {/* ============================================================
              SECTION 4: VIP INVITE LINKS
             ============================================================ */}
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
                  Anyone who opens this link and logs in with Telegram automatically receives Lifetime VIP!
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
                <div className="flex items-center justify-between gap-2 border-b border-white/10 p-5">
                  <h3 className="text-base font-bold text-white">
                    Created VIP Invite Links ({invites.length})
                  </h3>
                  <button
                    type="button"
                    onClick={loadInvites}
                    disabled={loadingInvites}
                    title="Refresh invite links"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-obsidian-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        loadingInvites ? 'animate-spin text-gold-400' : ''
                      }`}
                    />
                    <span>Refresh</span>
                  </button>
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
                      const exhausted =
                        inv.max_uses > 0 && inv.used_count >= inv.max_uses;
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white">
                                {inv.label}
                              </span>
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

          {/* ============================================================
              SECTION 4.5: SPECIAL OFFER & LIVE COUNTDOWN TIMER
             ============================================================ */}
          {activeTab === 'offer' && (
            <div className="glass-panel rounded-2xl p-5 shadow-card sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                    <Flame className="h-5 w-5 text-gold-400" />
                    <span>Pricing Page Special Offer & Countdown Timer</span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Set a custom Offer Name, Reason, Previous Price, Offer Price, and Duration (in hours) to display a live HH:MM:SS clock on the Pricing Page.
                  </p>
                </div>

                {payForm.offer_ends_at && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      Ends: {new Date(payForm.offer_ends_at).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {loadingPaySettings ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-gold-400" />
                </div>
              ) : (
                <form onSubmit={handleSaveOfferSettings} className="space-y-5">
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-obsidian-900/80 px-4 py-3 text-sm font-bold text-white">
                    <input
                      type="checkbox"
                      checked={payForm.offer_enabled}
                      onChange={(e) =>
                        setPayForm((p) => ({
                          ...p,
                          offer_enabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-gold-400"
                    />
                    <span>Enable Special Discount Offer on Pricing Page</span>
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Offer Name (Badge Title) *
                      </label>
                      <input
                        type="text"
                        required
                        value={payForm.offer_title}
                        onChange={(e) =>
                          setPayForm((p) => ({ ...p, offer_title: e.target.value }))
                        }
                        placeholder="e.g. EID SPECIAL OFFER / FLASH SALE"
                        className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Offer Duration in Hours (Live Clock)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={payForm.offer_duration_hours}
                          onChange={(e) =>
                            setPayForm((p) => ({
                              ...p,
                              offer_duration_hours: e.target.value,
                            }))
                          }
                          placeholder="e.g. 24 (starts fresh countdown)"
                          className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                        />
                        {payForm.offer_ends_at && (
                          <button
                            type="button"
                            onClick={() => handleSaveOfferSettings(null, true)}
                            className="shrink-0 rounded-xl border border-red-500/35 bg-red-500/10 px-3 text-xs font-bold text-red-300 hover:bg-red-500/20"
                          >
                            Clear Timer
                          </button>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[6, 12, 24, 48, 72].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() =>
                              setPayForm((p) => ({
                                ...p,
                                offer_duration_hours: String(h),
                              }))
                            }
                            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-gold-400/50 hover:text-gold-300"
                          >
                            {h} Hours
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Offer Reason / Description (Why this special offer is running)
                    </label>
                    <input
                      type="text"
                      value={payForm.offer_reason}
                      onChange={(e) =>
                        setPayForm((p) => ({ ...p, offer_reason: e.target.value }))
                      }
                      placeholder="e.g. Celebrating 1,000+ VIP members! Grab Lifetime Access before price returns to $40."
                      className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold-400/60"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Original Price (Strikethrough $) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={payForm.original_price_usd}
                        onChange={(e) =>
                          setPayForm((p) => ({
                            ...p,
                            original_price_usd: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-400/60"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        Current Offer Price ($) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={payForm.vip_price_usd}
                        onChange={(e) =>
                          setPayForm((p) => ({
                            ...p,
                            vip_price_usd: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-gold-400/40 bg-obsidian-900 px-4 py-2.5 text-sm font-bold text-gold-300 outline-none focus:border-gold-400"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingPaySettings}
                    className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm shadow-gold disabled:opacity-60"
                  >
                    {savingPaySettings && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Save Special Offer & Start Live Countdown</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ============================================================
              SECTION 5: TRANSACTIONS
             ============================================================ */}
          {activeTab === 'transactions' && (
            <div className="glass-panel overflow-hidden rounded-2xl shadow-card">
              <div className="flex items-center justify-between border-b border-white/10 p-5">
                <div>
                  <h2 className="text-base font-bold text-white">
                    Crypto Deposit Transactions
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    All Binance Auto-Verified and Pending user deposits.
                  </p>
                </div>
                <button
                  onClick={loadTransactions}
                  disabled={loadingTx}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-obsidian-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-gold-400/40 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      loadingTx ? 'animate-spin text-gold-400' : ''
                    }`}
                  />
                  Refresh
                </button>
              </div>

              {loadingTx ? (
                <div className="flex items-center justify-center py-14">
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
                      <div className="flex min-w-0 items-start gap-3">
                        <MemberAvatar member={tx} />
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white">
                              {tx.full_name}
                            </span>
                            {tx.telegram_username && (
                              <span className="font-mono text-xs text-gold-300">
                                @{tx.telegram_username}
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                tx.status === 'verified'
                                  ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                                  : tx.status === 'rejected'
                                  ? 'border border-red-400/40 bg-red-500/15 text-red-300'
                                  : 'border border-amber-400/40 bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {tx.status === 'verified'
                                ? tx.verification_method === 'binance_auto'
                                  ? 'AUTO-VERIFIED'
                                  : 'APPROVED'
                                : tx.status.toUpperCase()}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-300">
                              <UsdtLogo className="h-3.5 w-3.5" />
                              ${tx.amount} {tx.coin}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2 py-0.5 text-[11px] font-bold text-slate-200">
                              <NetworkIcon network={tx.network} className="h-3.5 w-3.5" />
                              {tx.network}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(tx.created_at).toLocaleString()}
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
                            <p className="text-[11px] text-slate-400">
                              {tx.binance_note}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setPromoTx(tx)}
                          className="inline-flex items-center gap-1 rounded-xl border border-gold-400/40 bg-gold-400/15 px-3 py-2 text-xs font-bold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span>Share Proof</span>
                        </button>

                        {tx.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleReverifyTx(tx.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-gold-400/40 bg-gold-400/10 px-3 py-2 text-xs font-bold text-gold-300 hover:bg-gold-400/20"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Re-Verify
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
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              SECTION 6: WALLETS & BINANCE API SETTINGS
             ============================================================ */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              {/* Live Connection Status Banner */}
              <div
                className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                  binanceStatus.connected
                    ? 'border-emerald-400/40 bg-emerald-500/10'
                    : 'border-amber-400/35 bg-amber-500/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  {binanceStatus.connected ? (
                    <Wifi className="h-6 w-6 shrink-0 text-emerald-400" />
                  ) : (
                    <WifiOff className="h-6 w-6 shrink-0 text-amber-300" />
                  )}
                  <div>
                    <p className="text-sm font-extrabold text-white">
                      {binanceStatus.connected
                        ? `Binance API Connected — Total Balance: $${binanceStatus.total_estimated_usd.toLocaleString()} (USDT: $${binanceStatus.total_usdt.toLocaleString()})`
                        : 'Binance API Not Connected Yet'}
                    </p>
                    <p className="text-xs text-slate-300">
                      {binanceStatus.connected
                        ? 'Auto-deposit verification is live for BEP20, TRC20 & ERC20 USDT.'
                        : binanceStatus.error ||
                          'Enter your Binance Read-Only API Key & Secret below and click Test Connection.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={testingBinance || isDemoMode}
                  onClick={handleTestBinance}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gold-400/50 bg-gold-400/15 px-4 py-2.5 text-xs font-extrabold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950 disabled:opacity-50"
                >
                  {testingBinance ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>Check Binance API</span>
                </button>
              </div>

              <div className="glass-panel rounded-2xl p-5 shadow-card sm:p-7">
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
                            setPayForm((p) => ({
                              ...p,
                              vip_price_usd: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-white/10 bg-obsidian-900 px-4 py-2.5 text-sm text-white outline-none focus:border-gold-400/60"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 rounded-2xl border border-white/10 bg-obsidian-900/60 p-4 sm:p-5">
                      <h3 className="text-sm font-bold text-gold-300">
                        Binance Pay ID & USDT Deposit Addresses
                      </h3>

                      <div>
                        <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-200">
                          <BnbLogo className="h-5 w-5" />
                          <span>Binance Pay ID (0% Fee • Instant Auto-Verify)</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={payForm.binance_pay_id}
                            onChange={(e) =>
                              setPayForm((p) => ({
                                ...p,
                                binance_pay_id: e.target.value,
                              }))
                            }
                            placeholder="e.g. 523489012"
                            className="w-full rounded-xl border border-[#F3BA2F]/35 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-[#F3BA2F]"
                          />
                          <button
                            type="button"
                            disabled={savingField === 'binance_pay_id'}
                            onClick={() =>
                              handleSaveSingleAddress('binance_pay_id', 'Binance Pay ID')
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#F3BA2F]/50 bg-[#F3BA2F]/15 px-3.5 py-2.5 text-xs font-bold text-[#F3BA2F] transition hover:bg-[#F3BA2F] hover:text-obsidian-950 disabled:opacity-50"
                          >
                            {savingField === 'binance_pay_id' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : savedField === 'binance_pay_id' ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Saved</span>
                              </>
                            ) : (
                              <span>Save</span>
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-200">
                          <BnbLogo className="h-5 w-5" />
                          <span>Binance BEP20 (BNB Smart Chain) Address</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={payForm.bep20_address}
                            onChange={(e) =>
                              setPayForm((p) => ({
                                ...p,
                                bep20_address: e.target.value,
                              }))
                            }
                            placeholder="0x..."
                            className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-[#F3BA2F]/70"
                          />
                          <button
                            type="button"
                            disabled={savingField === 'bep20_address'}
                            onClick={() =>
                              handleSaveSingleAddress('bep20_address', 'BEP20 Address')
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-gold-400/40 bg-gold-400/15 px-3.5 py-2.5 text-xs font-bold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950 disabled:opacity-50"
                          >
                            {savingField === 'bep20_address' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : savedField === 'bep20_address' ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Saved</span>
                              </>
                            ) : (
                              <span>Save</span>
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-200">
                          <TronLogo className="h-5 w-5" />
                          <span>TRC20 (TRON Network) Address</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={payForm.trc20_address}
                            onChange={(e) =>
                              setPayForm((p) => ({
                                ...p,
                                trc20_address: e.target.value,
                              }))
                            }
                            placeholder="T..."
                            className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-[#EF0027]/70"
                          />
                          <button
                            type="button"
                            disabled={savingField === 'trc20_address'}
                            onClick={() =>
                              handleSaveSingleAddress('trc20_address', 'TRC20 Address')
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-gold-400/40 bg-gold-400/15 px-3.5 py-2.5 text-xs font-bold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950 disabled:opacity-50"
                          >
                            {savingField === 'trc20_address' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : savedField === 'trc20_address' ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Saved</span>
                              </>
                            ) : (
                              <span>Save</span>
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-200">
                          <EthLogo className="h-5 w-5" />
                          <span>ERC20 (Ethereum Network) Address</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={payForm.erc20_address}
                            onChange={(e) =>
                              setPayForm((p) => ({
                                ...p,
                                erc20_address: e.target.value,
                              }))
                            }
                            placeholder="0x..."
                            className="w-full rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-[#627EEA]/70"
                          />
                          <button
                            type="button"
                            disabled={savingField === 'erc20_address'}
                            onClick={() =>
                              handleSaveSingleAddress('erc20_address', 'ERC20 Address')
                            }
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-gold-400/40 bg-gold-400/15 px-3.5 py-2.5 text-xs font-bold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950 disabled:opacity-50"
                          >
                            {savingField === 'erc20_address' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : savedField === 'erc20_address' ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Saved</span>
                              </>
                            ) : (
                              <span>Save</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 rounded-2xl border border-gold-400/25 bg-obsidian-900/60 p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-gold-300">
                          Binance API Credentials (Read-Only)
                        </h3>
                        {payForm.has_binance_api_key &&
                          payForm.has_binance_api_secret && (
                            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                              Saved ({payForm.binance_api_key_masked})
                            </span>
                          )}
                      </div>

                      <p className="text-xs text-slate-400">
                        In Binance → API Management, enable only{' '}
                        <b>"Enable Reading"</b> (never enable Withdrawals or
                        Trading).
                      </p>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                          Binance API Key{' '}
                          {payForm.has_binance_api_key
                            ? '(leave blank to keep current)'
                            : ''}
                        </label>
                        <input
                          type="text"
                          value={payForm.binance_api_key}
                          onChange={(e) =>
                            setPayForm((p) => ({
                              ...p,
                              binance_api_key: e.target.value,
                            }))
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
                          Binance API Secret{' '}
                          {payForm.has_binance_api_secret
                            ? '(leave blank to keep current)'
                            : ''}
                        </label>
                        <input
                          type="password"
                          value={payForm.binance_api_secret}
                          onChange={(e) =>
                            setPayForm((p) => ({
                              ...p,
                              binance_api_secret: e.target.value,
                            }))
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
                      {savingPaySettings && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      <span>Save Wallets & Binance API</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <MethodPromoPreviewModal
        method={promoPreviewMethod}
        onClose={() => setPromoPreviewMethod(null)}
      />

      <TransactionPromoModal
        transaction={promoTx}
        onClose={() => setPromoTx(null)}
      />
    </div>
  );
}

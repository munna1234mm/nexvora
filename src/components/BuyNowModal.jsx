import React, { useEffect, useState } from 'react';
import {
  X,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  Crown,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  QrCode,
  Zap,
} from 'lucide-react';
import { fetchPaymentConfig, verifyCryptoDepositApi } from '../lib/api';
import { NetworkIcon, UsdtLogo } from './CryptoIcons';

const NETWORKS = [
  {
    id: 'BINANCE_PAY',
    label: 'Binance Pay',
    name: '0% Fee • Instant',
    accent: 'border-[#F3BA2F]/70 bg-[#F3BA2F]/15',
  },
  {
    id: 'BEP20',
    label: 'BEP20',
    name: 'BNB Smart Chain',
    accent: 'border-[#F3BA2F]/60 bg-[#F3BA2F]/12',
  },
  {
    id: 'TRC20',
    label: 'TRC20',
    name: 'TRON Network',
    accent: 'border-[#EF0027]/60 bg-[#EF0027]/12',
  },
  {
    id: 'ERC20',
    label: 'ERC20',
    name: 'Ethereum',
    accent: 'border-[#627EEA]/60 bg-[#627EEA]/12',
  },
];

export default function BuyNowModal({
  isOpen,
  onClose,
  onUpgraded,
  isDemoMode,
}) {
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [config, setConfig] = useState({
    vip_price_usd: 20,
    addresses: { BINANCE_PAY: '', BEP20: '', TRC20: '', ERC20: '' },
    autoVerifyEnabled: false,
  });
  const [selectedNet, setSelectedNet] = useState('BINANCE_PAY');
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [txid, setTxid] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setResult(null);
      setTxid('');
      setShowQr(false);
      return;
    }
    loadConfig();
  }, [isOpen]);

  async function loadConfig() {
    setLoadingConfig(true);
    try {
      if (isDemoMode) {
        setConfig({
          vip_price_usd: 20,
          addresses: {
            BEP20: '0xDemoBEP20AddressConfiguredInAdminPanel',
            TRC20: 'TDemoTRC20AddressConfiguredInAdminPanel',
            ERC20: '0xDemoERC20AddressConfiguredInAdminPanel',
          },
          autoVerifyEnabled: true,
        });
      } else {
        const data = await fetchPaymentConfig();
        setConfig(data);
        const firstConfigured = NETWORKS.find((n) => data.addresses?.[n.id]);
        if (firstConfigured) setSelectedNet(firstConfigured.id);
      }
    } catch {
      // keep defaults
    } finally {
      setLoadingConfig(false);
    }
  }

  if (!isOpen) return null;

  const activeNetObj =
    NETWORKS.find((n) => n.id === selectedNet) || NETWORKS[0];
  const activeAddress = config.addresses?.[selectedNet] || '';
  const hasAnyAddress = Boolean(
    config.addresses?.BINANCE_PAY ||
      config.addresses?.BEP20 ||
      config.addresses?.TRC20 ||
      config.addresses?.ERC20
  );
  const isBinancePay = selectedNet === 'BINANCE_PAY';

  function handleCopyAddress() {
    if (!activeAddress) return;
    navigator.clipboard?.writeText(activeAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleVerify(e) {
    e.preventDefault();
    if (!txid.trim() || txid.trim().length < 6) {
      setResult({
        type: 'error',
        text: isBinancePay
          ? 'Please paste a valid Binance Pay Order ID.'
          : 'Please paste a valid Transaction Hash (TxID).',
      });
      return;
    }

    setVerifying(true);
    setResult(null);
    try {
      if (isDemoMode) {
        setResult({
          type: 'success',
          text: 'Demo Mode: Deposit verified! Connect live backend + Binance API for real auto-verification.',
        });
        return;
      }

      const res = await verifyCryptoDepositApi({
        network: selectedNet,
        txid: txid.trim(),
      });

      if (res.verified) {
        setResult({ type: 'success', text: res.message });
        onUpgraded?.(res.user);
      } else {
        setResult({ type: 'pending', text: res.message });
      }
    } catch (err) {
      setResult({
        type: 'error',
        text: err.message || 'Verification failed. Please check your TxID.',
      });
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-3 backdrop-blur-md sm:p-4">
      <div className="glass-panel relative my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-gold-400/40 p-5 shadow-gold sm:p-7">
        {/* Top Glowing Accent */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gold-400/15 blur-3xl" />

        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/5 p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header with USDT Coin Pill */}
        <div className="relative mb-5">
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-400/15 px-3 py-1 text-[11px] font-extrabold tracking-wide text-gold-300">
            <Crown className="h-3.5 w-3.5" />
            <span>NEXVORA VIP — CRYPTO DEPOSIT</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-extrabold text-white sm:text-2xl">
              Deposit Exactly
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 font-display text-lg font-extrabold text-emerald-300">
              <UsdtLogo className="h-5 w-5" />
              <span>${config.vip_price_usd} USDT</span>
            </span>
          </div>

          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
            <Zap className="h-3.5 w-3.5 shrink-0 text-gold-400" />
            <span>
              {config.autoVerifyEnabled
                ? 'Instant Binance API Auto-Verification is LIVE — VIP unlocks automatically!'
                : 'Send USDT to the selected address and submit your TxID below.'}
            </span>
          </p>
        </div>

        {loadingConfig ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
          </div>
        ) : !hasAnyAddress ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center text-sm text-amber-200">
            <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-amber-300" />
            <p className="font-bold">Deposit Addresses Not Configured Yet</p>
            <p className="mt-1 text-xs text-amber-200/80">
              Admin needs to add BEP20 / TRC20 / ERC20 wallet addresses in Admin
              Panel → Wallets & Binance API.
            </p>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="relative space-y-4">
            {/* Step 1: Select Network with Official Crypto Logos */}
            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Step 1 — Choose Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {NETWORKS.map((net) => {
                  const available = Boolean(config.addresses?.[net.id]);
                  const active = selectedNet === net.id;
                  return (
                    <button
                      key={net.id}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        setSelectedNet(net.id);
                        setCopied(false);
                      }}
                      className={`relative flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                        active
                          ? `${net.accent} text-white shadow-gold`
                          : available
                          ? 'border-white/10 bg-obsidian-900/90 text-slate-300 hover:border-white/25'
                          : 'cursor-not-allowed border-white/5 bg-obsidian-950/60 opacity-45'
                      }`}
                    >
                      <div className="relative mb-2">
                        <NetworkIcon network={net.id} className="h-9 w-9" />
                        <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-obsidian-950">
                          <UsdtLogo className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="text-xs font-extrabold sm:text-sm">
                        {net.label}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-400">
                        {available ? net.name : 'Unavailable'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Deposit Address Box with Network Logo + Copy + QR Toggle */}
            <div className="rounded-2xl border border-gold-400/25 bg-obsidian-950/90 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <NetworkIcon network={selectedNet} className="h-6 w-6" />
                  <div>
                    <p className="text-xs font-extrabold text-white">
                      {isBinancePay
                        ? 'Official Binance Pay ID'
                        : `USDT (${activeNetObj.label}) Address`}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {activeNetObj.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowQr((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-gold-400/40 hover:text-white"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>{showQr ? 'Hide QR' : 'QR'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1 rounded-lg bg-gold-400/20 px-3 py-1.5 text-[11px] font-extrabold text-gold-200 transition hover:bg-gold-400 hover:text-obsidian-950"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {showQr && activeAddress && (
                <div className="mb-3 flex justify-center rounded-xl bg-white p-3">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                      activeAddress
                    )}`}
                    alt={`${selectedNet} QR Code`}
                    className="h-36 w-36"
                  />
                </div>
              )}

              <div className="select-all break-all rounded-xl border border-white/10 bg-obsidian-900 px-3.5 py-3 font-mono text-xs text-white">
                {activeAddress}
              </div>

              <p className="mt-2.5 text-[11px] leading-relaxed text-amber-300/90">
                {isBinancePay ? (
                  <>
                    ⚡ Open Binance App → <b>Pay → Send → Binance ID</b>, enter
                    this ID and send <b>${config.vip_price_usd} USDT</b> (0%
                    Fee!). Then paste your <b>Order ID</b> below.
                  </>
                ) : (
                  <>
                    ⚠️ Send only <b>USDT</b> via{' '}
                    <b>
                      {selectedNet} ({activeNetObj.name})
                    </b>
                    . Wrong network transfers cannot be recovered.
                  </>
                )}
              </p>
            </div>

            {/* Step 3: Paste TxID / Order ID */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isBinancePay
                  ? 'Step 2 — Paste Binance Pay Order ID'
                  : 'Step 2 — Paste Transaction Hash (TxID)'}
              </label>
              <input
                type="text"
                required
                value={txid}
                onChange={(e) => setTxid(e.target.value)}
                placeholder={
                  isBinancePay
                    ? 'Paste your Binance Pay Order ID here...'
                    : 'Paste your Binance / Wallet TxID here...'
                }
                className="w-full rounded-xl border border-white/15 bg-obsidian-900 px-4 py-3 font-mono text-xs text-white placeholder-slate-500 outline-none transition focus:border-gold-400"
              />
            </div>

            {result && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                  result.type === 'success'
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : result.type === 'pending'
                    ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                    : 'border-red-500/40 bg-red-500/15 text-red-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {result.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{result.text}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={verifying || !activeAddress}
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm shadow-gold disabled:opacity-60"
            >
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying Deposit on Binance...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify Deposit & Unlock VIP Now</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

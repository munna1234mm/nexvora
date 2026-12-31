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
  Wallet,
  Sparkles,
} from 'lucide-react';
import { fetchPaymentConfig, verifyCryptoDepositApi } from '../lib/api';

const NETWORKS = [
  { id: 'BEP20', label: 'BEP20', sub: 'BNB Smart Chain (Binance)' },
  { id: 'TRC20', label: 'TRC20', sub: 'TRON Network' },
  { id: 'ERC20', label: 'ERC20', sub: 'Ethereum Network' },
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
    addresses: { BEP20: '', TRC20: '', ERC20: '' },
    autoVerifyEnabled: false,
  });
  const [selectedNet, setSelectedNet] = useState('BEP20');
  const [copied, setCopied] = useState(false);
  const [txid, setTxid] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null); // { type: 'success' | 'pending' | 'error', text: string }

  useEffect(() => {
    if (!isOpen) {
      setResult(null);
      setTxid('');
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
        // Auto-select first network that has an address configured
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

  const activeAddress = config.addresses?.[selectedNet] || '';
  const hasAnyAddress = Boolean(
    config.addresses?.BEP20 || config.addresses?.TRC20 || config.addresses?.ERC20
  );

  function handleCopyAddress() {
    if (!activeAddress) return;
    navigator.clipboard?.writeText(activeAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleVerify(e) {
    e.preventDefault();
    if (!txid.trim() || txid.trim().length < 10) {
      setResult({
        type: 'error',
        text: 'Please paste a valid Transaction Hash (TxID).',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="glass-panel relative my-auto w-full max-w-lg rounded-2xl border border-gold-400/35 p-5 shadow-gold sm:p-7">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="mb-5">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-gold-400/35 bg-gold-400/10 px-3 py-1 text-xs font-bold text-gold-300">
            <Crown className="h-3.5 w-3.5" />
            <span>VIP LIFETIME CHECKOUT</span>
          </div>
          <h2 className="text-xl font-extrabold text-white sm:text-2xl">
            Pay{' '}
            <span className="gold-gradient-text">
              ${config.vip_price_usd} USDT
            </span>{' '}
            & Unlock Forever
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {config.autoVerifyEnabled
              ? '⚡ Instant Binance API Auto-Verification enabled — VIP activates automatically after deposit!'
              : 'Send USDT to the address below and submit your TxID for verification.'}
          </p>
        </div>

        {loadingConfig ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
          </div>
        ) : !hasAnyAddress ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-center text-sm text-amber-200">
            <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-amber-300" />
            <p className="font-bold">Deposit Addresses Not Configured Yet</p>
            <p className="mt-1 text-xs text-amber-200/80">
              Admin needs to add BEP20 / TRC20 / ERC20 wallet addresses from the
              Admin Panel → Payment & API Settings.
            </p>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {/* Step 1: Select Network */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-300">
                1. Select USDT Network
              </label>
              <div className="grid grid-cols-3 gap-2">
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
                      className={`rounded-xl border p-2.5 text-center transition ${
                        active
                          ? 'border-gold-400 bg-gold-400/15 text-white shadow-gold'
                          : available
                          ? 'border-white/10 bg-obsidian-900 text-slate-300 hover:border-gold-400/40'
                          : 'cursor-not-allowed border-white/5 bg-obsidian-950/60 text-slate-600'
                      }`}
                    >
                      <p className="text-sm font-extrabold">{net.label}</p>
                      <p className="mt-0.5 truncate text-[10px] opacity-80">
                        {available ? net.sub : 'Not set'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Copy Wallet Address */}
            <div className="rounded-2xl border border-gold-400/25 bg-obsidian-950/85 p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-gold-300">
                  <Wallet className="h-3.5 w-3.5" />
                  Send Exactly ${config.vip_price_usd} USDT ({selectedNet})
                </span>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-1 rounded-lg bg-gold-400/15 px-2.5 py-1 text-[11px] font-bold text-gold-300 transition hover:bg-gold-400 hover:text-obsidian-950"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Address
                    </>
                  )}
                </button>
              </div>

              <div className="break-all rounded-xl border border-white/10 bg-obsidian-900 px-3 py-2.5 font-mono text-xs text-white select-all">
                {activeAddress || 'No address configured for this network'}
              </div>

              <p className="mt-2 text-[11px] text-amber-300/90">
                ⚠️ Send only <b>USDT</b> via <b>{selectedNet}</b> network.
                Sending on the wrong network may result in permanent loss.
              </p>
            </div>

            {/* Step 3: Enter TxID for Auto-Verification */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                2. Paste Transaction Hash (TxID)
              </label>
              <input
                type="text"
                required
                value={txid}
                onChange={(e) => setTxid(e.target.value)}
                placeholder="Paste your Binance / Wallet TxID here..."
                className="w-full rounded-xl border border-white/15 bg-obsidian-900 px-3.5 py-3 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-gold-400"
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

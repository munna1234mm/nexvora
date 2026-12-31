const TOKEN_KEY = 'nexvora_vip_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

async function apiFetch(url, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchHealth() {
  return apiFetch('/api/health');
}

export async function fetchCurrentUser() {
  const data = await apiFetch('/api/auth/me');
  return data.user || null;
}

export async function startTelegramLogin() {
  return apiFetch('/api/auth/telegram/start', { method: 'POST' });
}

export async function checkTelegramLoginStatus(code) {
  return apiFetch(`/api/auth/telegram/status/${encodeURIComponent(code)}`);
}

export async function fetchMethods() {
  const data = await apiFetch('/api/methods');
  return data.methods || [];
}

export async function fetchMethodById(id) {
  const data = await apiFetch(`/api/methods/${encodeURIComponent(id)}`);
  return data.method;
}

export async function fetchMethodPreview(id) {
  const data = await apiFetch(`/api/methods/${encodeURIComponent(id)}/preview`);
  return data.method;
}

export async function uploadVideoFile(file) {
  const formData = new FormData();
  formData.append('video', file);
  return apiFetch('/api/admin/upload-video', {
    method: 'POST',
    body: formData,
  });
}

export async function createMethodApi(payload) {
  const data = await apiFetch('/api/admin/methods', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.method;
}

export async function updateMethodApi(id, payload) {
  const data = await apiFetch(`/api/admin/methods/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.method;
}

export async function deleteMethodApi(id) {
  return apiFetch(`/api/admin/methods/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function broadcastMethodApi(id) {
  return apiFetch(`/api/admin/methods/${encodeURIComponent(id)}/broadcast`, {
    method: 'POST',
  });
}

export async function fetchAdminUsers() {
  const data = await apiFetch('/api/admin/users');
  return data.users || [];
}

export async function toggleUserPremiumApi(userId, isPremium) {
  const data = await apiFetch(
    `/api/admin/users/${encodeURIComponent(userId)}/premium`,
    {
      method: 'PATCH',
      body: JSON.stringify({ is_premium: isPremium }),
    }
  );
  return data.user;
}

// ============================================================
// Crypto Payments & Binance Auto-Verification API
// ============================================================
export async function fetchPaymentConfig() {
  return apiFetch('/api/payments/config');
}

export async function verifyCryptoDepositApi({ network, txid }) {
  return apiFetch('/api/payments/verify', {
    method: 'POST',
    body: JSON.stringify({ network, txid }),
  });
}

export async function fetchAdminPaymentSettings() {
  const data = await apiFetch('/api/admin/payment-settings');
  return data.settings;
}

export async function saveAdminPaymentSettings(payload) {
  return apiFetch('/api/admin/payment-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function testBinanceApiConnection() {
  return apiFetch('/api/admin/payment-settings/test-binance', {
    method: 'POST',
  });
}

export async function fetchBinanceLiveStatus() {
  return apiFetch('/api/admin/binance-status');
}

export async function fetchAdminTransactions() {
  return apiFetch('/api/admin/transactions');
}

export async function reverifyTransactionApi(txId) {
  return apiFetch(
    `/api/admin/transactions/${encodeURIComponent(txId)}/reverify`,
    { method: 'POST' }
  );
}

export async function updateTransactionStatusApi(txId, status) {
  return apiFetch(
    `/api/admin/transactions/${encodeURIComponent(txId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

// ============================================================
// Bulk User VIP Control & Auto-VIP Invite Links API
// ============================================================
export async function bulkUpdateUsersPremiumApi(action) {
  return apiFetch('/api/admin/users/bulk-premium', {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

export async function checkInviteLinkApi(code) {
  return apiFetch(`/api/invites/${encodeURIComponent(code)}/check`);
}

export async function redeemInviteLinkApi(code) {
  return apiFetch(`/api/invites/${encodeURIComponent(code)}/redeem`, {
    method: 'POST',
  });
}

export async function fetchAdminInvitesApi() {
  const data = await apiFetch('/api/admin/invites');
  return data.invites || [];
}

export async function createAdminInviteApi({ label, max_uses }) {
  const data = await apiFetch('/api/admin/invites', {
    method: 'POST',
    body: JSON.stringify({ label, max_uses }),
  });
  return data.invite;
}

export async function toggleAdminInviteApi(id) {
  const data = await apiFetch(
    `/api/admin/invites/${encodeURIComponent(id)}/toggle`,
    { method: 'PATCH' }
  );
  return data.invite;
}

export async function deleteAdminInviteApi(id) {
  return apiFetch(`/api/admin/invites/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

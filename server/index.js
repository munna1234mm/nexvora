import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import pg from 'pg';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');

const app = express();
const PORT = process.env.PORT || 3000;

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
let TELEGRAM_BOT_USERNAME = (process.env.TELEGRAM_BOT_USERNAME || '')
  .trim()
  .replace(/^@/, '');
const JWT_SECRET =
  process.env.JWT_SECRET?.trim() || 'nexvora-vip-secret-change-in-render';
const TELEGRAM_WEBHOOK_SECRET =
  process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ||
  (TELEGRAM_BOT_TOKEN
    ? crypto
        .createHmac('sha256', JWT_SECRET)
        .update(`tg-webhook:${TELEGRAM_BOT_TOKEN}`)
        .digest('hex')
        .slice(0, 48)
    : '');
const ADMIN_TELEGRAM_IDS = (process.env.ADMIN_TELEGRAM_ID || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const SUPABASE_URL =
  process.env.SUPABASE_URL?.trim() ||
  process.env.VITE_SUPABASE_URL?.trim() ||
  '';
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  '';

const supabaseStorage =
  SUPABASE_URL && SUPABASE_SERVICE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    : null;

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
    })
  : null;

if (pool) {
  pool.on('error', (err) => {
    console.error('[DB Pool] Idle client error (auto-recovering):', err.message);
  });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 },
});

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '5mb' }));

function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    telegram_id: row.telegram_id,
    telegram_username: row.telegram_username,
    full_name: row.full_name,
    role: row.role,
    is_premium: row.is_premium,
    avatar_url: row.avatar_file_id ? `/api/avatar/${row.telegram_id}` : null,
    created_at: row.created_at,
  };
}

// Verified Telegram Animated Premium Emojis (<tg-emoji>)
const TG_EMOJI = {
  crown: '<tg-emoji emoji-id="5217822164362739968">👑</tg-emoji>',
  check: '<tg-emoji emoji-id="5206607081334906820">✔️</tg-emoji>',
  sparkle: '<tg-emoji emoji-id="5325547803936572038">✨</tg-emoji>',
  diamond: '<tg-emoji emoji-id="5471952986970267163">💎</tg-emoji>',
  rocket: '<tg-emoji emoji-id="5445284980978621387">🚀</tg-emoji>',
  bolt: '<tg-emoji emoji-id="5456140674028019486">⚡</tg-emoji>',
  party: '<tg-emoji emoji-id="5461151367559141950">🎉</tg-emoji>',
  warn: '<tg-emoji emoji-id="5447644880824181073">⚠️</tg-emoji>',
  pin: '<tg-emoji emoji-id="5397782960512444700">📌</tg-emoji>',
};

// Helper: Send Telegram message with animated Premium Emojis (+ optional inline buttons & automatic fallback)
async function sendTelegramMessage(chatId, text, replyMarkup = null) {
  if (!TELEGRAM_BOT_TOKEN) return false;
  const endpoint = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  const baseBody = {
    chat_id: chatId,
    parse_mode: 'HTML',
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  };
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...baseBody, text }),
    });
    const data = await res.json();
    if (data.ok) return true;
    if (text.includes('<tg-emoji')) {
      const fallbackText = text.replace(/<tg-emoji[^>]*>(.*?)<\/tg-emoji>/g, '$1');
      const retryRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...baseBody, text: fallbackText }),
      });
      const retryData = await retryRes.json();
      return Boolean(retryData.ok);
    }
    return false;
  } catch (err) {
    console.error('Telegram sendMessage error:', err.message);
    return false;
  }
}

// Broadcast a newly published method to all registered Telegram users (rate-limit safe)
async function broadcastNewMethodToAllUsers(method) {
  if (!pool || !TELEGRAM_BOT_TOKEN || !method) return { total: 0, sent: 0 };
  const { rows: users } = await pool.query(
    `select distinct telegram_id from public.vip_users where telegram_id is not null`
  );
  if (!users.length) return { total: 0, sent: 0 };

  const publicUrl = (
    process.env.PUBLIC_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    'https://nexvora.cv'
  )
    .trim()
    .replace(/\/$/, '');

  const methodUrl = `${publicUrl}/method/${method.id}`;
  const isFree = method.access_tier === 'free';
  const hasVideo = Boolean(method.video_url);

  const safeTitle = escapeHtmlAttr(method.title);
  const safeSummary = method.summary ? escapeHtmlAttr(method.summary) : '';

  const text =
    `${TG_EMOJI.crown} <b>NEW ${isFree ? 'FREE' : 'VIP'} METHOD ADDED ON NEXVORA VIP!</b> ${TG_EMOJI.sparkle}\n\n` +
    `${TG_EMOJI.pin} <b>${safeTitle}</b>\n` +
    (safeSummary ? `\n${TG_EMOJI.bolt} ${safeSummary}\n` : '') +
    (hasVideo ? `\n${TG_EMOJI.diamond} <b>Includes Exclusive HD Video Walkthrough!</b>\n` : '') +
    `\n${TG_EMOJI.check} Tested & 100% Working\n` +
    `${TG_EMOJI.rocket} Tap the button below to view this method now!`;

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: isFree ? '🎁 Open Free Method' : '👑 Open VIP Method',
          url: methodUrl,
        },
      ],
    ],
  };

  let sent = 0;
  for (const u of users) {
    const ok = await sendTelegramMessage(u.telegram_id, text, replyMarkup);
    if (ok) sent += 1;
    // Stay safely under Telegram's 30 messages/sec broadcast limit
    await new Promise((r) => setTimeout(r, 45));
  }
  console.log(
    `[Broadcast] Method "${method.title}" notified ${sent}/${users.length} Telegram users.`
  );
  return { total: users.length, sent };
}

// Helper: Fetch user's Telegram profile photo file_id
async function fetchTelegramAvatarFileId(telegramUserId) {
  if (!TELEGRAM_BOT_TOKEN || !telegramUserId) return null;
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUserProfilePhotos?user_id=${telegramUserId}&limit=1`
    );
    const data = await res.json();
    const photos = data?.result?.photos?.[0];
    if (!photos || photos.length === 0) return null;
    // Pick medium/best photo size
    const best = photos[Math.min(1, photos.length - 1)] || photos[0];
    return best?.file_id || null;
  } catch {
    return null;
  }
}

// Core handler for incoming Telegram messages (Webhook & local Polling)
async function handleTelegramMessage(message) {
  if (!message || !message.text || !message.from || !pool) return;

  const text = message.text.trim();
  const from = message.from;
  const chatId = message.chat.id;

  if (text.startsWith('/start login_')) {
    const code = text.replace('/start login_', '').trim();
    const { rows: sessionRows } = await pool.query(
      `select code, status, expires_at from public.telegram_login_sessions where code = $1`,
      [code]
    );

    const session = sessionRows[0];
    if (
      !session ||
      session.status !== 'pending' ||
      new Date(session.expires_at) < new Date()
    ) {
      await sendTelegramMessage(
        chatId,
        `${TG_EMOJI.warn} <b>Login Session Expired</b>\n\n` +
          `${TG_EMOJI.pin} This login link has expired or was already used.\n\n` +
          `${TG_EMOJI.rocket} Please return to <b>Nexvora VIP</b> and tap <b>Login with Telegram</b> again.`
      );
      return;
    }

    const fullName =
      [from.first_name, from.last_name].filter(Boolean).join(' ') ||
      from.username ||
      `User ${from.id}`;

    const avatarFileId = await fetchTelegramAvatarFileId(from.id);
    const isConfiguredAdmin = ADMIN_TELEGRAM_IDS.includes(String(from.id));

    const { rows: userRows } = await pool.query(
      `insert into public.vip_users (telegram_id, telegram_username, full_name, avatar_file_id, role, is_premium)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (telegram_id) do update
       set telegram_username = excluded.telegram_username,
           full_name = excluded.full_name,
           avatar_file_id = coalesce(excluded.avatar_file_id, public.vip_users.avatar_file_id),
           role = case when $7 then 'admin' else public.vip_users.role end,
           is_premium = case when $7 then true else public.vip_users.is_premium end,
           updated_at = now()
       returning *`,
      [
        from.id,
        from.username || null,
        fullName,
        avatarFileId,
        isConfiguredAdmin ? 'admin' : 'member',
        isConfiguredAdmin,
        isConfiguredAdmin,
      ]
    );

    const vipUser = userRows[0];

    await pool.query(
      `update public.telegram_login_sessions
       set status = 'approved', user_id = $1
       where code = $2`,
      [vipUser.id, code]
    );

    const statusBadge =
      vipUser.role === 'admin'
        ? `${TG_EMOJI.crown} <b>Admin VIP Access</b>`
        : vipUser.is_premium
        ? `${TG_EMOJI.diamond} <b>Lifetime VIP Member</b>`
        : `${TG_EMOJI.sparkle} <b>Free Starter Member</b>`;

    await sendTelegramMessage(
      chatId,
      `${TG_EMOJI.crown} <b>NEXVORA VIP — LOGIN APPROVED</b> ${TG_EMOJI.check}\n\n` +
        `${TG_EMOJI.sparkle} Welcome back, <b>${fullName}</b>!\n` +
        `${TG_EMOJI.pin} Account Status: ${statusBadge}\n\n` +
        `${TG_EMOJI.rocket} <b>Return to your browser now</b> — you have been automatically logged into the <b>Nexvora VIP Vault</b>!`
    );
  } else if (text === '/start') {
    await sendTelegramMessage(
      chatId,
      `${TG_EMOJI.crown} <b>Welcome to NEXVORA VIP Official Bot</b> ${TG_EMOJI.sparkle}\n\n` +
        `${TG_EMOJI.bolt} Unlock tested & working paid methods, exclusive video walkthroughs, and private VIP drops.\n\n` +
        `${TG_EMOJI.diamond} To sign in, open the <b>Nexvora VIP</b> website and tap <b>Login with Telegram</b>.\n\n` +
        `${TG_EMOJI.pin} Your Telegram ID: <code>${from.id}</code>`
    );
  }
}

// Auto-discover Bot Username & configure Webhook (Render) or Polling (local)
async function setupTelegramBot() {
  if (!TELEGRAM_BOT_TOKEN) {
    console.log('[Telegram] Skipped setup (TELEGRAM_BOT_TOKEN not set).');
    return;
  }

  if (!TELEGRAM_BOT_USERNAME) {
    try {
      const meRes = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getMe`
      );
      const meData = await meRes.json();
      if (meData.ok && meData.result?.username) {
        TELEGRAM_BOT_USERNAME = meData.result.username;
        console.log(`[Telegram] Auto-detected bot: @${TELEGRAM_BOT_USERNAME}`);
      }
    } catch (err) {
      console.error('[Telegram] getMe failed:', err.message);
    }
  }

  const publicUrl = (
    process.env.PUBLIC_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    ''
  )
    .trim()
    .replace(/\/$/, '');

  if (publicUrl) {
    const webhookUrl = `${publicUrl}/api/telegram/webhook`;
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: webhookUrl,
            secret_token: TELEGRAM_WEBHOOK_SECRET,
          }),
        }
      );
      const data = await res.json();
      console.log('[Telegram] setWebhook (secured with secret_token):', data);
    } catch (err) {
      console.error('[Telegram] setWebhook failed:', err.message);
    }
  } else {
    try {
      await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/deleteWebhook`
      );
      console.log('[Telegram] Running in local polling mode.');
      let offset = 0;
      const poll = async () => {
        try {
          const res = await fetch(
            `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?timeout=25&offset=${offset}`
          );
          const data = await res.json();
          if (data.ok && Array.isArray(data.result)) {
            for (const update of data.result) {
              offset = update.update_id + 1;
              if (update.message) {
                await handleTelegramMessage(update.message);
              }
            }
          }
        } catch {
          // retry silently
        }
        setTimeout(poll, 1500);
      };
      poll();
    } catch (err) {
      console.error('[Telegram] Local polling init failed:', err.message);
    }
  }
}

// Auth middleware
async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token || !pool) {
    req.user = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const { rows } = await pool.query(
      'select id, telegram_id, telegram_username, full_name, avatar_file_id, role, is_premium, created_at from public.vip_users where id = $1',
      [decoded.sub]
    );
    req.user = formatUser(rows[0]);
  } catch {
    req.user = null;
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

// ============================================================
// Health & Config Check
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_BOT_USERNAME),
    botUsername: TELEGRAM_BOT_USERNAME || null,
    supportTelegram:
      (
        process.env.ADMIN_TELEGRAM_USERNAME ||
        TELEGRAM_BOT_USERNAME ||
        ''
      ).replace(/^@/, '') || null,
    databaseConfigured: Boolean(pool),
  });
});

// ============================================================
// Secure Telegram Profile Photo Proxy (Never exposes Bot Token)
// ============================================================
app.get('/api/avatar/:telegramId', async (req, res) => {
  if (!pool || !TELEGRAM_BOT_TOKEN) return res.sendStatus(404);
  try {
    const { rows } = await pool.query(
      'select avatar_file_id from public.vip_users where telegram_id = $1',
      [req.params.telegramId]
    );
    const fileId = rows[0]?.avatar_file_id;
    if (!fileId) return res.sendStatus(404);

    const fileRes = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${encodeURIComponent(
        fileId
      )}`
    );
    const fileData = await fileRes.json();
    const filePath = fileData?.result?.file_path;
    if (!filePath) return res.sendStatus(404);

    const imgRes = await fetch(
      `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${filePath}`
    );
    if (!imgRes.ok) return res.sendStatus(404);

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buffer);
  } catch {
    res.sendStatus(404);
  }
});

// ============================================================
// Telegram Login Flow
// ============================================================
app.post('/api/auth/telegram/start', async (_req, res) => {
  if (!pool) {
    return res.status(500).json({ error: 'DATABASE_URL is not configured.' });
  }
  if (!TELEGRAM_BOT_USERNAME || !TELEGRAM_BOT_TOKEN) {
    return res.status(500).json({
      error:
        'Telegram bot is not configured yet. Please set TELEGRAM_BOT_TOKEN and TELEGRAM_BOT_USERNAME.',
    });
  }

  try {
    const code = crypto.randomBytes(16).toString('hex');
    await pool.query(
      `insert into public.telegram_login_sessions (code, status, expires_at)
       values ($1, 'pending', now() + interval '10 minutes')`,
      [code]
    );

    res.json({
      code,
      botUsername: TELEGRAM_BOT_USERNAME,
      telegramUrl: `https://t.me/${TELEGRAM_BOT_USERNAME}?start=login_${code}`,
      tgDeepLink: `tg://resolve?domain=${TELEGRAM_BOT_USERNAME}&start=login_${code}`,
    });
  } catch (err) {
    console.error('telegram/start error:', err);
    res.status(500).json({ error: 'Failed to initialize Telegram login.' });
  }
});

app.get('/api/auth/telegram/status/:code', async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });

  try {
    const { code } = req.params;
    // Atomically consume an approved session in ONE query (prevents race conditions!)
    const consumedRes = await pool.query(
      `update public.telegram_login_sessions
       set status = 'consumed'
       where code = $1 and status = 'approved' and expires_at > now()
       returning user_id`,
      [code]
    );

    if (consumedRes.rows[0]?.user_id) {
      const uRes = await pool.query(
        `select id, telegram_id, telegram_username, full_name, avatar_file_id, role, is_premium
         from public.vip_users where id = $1`,
        [consumedRes.rows[0].user_id]
      );
      const user = formatUser(uRes.rows[0]);
      if (user) {
        const token = jwt.sign(
          { sub: user.id, tg: user.telegram_id, role: user.role },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
        return res.json({ status: 'approved', token, user });
      }
    }

    const { rows } = await pool.query(
      `select status, expires_at from public.telegram_login_sessions where code = $1`,
      [code]
    );
    const session = rows[0];
    if (!session) return res.status(404).json({ status: 'not_found' });
    if (
      new Date(session.expires_at) < new Date() &&
      session.status === 'pending'
    ) {
      return res.json({ status: 'expired' });
    }
    return res.json({ status: session.status });
  } catch (err) {
    console.error('telegram/status error:', err);
    res.status(500).json({ error: 'Failed to check login status.' });
  }
});

app.post('/api/telegram/webhook', async (req, res) => {
  // STRICT SECURITY CHECK: Only accept genuine Telegram Bot API webhook requests
  if (TELEGRAM_WEBHOOK_SECRET) {
    const headerSecret = String(
      req.headers['x-telegram-bot-api-secret-token'] || ''
    );
    const a = Buffer.from(headerSecret);
    const b = Buffer.from(TELEGRAM_WEBHOOK_SECRET);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      console.warn('[Security] Blocked spoofed /api/telegram/webhook request!');
      return res.sendStatus(403);
    }
  }

  res.sendStatus(200);
  try {
    if (req.body?.message) {
      await handleTelegramMessage(req.body.message);
    }
  } catch (err) {
    console.error('Telegram webhook handler error:', err);
  }
});

app.get('/api/auth/me', optionalAuth, (req, res) => {
  res.json({ user: req.user || null });
});

// ============================================================
// Methods API
// ============================================================
app.get('/api/methods', optionalAuth, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const isAdmin = req.user?.role === 'admin';
    const { rows } = await pool.query(
      `select id, title, category, summary,
              coalesce(access_tier, 'vip') as access_tier,
              (video_url is not null and video_url <> '') as has_video,
              is_published, created_at
       from public.methods
       where is_published = true or $1 = true
       order by created_at desc`,
      [isAdmin]
    );
    res.json({ methods: rows });
  } catch (err) {
    console.error('GET /api/methods error:', err);
    res.status(500).json({ error: 'Failed to load methods.' });
  }
});

// Public teaser preview for shareable /method/:id links (NEVER leaks secret content/video)
app.get('/api/methods/:id/preview', async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const { rows } = await pool.query(
      `select id, title, category, summary,
              coalesce(access_tier, 'vip') as access_tier,
              (video_url is not null and video_url <> '') as has_video,
              is_published, created_at
       from public.methods
       where id = $1 and is_published = true`,
      [req.params.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'Method not found.' });
    }
    res.json({ method: rows[0] });
  } catch (err) {
    console.error('GET /api/methods/:id/preview error:', err);
    res.status(404).json({ error: 'Method not found.' });
  }
});

app.get('/api/methods/:id', optionalAuth, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  if (!req.user) {
    return res
      .status(401)
      .json({ error: 'Please login with Telegram first to access this method.' });
  }
  try {
    const { rows } = await pool.query(
      `select * from public.methods where id = $1`,
      [req.params.id]
    );
    const method = rows[0];
    if (!method) {
      return res.status(404).json({ error: 'Method not found.' });
    }

    const isFreeMethod = method.access_tier === 'free';
    const isPremiumOrAdmin = Boolean(
      req.user.is_premium || req.user.role === 'admin'
    );

    if (!isFreeMethod && !isPremiumOrAdmin) {
      return res
        .status(403)
        .json({ error: 'VIP Membership is required to view this method.' });
    }

    res.json({ method });
  } catch (err) {
    console.error('GET /api/methods/:id error:', err);
    res.status(500).json({ error: 'Failed to load method details.' });
  }
});

// ============================================================
// Admin API
// ============================================================
app.post(
  '/api/admin/upload-video',
  optionalAuth,
  requireAdmin,
  upload.single('video'),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file selected.' });
    }
    if (!supabaseStorage) {
      return res.status(500).json({
        error:
          'Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for video uploads.',
      });
    }

    try {
      const ext = req.file.originalname.split('.').pop()?.toLowerCase() || 'mp4';
      const filePath = `videos/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabaseStorage.storage
        .from('method-videos')
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype || 'video/mp4',
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabaseStorage.storage
        .from('method-videos')
        .getPublicUrl(filePath);

      res.json({
        video_url: data.publicUrl,
        video_path: filePath,
      });
    } catch (err) {
      console.error('Video upload error:', err);
      res.status(500).json({ error: 'Video upload failed: ' + err.message });
    }
  }
);

app.post('/api/admin/methods', optionalAuth, requireAdmin, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  const {
    title,
    category,
    summary,
    content,
    video_url,
    video_path,
    is_published,
    access_tier,
    notify_users,
  } = req.body;
  if (!title?.trim() || !content?.trim()) {
    return res
      .status(400)
      .json({ error: 'Title and detailed content are required.' });
  }
  const tier = access_tier === 'free' ? 'free' : 'vip';
  const published = is_published ?? true;
  try {
    const { rows } = await pool.query(
      `insert into public.methods (title, category, summary, content, video_url, video_path, is_published, access_tier, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       returning *`,
      [
        title.trim(),
        category?.trim() || 'General',
        summary?.trim() || null,
        content.trim(),
        video_url?.trim() || null,
        video_path || null,
        published,
        tier,
        req.user.id,
      ]
    );
    const createdMethod = rows[0];

    // Auto-notify all registered Telegram users in background when published
    if (published && notify_users !== false) {
      broadcastNewMethodToAllUsers(createdMethod).catch((err) =>
        console.error('[Broadcast] Background error:', err.message)
      );
    }

    res.json({
      method: createdMethod,
      broadcastStarted: Boolean(published && notify_users !== false),
    });
  } catch (err) {
    console.error('POST /api/admin/methods error:', err);
    res.status(500).json({ error: 'Failed to save method.' });
  }
});

app.post(
  '/api/admin/methods/:id/broadcast',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const { rows } = await pool.query(
        'select * from public.methods where id = $1',
        [req.params.id]
      );
      if (!rows[0]) return res.status(404).json({ error: 'Method not found.' });
      const result = await broadcastNewMethodToAllUsers(rows[0]);
      res.json({
        ok: true,
        ...result,
        message: `Telegram alert sent to ${result.sent} of ${result.total} registered user(s)!`,
      });
    } catch (err) {
      console.error('POST /api/admin/methods/:id/broadcast error:', err);
      res.status(500).json({ error: 'Failed to send Telegram broadcast.' });
    }
  }
);

app.put(
  '/api/admin/methods/:id',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    const {
      title,
      category,
      summary,
      content,
      video_url,
      video_path,
      is_published,
      access_tier,
    } = req.body;
    const tier = access_tier === 'free' ? 'free' : 'vip';
    try {
      const { rows } = await pool.query(
        `update public.methods
         set title = $1, category = $2, summary = $3, content = $4,
             video_url = $5, video_path = $6, is_published = $7, access_tier = $8, updated_at = now()
         where id = $9
         returning *`,
        [
          title?.trim(),
          category?.trim() || 'General',
          summary?.trim() || null,
          content?.trim(),
          video_url?.trim() || null,
          video_path || null,
          is_published ?? true,
          tier,
          req.params.id,
        ]
      );
      res.json({ method: rows[0] });
    } catch (err) {
      console.error('PUT /api/admin/methods/:id error:', err);
      res.status(500).json({ error: 'Failed to update method.' });
    }
  }
);

app.delete(
  '/api/admin/methods/:id',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const { rows } = await pool.query(
        `delete from public.methods where id = $1 returning video_path`,
        [req.params.id]
      );
      if (rows[0]?.video_path && supabaseStorage) {
        await supabaseStorage.storage
          .from('method-videos')
          .remove([rows[0].video_path]);
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('DELETE /api/admin/methods/:id error:', err);
      res.status(500).json({ error: 'Failed to delete method.' });
    }
  }
);

app.get('/api/admin/users', optionalAuth, requireAdmin, async (_req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const { rows } = await pool.query(
      `select id, telegram_id, telegram_username, full_name, avatar_file_id, role, is_premium, created_at
       from public.vip_users
       order by created_at desc`
    );
    res.json({ users: rows.map(formatUser) });
  } catch (err) {
    console.error('GET /api/admin/users error:', err);
    res.status(500).json({ error: 'Failed to load members.' });
  }
});

app.patch(
  '/api/admin/users/:id/premium',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const { is_premium } = req.body;
      const { rows } = await pool.query(
        `update public.vip_users
         set is_premium = $1, updated_at = now()
         where id = $2
         returning id, telegram_id, telegram_username, full_name, avatar_file_id, role, is_premium`,
        [Boolean(is_premium), req.params.id]
      );
      const updated = formatUser(rows[0]);
      if (updated && updated.is_premium) {
        await sendTelegramMessage(
          updated.telegram_id,
          `${TG_EMOJI.party} <b>CONGRATULATIONS, ${updated.full_name}!</b> ${TG_EMOJI.crown}\n\n` +
            `${TG_EMOJI.diamond} Your <b>Nexvora VIP Lifetime Membership</b> is now <b>ACTIVE</b>! ${TG_EMOJI.check}\n\n` +
            `${TG_EMOJI.bolt} You now have full unlimited access to all exclusive paid methods, HD video walkthroughs, and future VIP drops.\n\n` +
            `${TG_EMOJI.rocket} Refresh the website and explore the VIP Vault!`
        );
      }
      res.json({ user: updated });
    } catch (err) {
      console.error('PATCH /api/admin/users/:id/premium error:', err);
      res.status(500).json({ error: 'Failed to update VIP status.' });
    }
  }
);

// ============================================================
// Binance Official API Helper (HMAC-SHA256 Signed Requests)
// ============================================================
async function binanceSignedRequest(
  apiKey,
  apiSecret,
  endpointPath,
  params = {},
  method = 'GET'
) {
  const queryObj = {
    ...params,
    recvWindow: 15000,
    timestamp: Date.now(),
  };
  const queryString = new URLSearchParams(queryObj).toString();
  const signature = crypto
    .createHmac('sha256', apiSecret)
    .update(queryString)
    .digest('hex');

  const url = `https://api.binance.com${endpointPath}?${queryString}&signature=${signature}`;
  const res = await fetch(url, {
    method,
    headers: {
      'X-MBX-APIKEY': apiKey,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 451 || String(data?.msg || '').includes('restricted location')) {
      throw new Error(
        'Render server is in a US region which Binance.com blocks (HTTP 451). Create/deploy your Render Web Service in the "Singapore" or "Frankfurt" region to unlock live Binance API balance & deposit sync! (Note: On-chain BEP20/TRC20/ERC20 auto-verification still works automatically.)'
      );
    }
    throw new Error(data?.msg || `Binance API error (${res.status})`);
  }
  return data;
}

// ============================================================
// Direct On-Chain USDT Auto-Verification (Works in ALL Regions!)
// ============================================================
const USDT_CONTRACTS = {
  BEP20: '0x55d398326f99059ff775485246999027b3197955', // BSC USDT (18 decimals)
  ERC20: '0xdac17f958d2ee523a2206206994597c13d831ec7', // ETH USDT (6 decimals)
  TRC20: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',          // TRON USDT (6 decimals)
};
const TRANSFER_TOPIC =
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

async function verifyDepositOnChain({ network, txid, expectedAddress, minAmount }) {
  if (!expectedAddress) {
    return { verified: false, reason: `No ${network} deposit address configured.` };
  }

  if (network === 'TRC20') {
    const cleanHash = txid.trim();
    const res = await fetch(
      `https://apilist.tronscanapi.com/api/transaction-info?hash=${encodeURIComponent(cleanHash)}`
    );
    if (!res.ok) return { verified: false, reason: 'Could not query TRON blockchain right now.' };
    const data = await res.json();
    if (!data || !data.hash) {
      return { verified: false, pending: true, reason: 'TRC20 transaction not found on TRON yet. Wait 1 minute and try again.' };
    }
    if (!data.confirmed) {
      return { verified: false, pending: true, reason: 'TRC20 transaction detected but awaiting confirmation.' };
    }
    const transfers = data.trc20TransferInfo || [];
    const match = transfers.find(
      (tr) =>
        tr.contract_address === USDT_CONTRACTS.TRC20 &&
        String(tr.to_address || '').toLowerCase() === expectedAddress.toLowerCase()
    );
    if (!match) {
      return { verified: false, reason: 'TRC20 transaction does not send USDT to our official TRC20 address.' };
    }
    const decimals = Number(match.decimals ?? 6);
    const amount = Number(match.amount_str || '0') / Math.pow(10, decimals);
    if (amount < Number(minAmount) - 0.5) {
      return { verified: false, amount, reason: `Insufficient USDT received ($${amount.toFixed(2)}; minimum required $${minAmount}).` };
    }
    return { verified: true, amount: Number(amount.toFixed(2)), coin: 'USDT', network: 'TRC20', source: 'onchain_tron' };
  }

  if (network === 'BEP20' || network === 'ERC20') {
    const rpcUrl =
      network === 'BEP20'
        ? 'https://bsc-dataseed.binance.org'
        : 'https://eth.llamarpc.com';
    const contract = USDT_CONTRACTS[network];
    const decimals = network === 'BEP20' ? 18 : 6;
    const cleanHash = txid.trim().startsWith('0x') ? txid.trim() : `0x${txid.trim()}`;

    const rpcRes = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getTransactionReceipt',
        params: [cleanHash],
      }),
    });
    const rpcData = await rpcRes.json();
    const receipt = rpcData?.result;
    if (!receipt) {
      return { verified: false, pending: true, reason: `${network} transaction not confirmed on-chain yet. Wait 1 minute and try again.` };
    }
    if (receipt.status !== '0x1') {
      return { verified: false, reason: `${network} transaction failed on blockchain.` };
    }

    const expectedToTopic =
      '0x000000000000000000000000' +
      expectedAddress.toLowerCase().replace(/^0x/, '');

    const log = (receipt.logs || []).find(
      (l) =>
        String(l.address || '').toLowerCase() === contract &&
        Array.isArray(l.topics) &&
        l.topics[0]?.toLowerCase() === TRANSFER_TOPIC &&
        l.topics[2]?.toLowerCase() === expectedToTopic
    );

    if (!log) {
      return { verified: false, reason: `Transaction does not contain a USDT transfer to our official ${network} address.` };
    }

    const rawBig = BigInt(log.data || '0x0');
    const amount = Number(rawBig) / Math.pow(10, decimals);
    if (amount < Number(minAmount) - 0.5) {
      return { verified: false, amount, reason: `Insufficient USDT received ($${amount.toFixed(2)}; minimum required $${minAmount}).` };
    }
    return { verified: true, amount: Number(amount.toFixed(2)), coin: 'USDT', network, source: `onchain_${network.toLowerCase()}` };
  }

  return { verified: false, reason: 'Unsupported network.' };
}

async function binanceSignedGet(apiKey, apiSecret, endpointPath, params = {}) {
  return binanceSignedRequest(apiKey, apiSecret, endpointPath, params, 'GET');
}

async function fetchBinanceLiveSummary(apiKey, apiSecret) {
  // 1. Check Deposit History (verifies read permission for auto-deposit verification)
  const deposits = await binanceSignedGet(
    apiKey,
    apiSecret,
    '/sapi/v1/capital/deposit/hisrec',
    { limit: 5 }
  );

  // 2. Fetch ALL Binance Wallets via official /sapi/v1/asset/wallet/balance + Spot + Funding + Earn + Prices
  const [walletBalancesRes, spotRes, fundingRes, earnRes, pricesRes] =
    await Promise.all([
      binanceSignedGet(apiKey, apiSecret, '/sapi/v1/asset/wallet/balance', {
        quoteAsset: 'USDT',
      }).catch(() => []),
      binanceSignedGet(apiKey, apiSecret, '/api/v3/account').catch(() => null),
      binanceSignedRequest(
        apiKey,
        apiSecret,
        '/sapi/v1/asset/get-funding-asset',
        { needBtcValuation: 'true' },
        'POST'
      ).catch(() => []),
      binanceSignedGet(
        apiKey,
        apiSecret,
        '/sapi/v1/simple-earn/flexible/position',
        { size: 50 }
      ).catch(() => null),
      fetch('https://api.binance.com/api/v3/ticker/price')
        .then((r) => r.json())
        .catch(() => []),
    ]);

  const priceMap = {};
  if (Array.isArray(pricesRes)) {
    for (const p of pricesRes) {
      priceMap[p.symbol] = parseFloat(p.price || '0');
    }
  }

  const STABLES = new Set(['USDT', 'USDC', 'FDUSD', 'BUSD', 'TUSD', 'DAI']);
  const toUsd = (asset, qty) => {
    if (!qty || qty <= 0) return 0;
    if (STABLES.has(asset)) return qty;
    const direct = priceMap[`${asset}USDT`];
    if (direct) return qty * direct;
    const btcPrice = priceMap['BTCUSDT'] || 0;
    const viaBtc = priceMap[`${asset}BTC`];
    if (viaBtc && btcPrice) return qty * viaBtc * btcPrice;
    return 0;
  };

  let spotUsdt = 0;
  let fundingUsdt = 0;
  let earnUsdt = 0;
  const assetTotals = {};

  if (Array.isArray(spotRes?.balances)) {
    for (const b of spotRes.balances) {
      const qty = parseFloat(b.free || '0') + parseFloat(b.locked || '0');
      if (qty > 0.000001) {
        if (b.asset === 'USDT') spotUsdt += qty;
        assetTotals[b.asset] = (assetTotals[b.asset] || 0) + qty;
      }
    }
  }

  if (Array.isArray(fundingRes)) {
    for (const f of fundingRes) {
      const qty =
        parseFloat(f.free || '0') +
        parseFloat(f.locked || '0') +
        parseFloat(f.freeze || '0');
      if (qty > 0.000001) {
        if (f.asset === 'USDT') fundingUsdt += qty;
        assetTotals[f.asset] = (assetTotals[f.asset] || 0) + qty;
      }
    }
  }

  if (Array.isArray(earnRes?.rows)) {
    for (const e of earnRes.rows) {
      const qty = parseFloat(e.totalAmount || '0');
      if (qty > 0.000001) {
        if (e.asset === 'USDT') earnUsdt += qty;
        assetTotals[e.asset] = (assetTotals[e.asset] || 0) + qty;
      }
    }
  }

  // Parse official multi-wallet balances (Spot, Funding, Earn, Futures, Margin, etc.)
  let allWalletsUsd = 0;
  const walletBreakdown = [];
  if (Array.isArray(walletBalancesRes)) {
    for (const w of walletBalancesRes) {
      const bal = parseFloat(w.balance || '0');
      if (w.activate && bal > 0.0001) {
        allWalletsUsd += bal;
        walletBreakdown.push({
          wallet: w.walletName,
          usd: Number(bal.toFixed(2)),
        });
      }
    }
  }

  let computedAssetUsd = 0;
  const topAssets = Object.entries(assetTotals)
    .map(([asset, qty]) => {
      const usd = toUsd(asset, qty);
      computedAssetUsd += usd;
      return {
        asset,
        amount: Number(qty.toFixed(4)),
        usd: Number(usd.toFixed(2)),
      };
    })
    .filter((a) => a.usd >= 0.01 || a.asset === 'USDT')
    .sort((a, b) => b.usd - a.usd)
    .slice(0, 6);

  const finalTotalUsd = Math.max(allWalletsUsd, computedAssetUsd);
  const totalUsdt = spotUsdt + fundingUsdt + earnUsdt;

  return {
    connected: true,
    spot_usdt: Number(spotUsdt.toFixed(2)),
    funding_usdt: Number(fundingUsdt.toFixed(2)),
    earn_usdt: Number(earnUsdt.toFixed(2)),
    total_usdt: Number((totalUsdt > 0 ? totalUsdt : finalTotalUsd).toFixed(2)),
    total_estimated_usd: Number(finalTotalUsd.toFixed(2)),
    wallet_breakdown: walletBreakdown,
    top_assets: topAssets,
    recent_deposits_count: Array.isArray(deposits) ? deposits.length : 0,
  };
}

function normalizeTxId(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^off-chain transfer\s+/i, '');
}

async function verifyBinancePayOrder({ apiKey, apiSecret, orderId, minAmount }) {
  const res = await binanceSignedGet(
    apiKey,
    apiSecret,
    '/sapi/v1/pay/transactions',
    { limit: 100 }
  );
  const list = Array.isArray(res?.data) ? res.data : [];
  const target = String(orderId || '').trim().toLowerCase();

  const match = list.find((item) => {
    const oid = String(item.orderId || '').trim().toLowerCase();
    const tid = String(item.transactionId || '').trim().toLowerCase();
    return oid === target || tid === target;
  });

  if (!match) {
    return {
      verified: false,
      pending: true,
      reason:
        'Binance Pay Order ID not found yet. Ensure you entered the exact Order ID from Binance Pay and try again in 30 seconds.',
    };
  }

  const amount = parseFloat(match.amount || '0');
  const currency = String(match.currency || 'USDT').toUpperCase();

  if (amount <= 0) {
    return {
      verified: false,
      reason: 'This Binance Pay Order ID is an outgoing transfer, not an incoming payment.',
    };
  }
  if (!['USDT', 'USDC', 'FDUSD', 'BUSD'].includes(currency)) {
    return {
      verified: false,
      amount,
      reason: `Unsupported currency (${currency}). Please send USDT.`,
    };
  }
  if (amount < Number(minAmount) - 0.5) {
    return {
      verified: false,
      amount,
      reason: `Insufficient Binance Pay amount ($${amount} ${currency} received; minimum required $${minAmount} USDT).`,
    };
  }

  return {
    verified: true,
    amount: Number(amount.toFixed(2)),
    coin: currency,
    network: 'BINANCE_PAY',
    txId: match.orderId || match.transactionId,
  };
}

async function verifyDepositOnBinance({ apiKey, apiSecret, txid, minAmount }) {
  const deposits = await binanceSignedGet(
    apiKey,
    apiSecret,
    '/sapi/v1/capital/deposit/hisrec',
    { coin: 'USDT', limit: 100 }
  );

  if (!Array.isArray(deposits)) {
    return { verified: false, reason: 'Invalid response from Binance API.' };
  }

  const target = normalizeTxId(txid);
  const match = deposits.find((d) => {
    const dTx = normalizeTxId(d.txId);
    return dTx === target || dTx.includes(target) || target.includes(dTx);
  });

  if (!match) {
    return {
      verified: false,
      pending: true,
      reason:
        'Deposit not found on Binance yet. If you just sent USDT, wait 1–2 minutes for blockchain confirmation and click Verify again.',
    };
  }

  const amount = parseFloat(match.amount || '0');
  const status = Number(match.status);

  if (status === 0) {
    return {
      verified: false,
      pending: true,
      amount,
      reason: `Deposit of $${amount} USDT detected on Binance and is awaiting blockchain confirmations. Try again in 1 minute.`,
    };
  }

  if (status !== 1 && status !== 6) {
    return {
      verified: false,
      pending: false,
      amount,
      reason: `Binance deposit status is not completed (status code: ${status}).`,
    };
  }

  if (amount < Number(minAmount) - 0.5) {
    return {
      verified: false,
      pending: false,
      amount,
      reason: `Insufficient deposit amount ($${amount} USDT received; minimum required is $${minAmount} USDT).`,
    };
  }

  return {
    verified: true,
    amount,
    coin: match.coin || 'USDT',
    network: match.network || '',
    txId: match.txId,
  };
}

async function getPaymentSettingsRow() {
  const { rows } = await pool.query(
    'select * from public.payment_settings where id = 1'
  );
  if (rows[0]) return rows[0];
  const inserted = await pool.query(
    'insert into public.payment_settings (id, vip_price_usd) values (1, 20.00) on conflict (id) do nothing returning *'
  );
  return inserted.rows[0] || { vip_price_usd: 20, bep20_address: '', erc20_address: '', trc20_address: '', binance_api_key: '', binance_api_secret: '' };
}

function computePricingState(s) {
  const originalPrice = Number(s.original_price_usd || 40);
  const offerPrice = Number(s.vip_price_usd || 20);
  const offerEnabled = s.offer_enabled !== false;
  const endsAt = s.offer_ends_at ? new Date(s.offer_ends_at) : null;
  const timerValid = !endsAt || endsAt.getTime() > Date.now();
  const offerActive = offerEnabled && timerValid && offerPrice < originalPrice;

  return {
    offer_enabled: offerEnabled,
    offer_active: offerActive,
    offer_title: s.offer_title || 'CRAZY LIMITED-TIME DEAL',
    offer_reason:
      s.offer_reason ||
      'Strictly limited-time entry price! The price will go back up very soon.',
    original_price_usd: originalPrice,
    offer_price_usd: offerPrice,
    vip_price_usd: offerActive ? offerPrice : originalPrice,
    offer_ends_at: endsAt ? endsAt.toISOString() : null,
  };
}

// ============================================================
// Public & Member Crypto Payment Endpoints
// ============================================================
app.get('/api/payments/config', async (_req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const s = await getPaymentSettingsRow();
    const pricing = computePricingState(s);
    res.json({
      ...pricing,
      addresses: {
        BINANCE_PAY: s.binance_pay_id || '',
        BEP20: s.bep20_address || '',
        TRC20: s.trc20_address || '',
        ERC20: s.erc20_address || '',
      },
      autoVerifyEnabled: Boolean(s.binance_api_key && s.binance_api_secret),
    });
  } catch (err) {
    console.error('GET /api/payments/config error:', err);
    res.status(500).json({ error: 'Failed to load payment configuration.' });
  }
});

app.post('/api/payments/verify', optionalAuth, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  if (!req.user) {
    return res.status(401).json({ error: 'Please login with Telegram first.' });
  }

  const network = String(req.body?.network || '').toUpperCase();
  const txid = String(req.body?.txid || '').trim().toLowerCase();

  if (!['BINANCE_PAY', 'BEP20', 'ERC20', 'TRC20'].includes(network)) {
    return res.status(400).json({
      error: 'Please select a valid method (Binance Pay, BEP20, TRC20, or ERC20).',
    });
  }
  if (txid.length < 6) {
    return res.status(400).json({
      error:
        network === 'BINANCE_PAY'
          ? 'Please enter a valid Binance Pay Order ID.'
          : 'Please enter a valid Transaction Hash (TxID).',
    });
  }

  try {
    const settings = await getPaymentSettingsRow();
    const pricing = computePricingState(settings);
    const requiredAmount = Number(pricing.vip_price_usd || 20);

    // Prevent double-spending / TxID reuse
    const existingRes = await pool.query(
      'select * from public.payment_transactions where lower(txid) = lower($1)',
      [txid]
    );
    const existing = existingRes.rows[0];
    if (existing) {
      if (existing.status === 'verified') {
        return res.status(409).json({
          error: 'This Transaction ID has already been verified and used.',
        });
      }
      if (existing.status === 'rejected') {
        return res.status(409).json({
          error: 'This Transaction ID was rejected and cannot be resubmitted.',
        });
      }
      if (existing.user_id !== req.user.id) {
        return res.status(409).json({
          error: 'This Transaction ID is already submitted by another account.',
        });
      }
    }

    // 1. Try Binance Official API first (if configured)
    let binanceFailedOrBlocked = false;
    let lastNote = '';

    if (settings.binance_api_key && settings.binance_api_secret) {
      try {
        const result =
          network === 'BINANCE_PAY'
            ? await verifyBinancePayOrder({
                apiKey: settings.binance_api_key,
                apiSecret: settings.binance_api_secret,
                orderId: txid,
                minAmount: requiredAmount,
              })
            : await verifyDepositOnBinance({
                apiKey: settings.binance_api_key,
                apiSecret: settings.binance_api_secret,
                txid,
                minAmount: requiredAmount,
              });

        if (result.verified) {
          const txRows = await pool.query(
            `insert into public.payment_transactions (user_id, network, coin, amount, txid, status, verification_method, binance_note, verified_at)
             values ($1, $2, $3, $4, $5, 'verified', 'binance_auto', $6, now())
             on conflict (txid) do update
             set status = 'verified', amount = excluded.amount, verification_method = 'binance_auto',
                 binance_note = excluded.binance_note, verified_at = now()
             returning *`,
            [
              req.user.id,
              network,
              result.coin || 'USDT',
              result.amount,
              txid,
              `Auto-verified via Binance API ($${result.amount} ${result.coin})`,
            ]
          );

          const userRows = await pool.query(
            `update public.vip_users set is_premium = true, updated_at = now() where id = $1 returning *`,
            [req.user.id]
          );
          const upgradedUser = formatUser(userRows.rows[0]);

          await sendTelegramMessage(
            upgradedUser.telegram_id,
            `${TG_EMOJI.party} <b>PAYMENT AUTO-VERIFIED!</b> ${TG_EMOJI.check}\n\n` +
              `${TG_EMOJI.diamond} Received: <b>$${result.amount} USDT (${network})</b>\n` +
              `${TG_EMOJI.crown} Your <b>Nexvora VIP Lifetime Membership</b> is now <b>ACTIVE</b>!\n\n` +
              `${TG_EMOJI.rocket} All exclusive VIP methods & HD videos are now unlocked!`
          );

          return res.json({
            verified: true,
            status: 'verified',
            message: `Payment of $${result.amount} USDT auto-verified! Your Lifetime VIP access is now active.`,
            user: upgradedUser,
            transaction: txRows.rows[0],
          });
        }
        lastNote = result.reason || '';
      } catch (binanceErr) {
        console.error('Binance API check fallback -> on-chain:', binanceErr.message);
        binanceFailedOrBlocked = true;
        lastNote = binanceErr.message;
      }
    } else {
      binanceFailedOrBlocked = true;
    }

    // 2. Direct On-Chain Auto-Verification (for BEP20/TRC20/ERC20)
    const expectedAddress =
      network === 'BEP20'
        ? settings.bep20_address
        : network === 'TRC20'
        ? settings.trc20_address
        : network === 'ERC20'
        ? settings.erc20_address
        : '';

    if (expectedAddress) {
      try {
        const chainResult = await verifyDepositOnChain({
          network,
          txid,
          expectedAddress,
          minAmount: requiredAmount,
        });

        if (chainResult.verified) {
          const txRows = await pool.query(
            `insert into public.payment_transactions (user_id, network, coin, amount, txid, status, verification_method, binance_note, verified_at)
             values ($1, $2, 'USDT', $3, $4, 'verified', 'binance_auto', $5, now())
             on conflict (txid) do update
             set status = 'verified', amount = excluded.amount, verification_method = 'binance_auto',
                 binance_note = excluded.binance_note, verified_at = now()
             returning *`,
            [
              req.user.id,
              network,
              chainResult.amount,
              txid,
              `Auto-verified On-Chain (${network} • $${chainResult.amount} USDT)`,
            ]
          );

          const userRows = await pool.query(
            `update public.vip_users set is_premium = true, updated_at = now() where id = $1 returning *`,
            [req.user.id]
          );
          const upgradedUser = formatUser(userRows.rows[0]);

          await sendTelegramMessage(
            upgradedUser.telegram_id,
            `${TG_EMOJI.party} <b>PAYMENT AUTO-VERIFIED!</b> ${TG_EMOJI.check}\n\n` +
              `${TG_EMOJI.diamond} Received: <b>$${chainResult.amount} USDT (${network})</b>\n` +
              `${TG_EMOJI.crown} Your <b>Nexvora VIP Lifetime Membership</b> is now <b>ACTIVE</b>!\n\n` +
              `${TG_EMOJI.rocket} All exclusive VIP methods & HD videos are now unlocked!`
          );

          return res.json({
            verified: true,
            status: 'verified',
            message: `Payment of $${chainResult.amount} USDT auto-verified on ${network}! Your Lifetime VIP access is now active.`,
            user: upgradedUser,
            transaction: txRows.rows[0],
          });
        }
        if (chainResult.reason) lastNote = chainResult.reason;
      } catch (chainErr) {
        console.error('On-chain verification error:', chainErr.message);
      }
    }

    // Not confirmed yet -> save as pending
    const txRows = await pool.query(
      `insert into public.payment_transactions (user_id, network, coin, amount, txid, status, verification_method, binance_note)
       values ($1, $2, 'USDT', $3, $4, 'pending', $5, $6)
       on conflict (txid) do update set binance_note = excluded.binance_note
       returning *`,
      [
        req.user.id,
        network,
        requiredAmount,
        txid,
        binanceFailedOrBlocked ? 'onchain_auto' : 'binance_auto',
        lastNote || 'Awaiting blockchain confirmation. Try verifying again in 1–2 minutes.',
      ]
    );

    return res.json({
      verified: false,
      status: 'pending',
      message:
        lastNote ||
        'Your deposit TxID has been recorded as Pending. Wait 1–2 minutes for blockchain confirmation and click Verify again.',
      transaction: txRows.rows[0],
    });
  } catch (err) {
    console.error('POST /api/payments/verify error:', err);
    res.status(500).json({ error: 'Failed to process deposit verification.' });
  }
});

// ============================================================
// Admin API: Payment Settings, Binance API Test & Transactions
// ============================================================
app.get('/api/admin/payment-settings', optionalAuth, requireAdmin, async (_req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const s = await getPaymentSettingsRow();
    const maskKey = (k) =>
      k && k.length > 8 ? `${k.slice(0, 4)}••••••••${k.slice(-4)}` : k ? '••••••••' : '';
    res.json({
      settings: {
        vip_price_usd: Number(s.vip_price_usd || 20),
        original_price_usd: Number(s.original_price_usd || 40),
        offer_enabled: s.offer_enabled !== false,
        offer_title: s.offer_title || 'CRAZY LIMITED-TIME DEAL',
        offer_reason:
          s.offer_reason ||
          'Strictly limited-time entry price! The price will go back up very soon.',
        offer_ends_at: s.offer_ends_at ? new Date(s.offer_ends_at).toISOString() : null,
        binance_pay_id: s.binance_pay_id || '',
        bep20_address: s.bep20_address || '',
        erc20_address: s.erc20_address || '',
        trc20_address: s.trc20_address || '',
        binance_api_key_masked: maskKey(s.binance_api_key),
        has_binance_api_key: Boolean(s.binance_api_key),
        has_binance_api_secret: Boolean(s.binance_api_secret),
      },
    });
  } catch (err) {
    console.error('GET /api/admin/payment-settings error:', err);
    res.status(500).json({ error: 'Failed to load payment settings.' });
  }
});

app.put('/api/admin/payment-settings', optionalAuth, requireAdmin, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const current = await getPaymentSettingsRow();
    const vipPrice =
      req.body?.vip_price_usd !== undefined
        ? Number(req.body.vip_price_usd) || 20
        : Number(current.vip_price_usd || 20);
    const originalPrice =
      req.body?.original_price_usd !== undefined
        ? Number(req.body.original_price_usd) || 40
        : Number(current.original_price_usd || 40);
    const offerEnabled =
      req.body?.offer_enabled !== undefined
        ? Boolean(req.body.offer_enabled)
        : current.offer_enabled !== false;
    const offerTitle =
      req.body?.offer_title !== undefined
        ? String(req.body.offer_title).trim() || 'SPECIAL LIMITED-TIME OFFER'
        : current.offer_title || 'CRAZY LIMITED-TIME DEAL';
    const offerReason =
      req.body?.offer_reason !== undefined
        ? String(req.body.offer_reason).trim()
        : current.offer_reason || '';

    let offerEndsAt = current.offer_ends_at || null;
    if (req.body?.clear_timer === true) {
      offerEndsAt = null;
    } else if (
      req.body?.offer_duration_hours !== undefined &&
      req.body?.offer_duration_hours !== '' &&
      Number(req.body.offer_duration_hours) > 0
    ) {
      const hours = Number(req.body.offer_duration_hours);
      offerEndsAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
    }

    const binancePayId = String(
      req.body?.binance_pay_id ?? current.binance_pay_id ?? ''
    ).trim();
    const bep20 = String(req.body?.bep20_address ?? current.bep20_address ?? '').trim();
    const erc20 = String(req.body?.erc20_address ?? current.erc20_address ?? '').trim();
    const trc20 = String(req.body?.trc20_address ?? current.trc20_address ?? '').trim();
    const apiKey =
      req.body?.binance_api_key && String(req.body.binance_api_key).trim()
        ? String(req.body.binance_api_key).trim()
        : current.binance_api_key || '';
    const apiSecret =
      req.body?.binance_api_secret && String(req.body.binance_api_secret).trim()
        ? String(req.body.binance_api_secret).trim()
        : current.binance_api_secret || '';

    await pool.query(
      `update public.payment_settings
       set vip_price_usd = $1,
           original_price_usd = $2,
           offer_enabled = $3,
           offer_title = $4,
           offer_reason = $5,
           offer_ends_at = $6,
           binance_pay_id = $7,
           bep20_address = $8,
           erc20_address = $9,
           trc20_address = $10,
           binance_api_key = $11,
           binance_api_secret = $12,
           updated_at = now()
       where id = 1`,
      [
        vipPrice,
        originalPrice,
        offerEnabled,
        offerTitle,
        offerReason,
        offerEndsAt,
        binancePayId,
        bep20,
        erc20,
        trc20,
        apiKey,
        apiSecret,
      ]
    );

    res.json({ ok: true, offer_ends_at: offerEndsAt });
  } catch (err) {
    console.error('PUT /api/admin/payment-settings error:', err);
    res.status(500).json({ error: 'Failed to save payment settings.' });
  }
});

app.get(
  '/api/admin/binance-status',
  optionalAuth,
  requireAdmin,
  async (_req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const s = await getPaymentSettingsRow();
      if (!s.binance_api_key || !s.binance_api_secret) {
        return res.json({
          connected: false,
          configured: false,
          error: 'Binance API Key & Secret are not configured yet.',
        });
      }
      const summary = await fetchBinanceLiveSummary(
        s.binance_api_key,
        s.binance_api_secret
      );
      res.json({ configured: true, ...summary });
    } catch (err) {
      res.json({
        configured: true,
        connected: false,
        error: err.message || 'Could not connect to Binance API.',
      });
    }
  }
);

app.post(
  '/api/admin/payment-settings/test-binance',
  optionalAuth,
  requireAdmin,
  async (_req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const s = await getPaymentSettingsRow();
      if (!s.binance_api_key || !s.binance_api_secret) {
        return res
          .status(400)
          .json({ error: 'Save your Binance API Key and Secret first.' });
      }
      const summary = await fetchBinanceLiveSummary(
        s.binance_api_key,
        s.binance_api_secret
      );
      res.json({
        ok: true,
        ...summary,
        message: `Binance API Connected! Total Estimated Balance: $${summary.total_estimated_usd} (USDT: $${summary.total_usdt})`,
      });
    } catch (err) {
      res.status(400).json({
        error: `Binance API test failed: ${err.message}. Ensure "Enable Reading" is enabled on your Binance API key.`,
      });
    }
  }
);

app.get('/api/admin/transactions', optionalAuth, requireAdmin, async (_req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const [txRes, statsRes] = await Promise.all([
      pool.query(
        `select t.*, u.full_name, u.telegram_username, u.telegram_id, u.avatar_file_id
         from public.payment_transactions t
         join public.vip_users u on u.id = t.user_id
         order by t.created_at desc
         limit 200`
      ),
      pool.query(
        `select
           count(*)::int as total_users,
           count(*) filter (where is_premium = true or role = 'admin')::int as paid_users,
           count(*) filter (where is_premium = false and role <> 'admin')::int as free_users
         from public.vip_users`
      ),
    ]);

    const transactions = txRes.rows.map((r) => ({
      ...r,
      amount: Number(r.amount),
      avatar_url: r.avatar_file_id ? `/api/avatar/${r.telegram_id}` : null,
    }));

    const totalRevenue = transactions
      .filter((t) => t.status === 'verified')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);

    res.json({
      transactions,
      stats: {
        ...(statsRes.rows[0] || { total_users: 0, paid_users: 0, free_users: 0 }),
        total_revenue_usd: Number(totalRevenue.toFixed(2)),
        verified_tx_count: transactions.filter((t) => t.status === 'verified').length,
        pending_tx_count: transactions.filter((t) => t.status === 'pending').length,
      },
    });
  } catch (err) {
    console.error('GET /api/admin/transactions error:', err);
    res.status(500).json({ error: 'Failed to load transactions.' });
  }
});

app.post(
  '/api/admin/transactions/:id/reverify',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const txRes = await pool.query(
        'select * from public.payment_transactions where id = $1',
        [req.params.id]
      );
      const tx = txRes.rows[0];
      if (!tx) return res.status(404).json({ error: 'Transaction not found.' });
      const s = await getPaymentSettingsRow();
      if (!s.binance_api_key || !s.binance_api_secret) {
        return res.status(400).json({ error: 'Binance API keys are not configured.' });
      }

      const result =
        tx.network === 'BINANCE_PAY'
          ? await verifyBinancePayOrder({
              apiKey: s.binance_api_key,
              apiSecret: s.binance_api_secret,
              orderId: tx.txid,
              minAmount: Number(s.vip_price_usd || 20),
            })
          : await verifyDepositOnBinance({
              apiKey: s.binance_api_key,
              apiSecret: s.binance_api_secret,
              txid: tx.txid,
              minAmount: Number(s.vip_price_usd || 20),
            });

      if (result.verified) {
        await pool.query(
          `update public.payment_transactions
           set status = 'verified', amount = $1, verification_method = 'binance_auto',
               binance_note = $2, verified_at = now()
           where id = $3`,
          [result.amount, `Auto-verified via Binance API ($${result.amount} USDT)`, tx.id]
        );
        const uRes = await pool.query(
          `update public.vip_users set is_premium = true, updated_at = now() where id = $1 returning *`,
          [tx.user_id]
        );
        const upgraded = formatUser(uRes.rows[0]);
        if (upgraded) {
          await sendTelegramMessage(
            upgraded.telegram_id,
            `${TG_EMOJI.party} <b>PAYMENT VERIFIED!</b> ${TG_EMOJI.check}\n\n` +
              `${TG_EMOJI.diamond} Deposit of <b>$${result.amount} USDT</b> confirmed!\n` +
              `${TG_EMOJI.crown} Your <b>Nexvora VIP Lifetime Membership</b> is now <b>ACTIVE</b>! ${TG_EMOJI.rocket}`
          );
        }
        return res.json({ verified: true, message: 'Verified via Binance and VIP activated!' });
      }

      await pool.query(
        'update public.payment_transactions set binance_note = $1 where id = $2',
        [result.reason, tx.id]
      );
      res.json({ verified: false, message: result.reason });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
);

app.patch(
  '/api/admin/transactions/:id/status',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    const status = req.body?.status;
    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    try {
      const txRes = await pool.query(
        `update public.payment_transactions
         set status = $1,
             verification_method = 'admin_manual',
             binance_note = $2,
             verified_at = case when $1 = 'verified' then now() else verified_at end
         where id = $3
         returning *`,
        [
          status,
          status === 'verified' ? 'Approved manually by Admin' : 'Rejected by Admin',
          req.params.id,
        ]
      );
      const tx = txRes.rows[0];
      if (!tx) return res.status(404).json({ error: 'Transaction not found.' });

      if (status === 'verified') {
        const uRes = await pool.query(
          `update public.vip_users set is_premium = true, updated_at = now() where id = $1 returning *`,
          [tx.user_id]
        );
        const upgraded = formatUser(uRes.rows[0]);
        if (upgraded) {
          await sendTelegramMessage(
            upgraded.telegram_id,
            `${TG_EMOJI.party} <b>PAYMENT APPROVED!</b> ${TG_EMOJI.check}\n\n` +
              `${TG_EMOJI.crown} Your <b>Nexvora VIP Lifetime Membership</b> is now <b>ACTIVE</b>! ${TG_EMOJI.rocket}`
          );
        }
      }
      res.json({ ok: true, transaction: tx });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update transaction.' });
    }
  }
);

// ============================================================
// Admin Bulk User VIP Control (Promote All Free / Demote All VIP)
// ============================================================
app.post(
  '/api/admin/users/bulk-premium',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    const action = req.body?.action;
    if (!['promote_all_free', 'demote_all_vip'].includes(action)) {
      return res.status(400).json({ error: 'Invalid bulk action.' });
    }
    try {
      const targetPremium = action === 'promote_all_free';
      const { rowCount } = await pool.query(
        `update public.vip_users
         set is_premium = $1, updated_at = now()
         where role <> 'admin' and is_premium = $2`,
        [targetPremium, !targetPremium]
      );
      res.json({
        ok: true,
        updatedCount: rowCount,
        message: targetPremium
          ? `Successfully upgraded ${rowCount} Free user(s) to VIP!`
          : `Successfully downgraded ${rowCount} VIP user(s) to Free!`,
      });
    } catch (err) {
      console.error('POST /api/admin/users/bulk-premium error:', err);
      res.status(500).json({ error: 'Bulk update failed.' });
    }
  }
);

// ============================================================
// Auto-VIP Invite Links (Public Check, Member Redeem, Admin CRUD)
// ============================================================
app.get('/api/invites/:code/check', async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const { rows } = await pool.query(
      `select code, label, max_uses, used_count, is_active
       from public.vip_invite_links
       where code = $1`,
      [req.params.code]
    );
    const inv = rows[0];
    if (!inv || !inv.is_active) {
      return res.json({ valid: false, reason: 'This VIP invite link is invalid or disabled.' });
    }
    if (inv.max_uses > 0 && inv.used_count >= inv.max_uses) {
      return res.json({ valid: false, reason: 'This VIP invite link has reached its usage limit.' });
    }
    res.json({ valid: true, label: inv.label || 'Exclusive VIP Access' });
  } catch (err) {
    res.status(500).json({ valid: false, reason: 'Failed to check invite link.' });
  }
});

app.post('/api/invites/:code/redeem', optionalAuth, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  if (!req.user) {
    return res.status(401).json({ error: 'Please login with Telegram first.' });
  }
  const client = await pool.connect();
  try {
    await client.query('begin');

    // Lock the invite row for update (prevents ALL parallel race conditions!)
    const { rows } = await client.query(
      `select * from public.vip_invite_links where code = $1 for update`,
      [req.params.code]
    );
    const inv = rows[0];
    if (!inv || !inv.is_active) {
      await client.query('rollback');
      return res
        .status(400)
        .json({ error: 'This VIP invite link is invalid or disabled.' });
    }

    const alreadyRes = await client.query(
      `select id from public.vip_invite_redemptions where invite_id = $1 and user_id = $2`,
      [inv.id, req.user.id]
    );
    if (alreadyRes.rows[0]) {
      await client.query('rollback');
      const uRes = await pool.query(
        'select * from public.vip_users where id = $1',
        [req.user.id]
      );
      return res.json({
        ok: true,
        alreadyRedeemed: true,
        user: formatUser(uRes.rows[0]),
        message: 'Your VIP Lifetime access is already active!',
      });
    }

    if (inv.max_uses > 0 && inv.used_count >= inv.max_uses) {
      await client.query('rollback');
      return res
        .status(400)
        .json({ error: 'This VIP invite link has already been used up.' });
    }

    await client.query(
      `insert into public.vip_invite_redemptions (invite_id, user_id) values ($1, $2)`,
      [inv.id, req.user.id]
    );
    await client.query(
      `update public.vip_invite_links set used_count = used_count + 1 where id = $1`,
      [inv.id]
    );

    const uRes = await client.query(
      `update public.vip_users set is_premium = true, updated_at = now() where id = $1 returning *`,
      [req.user.id]
    );
    await client.query('commit');

    const upgraded = formatUser(uRes.rows[0]);

    if (upgraded) {
      await sendTelegramMessage(
        upgraded.telegram_id,
        `${TG_EMOJI.party} <b>VIP INVITE ACTIVATED!</b> ${TG_EMOJI.crown}\n\n` +
          `${TG_EMOJI.diamond} Congratulations <b>${upgraded.full_name}</b>! Your <b>Nexvora VIP Lifetime Membership</b> has been automatically unlocked via VIP Invite Link! ${TG_EMOJI.check}\n\n` +
          `${TG_EMOJI.rocket} Enjoy full unlimited access to all VIP methods & HD videos!`
      );
    }

    res.json({
      ok: true,
      user: upgraded,
      message: 'VIP Lifetime Membership automatically activated via Invite Link!',
    });
  } catch (err) {
    await client.query('rollback').catch(() => {});
    console.error('POST /api/invites/:code/redeem error:', err);
    res.status(500).json({ error: 'Failed to redeem VIP invite link.' });
  } finally {
    client.release();
  }
});

app.get('/api/admin/invites', optionalAuth, requireAdmin, async (_req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const { rows } = await pool.query(
      `select * from public.vip_invite_links order by created_at desc`
    );
    res.json({ invites: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load invite links.' });
  }
});

app.post('/api/admin/invites', optionalAuth, requireAdmin, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const label = String(req.body?.label || '').trim() || 'VIP Invite';
    const maxUses = Math.max(0, parseInt(req.body?.max_uses ?? 1, 10) || 0);
    const code = 'vip-' + crypto.randomBytes(6).toString('hex');
    const { rows } = await pool.query(
      `insert into public.vip_invite_links (code, label, max_uses, created_by)
       values ($1, $2, $3, $4)
       returning *`,
      [code, label, maxUses, req.user.id]
    );
    res.json({ invite: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create invite link.' });
  }
});

app.patch(
  '/api/admin/invites/:id/toggle',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      const { rows } = await pool.query(
        `update public.vip_invite_links set is_active = not is_active where id = $1 returning *`,
        [req.params.id]
      );
      res.json({ invite: rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Failed to toggle invite link.' });
    }
  }
);

app.delete(
  '/api/admin/invites/:id',
  optionalAuth,
  requireAdmin,
  async (req, res) => {
    if (!pool) return res.status(500).json({ error: 'Database not configured' });
    try {
      await pool.query(`delete from public.vip_invite_links where id = $1`, [
        req.params.id,
      ]);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete invite link.' });
    }
  }
);

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getBaseUrl(req) {
  const configured = (process.env.PUBLIC_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'nexvora.cv';
  return `${proto}://${host}`;
}

function injectOpenGraph(html, { title, description, url, imageUrl }) {
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeUrl = escapeHtmlAttr(url);
  const safeImg = escapeHtmlAttr(imageUrl);

  // Strip default OG/title tags so Telegram reads our exact dynamic tags cleanly
  let cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta[^>]+(?:property="og:|name="twitter:|name="description")[^>]*>/gi, '');

  const metaBlock = `
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:site_name" content="Nexvora VIP" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImg}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="800" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImg}" />`;

  return cleaned.replace('</head>', `${metaBlock}\n  </head>`);
}

// Serve built React Frontend (SPA) with dynamic Telegram OpenGraph cards
app.use(express.static(distDir));

app.get('/invite/:code', async (req, res) => {
  const indexPath = path.join(distDir, 'index.html');
  try {
    const html = fs.readFileSync(indexPath, 'utf8');
    const baseUrl = getBaseUrl(req);
    let label = 'Exclusive VIP Pass';
    if (pool) {
      const { rows } = await pool.query(
        `select label from public.vip_invite_links where code = $1`,
        [req.params.code]
      );
      if (rows[0]?.label) label = rows[0].label;
    }
    const out = injectOpenGraph(html, {
      title: `🎁 You're Invited to Nexvora VIP — Instant Lifetime Access!`,
      description: `👑 ${label} • Tap this invite link & Login with Telegram to automatically activate your Nexvora VIP Lifetime Membership!`,
      url: `${baseUrl}/invite/${encodeURIComponent(req.params.code)}`,
      imageUrl: `${baseUrl}/nexvora-preview.jpg`,
    });
    res.send(out);
  } catch {
    res.sendFile(indexPath);
  }
});

app.get('/method/:id', async (req, res) => {
  const indexPath = path.join(distDir, 'index.html');
  try {
    const html = fs.readFileSync(indexPath, 'utf8');
    const baseUrl = getBaseUrl(req);
    if (pool) {
      const { rows } = await pool.query(
        `select title, summary, coalesce(access_tier, 'vip') as access_tier,
                (video_url is not null and video_url <> '') as has_video
         from public.methods where id = $1 and is_published = true`,
        [req.params.id]
      );
      if (rows[0]) {
        const m = rows[0];
        const prefix = m.access_tier === 'free' ? '🎁 FREE METHOD:' : '👑 VIP METHOD:';
        const out = injectOpenGraph(html, {
          title: `${prefix} ${m.title} — Nexvora VIP`,
          description:
            m.summary ||
            (m.has_video
              ? '🎬 Includes Exclusive HD Video Walkthrough & Step-by-Step Guide on Nexvora VIP!'
              : '✅ Tested & Working Step-by-Step Method on Nexvora VIP!'),
          url: `${baseUrl}/method/${encodeURIComponent(req.params.id)}`,
          imageUrl: `${baseUrl}/nexvora-preview.jpg`,
        });
        return res.send(out);
      }
    }
    res.send(html);
  } catch {
    res.sendFile(indexPath);
  }
});

app.get('/pricing', async (req, res) => {
  const indexPath = path.join(distDir, 'index.html');
  try {
    const html = fs.readFileSync(indexPath, 'utf8');
    const baseUrl = getBaseUrl(req);
    let title = '👑 Nexvora VIP Lifetime Access — Limited-Time 50% OFF Deal!';
    let desc =
      '🔥 Unlock all tested & working paid methods, HD video walkthroughs & private VIP Telegram group with a one-time payment!';
    if (pool) {
      const s = await getPaymentSettingsRow();
      const p = computePricingState(s);
      if (p.offer_active) {
        title = `🔥 ${p.offer_title}: Only $${p.offer_price_usd} (Was $${p.original_price_usd}) — Nexvora VIP`;
        desc = p.offer_reason || desc;
      }
    }
    const out = injectOpenGraph(html, {
      title,
      description: desc,
      url: `${baseUrl}/pricing`,
      imageUrl: `${baseUrl}/nexvora-preview.jpg`,
    });
    res.send(out);
  } catch {
    res.sendFile(indexPath);
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Nexvora VIP server running on port ${PORT}`);
  setupTelegramBot();
});

import 'dotenv/config';
import express from 'express';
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

// Helper: Send Telegram message with animated Premium Emojis (+ automatic fallback)
async function sendTelegramMessage(chatId, text) {
  if (!TELEGRAM_BOT_TOKEN) return;
  const endpoint = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
    const data = await res.json();
    if (!data.ok && text.includes('<tg-emoji')) {
      // Automatic fallback to standard emojis if Telegram rejects custom emoji on bot
      const fallbackText = text.replace(/<tg-emoji[^>]*>(.*?)<\/tg-emoji>/g, '$1');
      await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: fallbackText,
          parse_mode: 'HTML',
        }),
      });
    }
  } catch (err) {
    console.error('Telegram sendMessage error:', err.message);
  }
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
          body: JSON.stringify({ url: webhookUrl }),
        }
      );
      const data = await res.json();
      console.log('[Telegram] setWebhook result:', data);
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
    const { rows } = await pool.query(
      `select s.code, s.status, s.expires_at,
              u.id, u.telegram_id, u.telegram_username, u.full_name, u.avatar_file_id, u.role, u.is_premium
       from public.telegram_login_sessions s
       left join public.vip_users u on u.id = s.user_id
       where s.code = $1`,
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
    if (session.status !== 'approved' || !session.id) {
      return res.json({ status: session.status });
    }

    await pool.query(
      `update public.telegram_login_sessions set status = 'consumed' where code = $1`,
      [code]
    );

    const user = formatUser(session);
    const token = jwt.sign(
      { sub: user.id, tg: user.telegram_id, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ status: 'approved', token, user });
  } catch (err) {
    console.error('telegram/status error:', err);
    res.status(500).json({ error: 'Failed to check login status.' });
  }
});

app.post('/api/telegram/webhook', async (req, res) => {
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

app.get('/api/methods/:id', optionalAuth, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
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
      req.user?.is_premium || req.user?.role === 'admin'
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
  } = req.body;
  if (!title?.trim() || !content?.trim()) {
    return res
      .status(400)
      .json({ error: 'Title and detailed content are required.' });
  }
  const tier = access_tier === 'free' ? 'free' : 'vip';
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
        is_published ?? true,
        tier,
        req.user.id,
      ]
    );
    res.json({ method: rows[0] });
  } catch (err) {
    console.error('POST /api/admin/methods error:', err);
    res.status(500).json({ error: 'Failed to save method.' });
  }
});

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

// Serve built React Frontend (SPA)
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Nexvora VIP server running on port ${PORT}`);
  setupTelegramBot();
});

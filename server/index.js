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
    })
  : null;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB max
});

app.use(express.json({ limit: '5mb' }));

// Helper: Send Telegram message via Bot API
async function sendTelegramMessage(chatId, text) {
  if (!TELEGRAM_BOT_TOKEN) return;
  try {
    await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
        }),
      }
    );
  } catch (err) {
    console.error('Telegram sendMessage error:', err.message);
  }
}

// Core handler for any incoming Telegram message (used by both Webhook & local Polling)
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
        '❌ এই লগইন লিংকটির মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে ওয়েবসাইটে গিয়ে আবার <b>Login with Telegram</b> বাটনে ক্লিক করুন।'
      );
      return;
    }

    const fullName =
      [from.first_name, from.last_name].filter(Boolean).join(' ') ||
      from.username ||
      `User ${from.id}`;

    const isConfiguredAdmin = ADMIN_TELEGRAM_IDS.includes(String(from.id));

    const { rows: userRows } = await pool.query(
      `insert into public.vip_users (telegram_id, telegram_username, full_name, role, is_premium)
       values ($1, $2, $3, $4, $5)
       on conflict (telegram_id) do update
       set telegram_username = excluded.telegram_username,
           full_name = excluded.full_name,
           role = case when $6 then 'admin' else public.vip_users.role end,
           is_premium = case when $6 then true else public.vip_users.is_premium end,
           updated_at = now()
       returning *`,
      [
        from.id,
        from.username || null,
        fullName,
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

    await sendTelegramMessage(
      chatId,
      `✅ <b>Nexvora VIP লগইন সফল হয়েছে!</b>\n\nস্বাগতম, <b>${fullName}</b>!\nএখন ব্রাউজারে (ওয়েবসাইটে) ফিরে যান — আপনার অ্যাকাউন্ট অটোমেটিক লগইন হয়ে গেছে।`
    );
  } else if (text === '/start') {
    await sendTelegramMessage(
      chatId,
      `👋 <b>Nexvora VIP Bot</b>-এ স্বাগতম!\n\nলগইন করতে আমাদের ওয়েবসাইটে গিয়ে <b>Login with Telegram</b> বাটনে ক্লিক করুন।\n\nআপনার Telegram ID: <code>${from.id}</code>`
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
    // Local development fallback: clear webhook & poll Telegram updates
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

// Auth middleware: attaches req.user if valid JWT token is present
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
      'select id, telegram_id, telegram_username, full_name, role, is_premium, created_at from public.vip_users where id = $1',
      [decoded.sub]
    );
    req.user = rows[0] || null;
  } catch {
    req.user = null;
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'শুধুমাত্র অ্যাডমিন অ্যাক্সেস অনুমোদিত।' });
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
    supportTelegram: (process.env.ADMIN_TELEGRAM_USERNAME || TELEGRAM_BOT_USERNAME || '').replace(/^@/, '') || null,
    databaseConfigured: Boolean(pool),
  });
});

// ============================================================
// Telegram Login Flow (Deep-Link + Webhook)
// ============================================================
app.post('/api/auth/telegram/start', async (_req, res) => {
  if (!pool) {
    return res
      .status(500)
      .json({ error: 'DATABASE_URL কনফিগার করা হয়নি।' });
  }
  if (!TELEGRAM_BOT_USERNAME || !TELEGRAM_BOT_TOKEN) {
    return res.status(500).json({
      error:
        'টেলিগ্রাম বট এখনো কনফিগার করা হয়নি। Render-এ TELEGRAM_BOT_TOKEN এবং TELEGRAM_BOT_USERNAME সেট করুন।',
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
    res.status(500).json({ error: 'টেলিগ্রাম লগইন সেশন তৈরি করতে সমস্যা হয়েছে।' });
  }
});

app.get('/api/auth/telegram/status/:code', async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });

  try {
    const { code } = req.params;
    const { rows } = await pool.query(
      `select s.code, s.status, s.expires_at,
              u.id, u.telegram_id, u.telegram_username, u.full_name, u.role, u.is_premium
       from public.telegram_login_sessions s
       left join public.vip_users u on u.id = s.user_id
       where s.code = $1`,
      [code]
    );

    const session = rows[0];
    if (!session) {
      return res.status(404).json({ status: 'not_found' });
    }
    if (new Date(session.expires_at) < new Date() && session.status === 'pending') {
      return res.json({ status: 'expired' });
    }
    if (session.status !== 'approved' || !session.id) {
      return res.json({ status: session.status });
    }

    // Mark session consumed so it cannot be reused
    await pool.query(
      `update public.telegram_login_sessions set status = 'consumed' where code = $1`,
      [code]
    );

    const user = {
      id: session.id,
      telegram_id: session.telegram_id,
      telegram_username: session.telegram_username,
      full_name: session.full_name,
      role: session.role,
      is_premium: session.is_premium,
    };

    const token = jwt.sign(
      { sub: user.id, tg: user.telegram_id, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ status: 'approved', token, user });
  } catch (err) {
    console.error('telegram/status error:', err);
    res.status(500).json({ error: 'স্ট্যাটাস চেক করতে সমস্যা হয়েছে।' });
  }
});

// Telegram Bot Webhook Endpoint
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
// Methods API (Titles public, Free methods open, VIP methods protected)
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
    res.status(500).json({ error: 'মেথড তালিকা লোড করা যায়নি।' });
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
      return res.status(404).json({ error: 'মেথডটি পাওয়া যায়নি।' });
    }

    const isFreeMethod = method.access_tier === 'free';
    const isPremiumOrAdmin = Boolean(
      req.user?.is_premium || req.user?.role === 'admin'
    );

    if (!isFreeMethod && !isPremiumOrAdmin) {
      return res
        .status(403)
        .json({ error: 'এই মেথডের বিস্তারিত দেখার জন্য VIP মেম্বারশিপ প্রয়োজন।' });
    }

    res.json({ method });
  } catch (err) {
    console.error('GET /api/methods/:id error:', err);
    res.status(500).json({ error: 'মেথডের বিস্তারিত লোড করা যায়নি।' });
  }
});

// ============================================================
// Admin API: Create, Update, Delete Methods & Upload Video
// ============================================================
app.post(
  '/api/admin/upload-video',
  optionalAuth,
  requireAdmin,
  upload.single('video'),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'কোনো ভিডিও ফাইল সিলেক্ট করা হয়নি।' });
    }
    if (!supabaseStorage) {
      return res.status(500).json({
        error:
          'ভিডিও আপলোডের জন্য SUPABASE_URL এবং SUPABASE_SERVICE_ROLE_KEY কনফিগার করুন।',
      });
    }

    try {
      const ext = req.file.originalname.split('.').pop()?.toLowerCase() || 'mp4';
      const filePath = `videos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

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
      res.status(500).json({ error: 'ভিডিও আপলোড ব্যর্থ হয়েছে: ' + err.message });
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
    return res.status(400).json({ error: 'টাইটেল এবং বিস্তারিত অবশ্যই লিখতে হবে।' });
  }
  const tier = access_tier === 'free' ? 'free' : 'vip';
  try {
    const { rows } = await pool.query(
      `insert into public.methods (title, category, summary, content, video_url, video_path, is_published, access_tier, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       returning *`,
      [
        title.trim(),
        category?.trim() || 'সাধারণ',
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
    res.status(500).json({ error: 'মেথড সেভ করতে সমস্যা হয়েছে।' });
  }
});

app.put('/api/admin/methods/:id', optionalAuth, requireAdmin, async (req, res) => {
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
        category?.trim() || 'সাধারণ',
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
    res.status(500).json({ error: 'মেথড আপডেট করতে সমস্যা হয়েছে।' });
  }
});

app.delete('/api/admin/methods/:id', optionalAuth, requireAdmin, async (req, res) => {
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
    res.status(500).json({ error: 'মেথড ডিলিট করতে সমস্যা হয়েছে।' });
  }
});

// ============================================================
// Admin API: Manage Telegram VIP Users
// ============================================================
app.get('/api/admin/users', optionalAuth, requireAdmin, async (_req, res) => {
  if (!pool) return res.status(500).json({ error: 'Database not configured' });
  try {
    const { rows } = await pool.query(
      `select id, telegram_id, telegram_username, full_name, role, is_premium, created_at
       from public.vip_users
       order by created_at desc`
    );
    res.json({ users: rows });
  } catch (err) {
    console.error('GET /api/admin/users error:', err);
    res.status(500).json({ error: 'সদস্য তালিকা লোড করা যায়নি।' });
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
         returning id, telegram_id, telegram_username, full_name, role, is_premium`,
        [Boolean(is_premium), req.params.id]
      );
      const updated = rows[0];
      if (updated && updated.is_premium) {
        await sendTelegramMessage(
          updated.telegram_id,
          `🎉 অভিনন্দন <b>${updated.full_name}</b>!\n\nআপনার <b>Nexvora VIP</b> প্রিমিয়াম মেম্বারশিপ সক্রিয় করা হয়েছে। এখন ওয়েবসাইটে সব প্রিমিয়াম মেথড ও ভিডিও দেখতে পারবেন!`
        );
      }
      res.json({ user: updated });
    } catch (err) {
      console.error('PATCH /api/admin/users/:id/premium error:', err);
      res.status(500).json({ error: 'VIP স্ট্যাটাস আপডেট করা যায়নি।' });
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

const STORAGE_KEY = 'nexvora_demo_methods_v2';

export const DEFAULT_DEMO_METHODS = [
  {
    id: 'demo-1',
    title: 'High-Converting Digital Product Funnel Blueprint (VIP)',
    category: 'Marketing',
    summary:
      'Generate consistent daily sales with zero ad spend using organic funnels.',
    content: `Step 1: Choose a High-Demand Micro Niche
Focus on solving one urgent daily problem with an instant actionable method.

Step 2: Value-First Content Engine
Publish short-form demos and real proof every day to build instant authority.

Step 3: Private VIP Conversion System
Direct interested traffic into your exclusive VIP vault and close with a lifetime offer.`,
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    video_path: null,
    access_tier: 'vip',
    has_video: true,
    is_published: true,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'demo-2',
    title: 'AI Automation Lead Generation Starter Method (Free Plan)',
    category: 'Automation',
    summary:
      'Discover 50+ qualified leads daily using free AI workflows and clean outreach.',
    content: `Step 1: Build Your Target List
Collect verified decision-maker contacts in your target niche.

Step 2: Personalized First-Line Hook
Reference each prospect's website or recent update in the opening two lines.

Step 3: 3-Day & 7-Day Follow-Up
Most replies arrive on follow-up #2 or #3 — keep it concise and value-focused.`,
    video_url: '',
    video_path: null,
    access_tier: 'free',
    has_video: false,
    is_published: true,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'demo-3',
    title: 'Scaling a Private VIP Community to $10K/Month',
    category: 'Business',
    summary:
      'Proven retention, content drops, and lifetime pricing psychology.',
    content: `Step 1: Deliver Unmatched Exclusive Value
Share tested methods, tools, and walkthroughs that cannot be found on free public channels.

Step 2: Weekly Fresh Drops
Release new working tricks and hidden updates consistently so members stay excited.

Step 3: Telegram-First Engagement
Use your private VIP Telegram group for fast announcements, wins, and community support.`,
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    video_path: null,
    access_tier: 'vip',
    has_video: true,
    is_published: true,
    created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
];

export const DEFAULT_DEMO_PROFILES = [
  {
    id: 'demo-admin',
    telegram_id: 9114106125,
    telegram_username: 'NexvoraAdmin',
    full_name: 'Nexvora Admin',
    avatar_url: '/nexvora-logo.jpg',
    role: 'admin',
    is_premium: true,
    created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
  },
  {
    id: 'demo-vip',
    telegram_id: 100200300,
    telegram_username: 'vip_alex',
    full_name: 'Alex Morgan',
    avatar_url: null,
    role: 'member',
    is_premium: true,
    created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
  },
  {
    id: 'demo-free',
    telegram_id: 400500600,
    telegram_username: 'sam_starter',
    full_name: 'Sam Rivera',
    avatar_url: null,
    role: 'member',
    is_premium: false,
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

export function loadDemoMethods() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_METHODS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_DEMO_METHODS;
  } catch {
    return DEFAULT_DEMO_METHODS;
  }
}

export function saveDemoMethods(methods) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(methods));
  } catch {
    // ignore
  }
}

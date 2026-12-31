import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project-id')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export const VIDEO_BUCKET = 'method-videos';

export async function fetchMethodTitles() {
  const { data, error } = await supabase.rpc('get_method_titles');
  if (error) throw error;
  return data || [];
}

export async function fetchMethodDetail(id) {
  const { data, error } = await supabase
    .from('methods')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function uploadMethodVideo(file) {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `videos/${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(VIDEO_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'video/mp4',
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(filePath);
  return {
    video_url: data.publicUrl,
    video_path: filePath,
  };
}

export async function deleteMethodVideo(videoPath) {
  if (!videoPath) return;
  await supabase.storage.from(VIDEO_BUCKET).remove([videoPath]);
}

export async function createMethod(payload) {
  const { data, error } = await supabase
    .from('methods')
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateMethod(id, payload) {
  const { data, error } = await supabase
    .from('methods')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMethod(id, videoPath) {
  if (videoPath) {
    await deleteMethodVideo(videoPath);
  }
  const { error } = await supabase.from('methods').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchAllProfiles() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateUserPremiumStatus(userId, isPremium) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_premium: isPremium, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

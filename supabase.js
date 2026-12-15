const SUPABASE_URL = 'https://fhjbfvxfkpcupzgbyiym.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5eob4do32dmtXZ1cj9mBtA_anZ6fT1G';

const supabaseConfigured =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_ANON_KEY) &&
  !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
  !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');

window.supabaseClient = null;
if (window.supabase && supabaseConfigured) {
  try {
    window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    console.error('Inisialisasi Supabase gagal.', error);
  }
}
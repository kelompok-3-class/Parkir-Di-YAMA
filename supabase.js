// TODO: ganti dengan kredensial proyek Supabase Anda
const SUPABASE_URL = 'https://fhjbfvxfkpcupzgbyiym.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5eob4do32dmtXZ1cj9mBtA_anZ6fT1G';

const supabaseConfigured = SUPABASE_URL !== 'https://fhjbfvxfkpcupzgbyiym.supabase.co'
  && SUPABASE_ANON_KEY !== 'sb_publishable_5eob4do32dmtXZ1cj9mBtA_anZ6fT1G';

window.supabaseClient = null;
if (window.supabase && supabaseConfigured) {
  try {
    window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    console.error('Inisialisasi Supabase gagal.', error);
  }
}

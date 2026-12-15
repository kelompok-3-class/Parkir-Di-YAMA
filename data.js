// ===== Data bersama untuk halaman pengunjung (index.html) dan halaman admin (admin.html) =====
// Data disimpan di localStorage browser (prototipe). Nanti bagian ini diganti dengan PHP + MySQL.
const K_LAPORAN = 'sp_laporan', K_PARKIR = 'sp_parkiran';
const JAM = 3600000, BATAS = 7 * 24 * JAM; // laporan berlaku 7x24 jam
const kurangGerak = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const simpan = (k, v) => localStorage.setItem(k, JSON.stringify(v));
// Cegah isi pengguna dibaca sebagai HTML (XSS)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let parkiran, laporan;
function muat() {
  const t = Date.now();
  parkiran = baca(K_PARKIR, [
    { kode: 'P1', nama: 'Basement', kap: 320, isi: 320 },
    { kode: 'P2', nama: 'Area luar', kap: 300, isi: 85 },
    { kode: 'P3', nama: 'Khusus staff', kap: 60, isi: 50 },
    { kode: 'P4', nama: 'Khusus mobil', kap: 120, isi: 70 },
  ]);
  laporan = baca(K_LAPORAN, []);
  // Hapus data contoh dari versi lama (kode LHG-001 sampai LHG-003 bawaan) supaya riwayat hanya berisi laporan asli
  laporan = laporan.filter((l) => l.pemilik !== 'contoh' && !/^081200000\d{3}$/.test(l.wa || ''));
  laporan.forEach((l) => { if (!l.waktu) l.waktu = t; });
}
muat();
simpan(K_LAPORAN, laporan);
// Jika halaman lain (misalnya admin) mengubah data, halaman ini ikut diperbarui
addEventListener('storage', (e) => {
  if (e.key === null || [K_LAPORAN, K_PARKIR].includes(e.key)) { muat(); dispatchEvent(new Event('data-berubah')); }
});

// Kode laporan berikutnya: nomor terbesar (yang ada atau yang pernah dipakai) + 1, supaya kode laporan yang sudah dihapus tidak dipakai ulang
const K_URUT = 'sp_urut';
function kodeBaru() {
  const ada = laporan.reduce((m, l) => Math.max(m, parseInt(String(l.kode).replace(/\D/g, ''), 10) || 0), 0);
  const n = Math.max(ada, Number(localStorage.getItem(K_URUT)) || 0) + 1;
  localStorage.setItem(K_URUT, n);
  return 'LHG-' + String(n).padStart(3, '0');
}

// ===== Batas waktu 7x24 jam =====
const sisaMs = (l) => l.waktu + BATAS - Date.now();
const statusEf = (l) => ((l.status === 'Diterima' || l.status === 'Diproses') && sisaMs(l) <= 0 ? 'Kedaluwarsa' : l.status);
function teksSisa(l) {
  const m = sisaMs(l);
  if (m <= 0) return 'Waktu habis';
  const j = Math.floor(m / JAM), h = Math.floor(j / 24);
  return h >= 1 ? `Sisa ${h} hari ${j % 24} jam` : j >= 1 ? `Sisa ${j} jam` : 'Sisa kurang dari 1 jam';
}

// ===== Pembantu bersama =====
function statusParkir(p) {
  const r = p.isi / p.kap;
  return r >= 1 ? { k: 'penuh', t: 'Penuh' } : r >= 0.8 ? { k: 'hampir', t: 'Hampir penuh' } : { k: 'tersedia', t: 'Tersedia' };
}
function animasiAngka(induk) {
  induk.querySelectorAll('[data-t]').forEach((el) => {
    const t = Number(el.dataset.t);
    if (kurangGerak) { el.textContent = t; return; }
    let mulai = null;
    const f = (ts) => {
      mulai ??= ts;
      const p = Math.min(1, (ts - mulai) / 700);
      el.textContent = Math.round(t * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}
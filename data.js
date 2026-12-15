// ===== Data area parkir bersama untuk halaman pengunjung dan admin =====
const K_PARKIR = 'sp_parkiran';
const kurangGerak = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const simpan = (k, v) => localStorage.setItem(k, JSON.stringify(v));
// Cegah isi pengguna dibaca sebagai HTML (XSS)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let parkiran;
function muat() {
  parkiran = baca(K_PARKIR, [
    { kode: 'P1', nama: 'Basement', kap: 320, isi: 320 },
    { kode: 'P2', nama: 'Area luar', kap: 300, isi: 85 },
    { kode: 'P3', nama: 'Khusus staff', kap: 60, isi: 50 },
    { kode: 'P4', nama: 'Khusus mobil', kap: 120, isi: 70 },
  ]);
}
muat();
// Sinkronkan perubahan kapasitas parkir antartab pada browser yang sama.
addEventListener('storage', (e) => {
  if (e.key === null || e.key === K_PARKIR) { muat(); dispatchEvent(new Event('data-berubah')); }
});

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
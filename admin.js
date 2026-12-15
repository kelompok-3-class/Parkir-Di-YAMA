// ===== Halaman admin (admin.html): login, dashboard, kelola parkiran dan laporan =====
const ADMIN = { user: 'admin', pass: 'admin123' }; // hanya untuk prototipe, bukan keamanan sungguhan
const STATUS = ['Menunggu', 'Diterima', 'Diproses', 'Ditemukan', 'Selesai'];

const sesi = () => { try { return JSON.parse(sessionStorage.getItem('sp_sesi_a')); } catch { return null; } };
const boleh = (id) => id === 'loginAdmin' || !!sesi();

function tampil(id, arah = 'maju') {
  if (!boleh(id)) { id = 'loginAdmin'; arah = 'tanpa'; }
  document.querySelectorAll('.layar').forEach((s) => { s.hidden = s.id !== id; s.classList.remove('maju', 'mundur'); });
  if (arah !== 'tanpa') $('#' + id).classList.add(arah);
  sessionStorage.setItem('sp_layar_a', id);
  $('#btnHeader').hidden = !sesi();
  if (id === 'dashAdmin') gambarDash();
  if (id === 'panelAdmin') gambarAdmin();
  scrollTo(0, 0);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ke]');
  if (b) tampil(b.dataset.ke, b.hasAttribute('data-balik') ? 'mundur' : 'maju');
});
function keluar() { sessionStorage.removeItem('sp_sesi_a'); tampil('loginAdmin', 'mundur'); }
$('#btnHeader').addEventListener('click', keluar);
$('#btnKeluar').addEventListener('click', keluar);

$('#formLogin').addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('#user').value === ADMIN.user && $('#pass').value === ADMIN.pass) {
    $('#galatLogin').textContent = ''; $('#formLogin').reset();
    sessionStorage.setItem('sp_sesi_a', JSON.stringify({ id: 'admin' }));
    tampil('dashAdmin');
  } else $('#galatLogin').textContent = 'Username atau password salah. Periksa lagi lalu coba masuk.';
});

function gambarDash() {
  const aktif = (l) => ['Menunggu', 'Diterima', 'Diproses'].includes(statusEf(l));
  const n = {
    baru: laporan.filter((l) => ['Menunggu', 'Diterima'].includes(statusEf(l))).length,
    proses: laporan.filter((l) => statusEf(l) === 'Diproses').length,
    temu: laporan.filter((l) => ['Ditemukan', 'Selesai'].includes(statusEf(l))).length,
    habis: laporan.filter((l) => aktif(l) && sisaMs(l) < 24 * JAM).length,
  };
  $('#ringkas').innerHTML = [['baru', 'Laporan baru'], ['proses', 'Diproses'], ['temu', 'Ditemukan'], ['habis', 'Hampir habis']]
    .map(([k, t], i) => `<div class="tile naik ${k === 'habis' ? 'waspada' : ''}" style="--i:${i}"><b data-t="${n[k]}">0</b><span>${t}</span></div>`).join('');
  const penuh = parkiran.filter((p) => p.isi >= p.kap).length;
  $('#infoParkir').innerHTML = `<span>Parkiran penuh</span><span><b data-t="${penuh}">0</b> dari ${parkiran.length}</span>`;
  animasiAngka($('#dashAdmin'));
}
function gambarAdmin() {
  $('#adminParkir').innerHTML = parkiran.map((p, i) => `<label>${p.kode} ${p.nama} (kapasitas ${p.kap})
    <input type="number" min="0" max="${p.kap}" value="${p.isi}" data-parkir="${i}"></label>`).join('');
  if (!laporan.length) { $('#adminLaporan').innerHTML = '<p>Belum ada laporan masuk.</p>'; return; }
  $('#adminLaporan').innerHTML = laporan.map((l, i) => `<div class="item"><strong>${esc(l.kode)} ${esc(l.barang)}</strong>
    <span>Pelapor: ${esc(l.pelapor || '-')}${l.nim ? ', NIM ' + esc(l.nim) : ''}</span>
    ${l.ciri ? `<span>Ciri-ciri: ${esc(l.ciri)}</span>` : ''}
    <span>${esc(l.lokasi)}, WhatsApp ${esc(l.wa)}</span><span>${l.status === 'Menunggu' ? 'Menunggu tindak lanjut' : ['Diterima', 'Diproses'].includes(l.status) ? teksSisa(l) : 'Selesai ditangani'}</span>
    <select data-lap="${esc(l.kode)}" aria-label="Status ${esc(l.kode)}">${STATUS.map((s) => `<option${s === l.status ? ' selected' : ''}>${s}</option>`).join('')}</select>
    <button class="btn bahaya" data-hapus="${esc(l.kode)}">Hapus laporan</button></div>`).reverse().join('');
}
document.addEventListener('change', (e) => {
  const t = e.target;
  if (!sesi()) return; // hanya admin yang boleh mengubah data
  muat(); // ambil data terbaru dulu supaya laporan baru dari pengunjung tidak tertimpa
  if (t.dataset.parkir !== undefined) {
    const p = parkiran[t.dataset.parkir];
    p.isi = Math.max(0, Math.min(p.kap, Number(t.value) || 0));
    simpan(K_PARKIR, parkiran);
    t.value = p.isi;
  }
  if (t.dataset.lap !== undefined) {
    const l = laporan.find((x) => x.kode === t.dataset.lap);
    if (l) { l.status = t.value; simpan(K_LAPORAN, laporan); gambarAdmin(); }
  }
});

// Hapus satu laporan dari riwayat (dengan konfirmasi)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-hapus]');
  if (!b || !sesi()) return;
  const kode = b.dataset.hapus;
  if (!confirm(`Hapus laporan ${kode}? Laporan hilang dari riwayat dan tidak bisa dikembalikan.`)) return;
  muat();
  laporan = laporan.filter((l) => l.kode !== kode);
  simpan(K_LAPORAN, laporan);
  gambarAdmin();
});

// Laporan baru dari pengunjung muncul tanpa refresh (kecuali admin sedang mengisi kolom)
addEventListener('data-berubah', () => {
  const id = document.querySelector('.layar:not([hidden])')?.id;
  if (id === 'dashAdmin') gambarDash();
  if (id === 'panelAdmin' && !document.activeElement?.closest('#panelAdmin input, #panelAdmin select')) gambarAdmin();
});

(function pulihkan() {
  let id = sessionStorage.getItem('sp_layar_a') || 'loginAdmin';
  if (!document.getElementById(id)) id = 'loginAdmin';
  tampil(id, 'tanpa');
})();
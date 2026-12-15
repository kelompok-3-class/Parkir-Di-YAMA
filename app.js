// ===== Halaman pengunjung (index.html): tanpa akun, langsung masuk =====
const LANGKAH = ['Diterima', 'Sedang diproses', 'Ditemukan atau selesai'];
let draf = null, filter = 'Semua';

// Penanda perangkat (bukan akun): dipakai supaya "Laporan saya" tahu laporan mana yang dibuat dari perangkat ini
const idTamu = (() => {
  let t = localStorage.getItem('sp_tamu');
  if (!t) { t = 't' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('sp_tamu', t); }
  return t;
})();

// ----- Masuk sebagai pengunjung (hilang saat tab ditutup) -----
const masukSbg = () => sessionStorage.getItem('sp_masuk_p') === '1';
const PUBLIK = ['masuk', 'publik'];
const boleh = (id) => PUBLIK.includes(id) || masukSbg();

function tampil(id, arah = 'maju', opsi = {}) {
  if (!boleh(id)) { id = 'masuk'; arah = 'tanpa'; }
  document.querySelectorAll('.layar').forEach((s) => { s.hidden = s.id !== id; s.classList.remove('maju', 'mundur'); });
  if (arah !== 'tanpa') $('#' + id).classList.add(arah);
  sessionStorage.setItem('sp_layar_p', id); // ingat layar terakhir untuk refresh
  $('#namaPengguna').textContent = masukSbg() ? 'Pengunjung' : '';
  $('#btnHeader').hidden = !masukSbg();
  if (id === 'beranda') gambarParkir();
  if (id === 'publik') siapkanPublik();
  if (id === 'status') siapkanStatus(opsi);
  scrollTo(0, 0);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ke]');
  if (b) tampil(b.dataset.ke, b.hasAttribute('data-balik') ? 'mundur' : 'maju');
});
$('#btnMasuk').addEventListener('click', () => { sessionStorage.setItem('sp_masuk_p', '1'); tampil('beranda'); });
$('#btnHeader').addEventListener('click', () => { sessionStorage.removeItem('sp_masuk_p'); tampil('masuk', 'mundur'); });

// ----- Beranda: status parkiran -----
function gambarParkir() {
  $('#daftarParkir').innerHTML = parkiran.map((p, i) => {
    const s = statusParkir(p);
    return `<div class="parkir naik" style="--i:${i}"><span class="kode">${p.kode}</span>
      <div><strong>${p.nama}</strong><div class="bar"><i class="${s.k}" style="--i:${i};width:${Math.min(100, (p.isi / p.kap) * 100)}%"></i></div></div>
      <span class="stat"><i class="titik ${s.k}"></i>${s.t}</span></div>`;
  }).join('');
}

// ----- Buat laporan, periksa data, status laporan -----
$('#formBuat').addEventListener('submit', (e) => {
  e.preventDefault();
  draf = {
    pelapor: $('#nama').value.trim(), nim: $('#nim').value.trim(), barang: $('#barang').value.trim(), ciri: $('#ciri').value.trim(), lokasi: $('#lokasi').value.trim(), wa: $('#wa').value.trim(),
    foto: $('#foto').files[0]?.name || '', // prototipe: hanya nama file yang disimpan
  };
  $('#ringkasan').innerHTML = `<dt>Pelapor</dt><dd>${esc(draf.pelapor)}</dd><dt>NIM</dt><dd>${esc(draf.nim)}</dd><dt>Barang</dt><dd>${esc(draf.barang)}</dd><dt>Ciri-ciri</dt><dd>${esc(draf.ciri)}</dd><dt>Lokasi terakhir</dt><dd>${esc(draf.lokasi)}</dd>
    <dt>Nomor WhatsApp</dt><dd>${esc(draf.wa)}</dd><dt>Foto</dt><dd>${draf.foto ? esc(draf.foto) : 'Tidak ada'}</dd>`;
  tampil('periksa');
});
$('#btnKirim').addEventListener('click', () => {
  if (!draf) return tampil('formLapor', 'mundur');
  muat(); // ambil data terbaru supaya kode laporan tidak bentrok
  const kode = kodeBaru();
  laporan.push({ ...draf, kode, status: 'Diterima', waktu: Date.now(), pemilik: idTamu });
  simpan(K_LAPORAN, laporan);
  draf = null;
  $('#formBuat').reset();
  tampil('status', 'maju', { kode, baru: true });
});
const centang = '<svg class="cek" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" pathLength="1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function gambarSaya() {
  const saya = [...laporan].reverse().filter((l) => l.pemilik === idTamu);
  $('#daftarSaya').innerHTML = saya.length
    ? saya.map((l) => `<button class="item" data-kode="${esc(l.kode)}"><strong>${esc(l.barang)}</strong><span>${esc(l.kode)}</span><span class="tag ${statusEf(l)}">${statusEf(l)}</span></button>`).join('')
    : '<p>Belum ada laporan yang dibuat dari perangkat ini.</p>';
}
function siapkanStatus(opsi) {
  $('#bannerKirim').innerHTML = opsi.baru
    ? `<div class="banner">${centang}<div><strong>Laporan terkirim</strong><br>Berlaku 7×24 jam sejak dikirim. Simpan kode laporanmu.</div></div>` : '';
  $('#kodeCek').value = opsi.kode || '';
  $('#hasilStatus').innerHTML = '';
  gambarSaya();
  if (opsi.kode) cekStatus();
}
function cekStatus() {
  const kode = $('#kodeCek').value.trim().toUpperCase();
  const l = laporan.find((x) => x.kode === kode);
  if (!l) { $('#hasilStatus').innerHTML = '<p class="galat">Kode tidak ditemukan. Periksa kode lalu coba lagi.</p>'; return; }
  const ef = statusEf(l);
  if (ef === 'Kedaluwarsa') {
    $('#hasilStatus').innerHTML = `<div class="kartu naik"><strong>${esc(l.kode)}: ${esc(l.barang)}</strong>
      <p class="galat">Kedaluwarsa. Batas 7×24 jam sudah habis.</p>
      <button class="btn outline" data-ke="formLapor">Buat Laporan Baru</button></div>`;
    return;
  }
  const i = ef === 'Diterima' ? 0 : ef === 'Diproses' ? 1 : 2;
  const sisa = i < 2 ? `<p class="info">${teksSisa(l)}</p>` : '';
  $('#hasilStatus').innerHTML = `<div class="kartu"><strong>${esc(l.kode)}: ${esc(l.barang)}</strong>
    <ol class="langkah">${LANGKAH.map((t, n) => `<li class="${n < i ? 'selesai' : n === i ? 'aktif' : ''}">${t}</li>`).join('')}</ol>${sisa}</div>`;
}
$('#formCek').addEventListener('submit', (e) => { e.preventDefault(); cekStatus(); });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-kode]');
  if (b) { $('#kodeCek').value = b.dataset.kode; cekStatus(); }
});

// ----- Laporan publik (bisa dilihat siapa saja; nomor WhatsApp tidak ditampilkan) -----
function siapkanPublik() {
  $('#kembaliPublik').dataset.ke = masukSbg() ? 'menuLapor' : 'masuk';
  gambarPublik(true);
}
function gambarPublik(animasi) {
  $('#filter').innerHTML = ['Semua', 'Diproses', 'Ditemukan'].map((f) => `<button aria-pressed="${f === filter}" data-f="${f}">${f}</button>`).join('');
  const q = $('#cari').value.trim().toLowerCase();
  const cocok = (l) => {
    const s = statusEf(l);
    return (filter === 'Semua' || s === filter || (filter === 'Ditemukan' && s === 'Selesai')) && (l.barang + ' ' + l.lokasi).toLowerCase().includes(q);
  };
  const hasil = [...laporan].reverse().filter(cocok);
  $('#daftarPublik').innerHTML = hasil.length
    ? hasil.map((l, i) => `<article class="item ${animasi ? 'naik' : ''}" style="--i:${Math.min(i, 8)}"><strong>${esc(l.barang)}</strong><span>${esc(l.lokasi)}</span><span class="tag ${statusEf(l)}">${statusEf(l)}</span></article>`).join('')
    : '<p>Belum ada laporan yang cocok. Coba kata kunci lain.</p>';
}
$('#cari').addEventListener('input', () => gambarPublik(false));
$('#filter').addEventListener('click', (e) => { if (e.target.dataset.f) { filter = e.target.dataset.f; gambarPublik(true); } });

// ----- Ikut berubah saat admin memperbarui data di tab lain -----
addEventListener('data-berubah', () => {
  const id = document.querySelector('.layar:not([hidden])')?.id;
  if (id === 'beranda') gambarParkir();
  if (id === 'publik') gambarPublik(false);
  if (id === 'status') { gambarSaya(); if ($('#hasilStatus').innerHTML) cekStatus(); }
});

// ----- Setelah refresh (Ctrl+R), kembali ke layar terakhir -----
(function pulihkan() {
  let id = sessionStorage.getItem('sp_layar_p') || 'masuk';
  if (id === 'periksa') id = 'formLapor'; // data yang belum dikirim hilang saat refresh
  if (!document.getElementById(id)) id = 'masuk';
  tampil(id, 'tanpa');
})();
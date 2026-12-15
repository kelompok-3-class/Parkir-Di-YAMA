// ===== Halaman pengunjung (index.html): tanpa akun, langsung masuk =====
const LANGKAH = ['Menunggu', 'Diproses', 'Ditemukan'];
let draf = null, filter = 'Semua';

// Penanda perangkat (bukan akun): menandai laporan yang dibuat dari perangkat ini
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

const TOKEN_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const normalisasiToken = (token) => String(token).trim().replace(/[\s-]/g, '').toUpperCase();
function tokenBaru() {
  if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
    throw new Error('Browser ini tidak mendukung pembuatan token aman.');
  }
  const tersimpan = new Set(laporan.map((l) => normalisasiToken(l.token || '')));
  const batasByte = Math.floor(256 / TOKEN_ALPHABET.length) * TOKEN_ALPHABET.length;
  for (let percobaan = 0; percobaan < 20; percobaan++) {
    let isi = '';
    while (isi.length < 6) {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      for (const byte of bytes) {
        if (byte >= batasByte) continue;
        isi += TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length];
        if (isi.length === 6) break;
      }
    }
    const token = 'PKR-' + isi;
    if (!tersimpan.has(normalisasiToken(token))) return token;
  }
  throw new Error('Token unik tidak dapat dibuat. Silakan coba lagi.');
}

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
  const galat = $('#galatKirim');
  galat.hidden = true;
  galat.textContent = '';
  try {
    muat();
  } catch (error) {
    console.error('Gagal memuat data laporan.', error);
    galat.textContent = 'Data laporan tidak dapat dimuat. Silakan coba lagi.';
    galat.hidden = false;
    return;
  }
  let token;
  try {
    token = tokenBaru();
  } catch (error) {
    console.error('Gagal membuat token laporan.', error);
    galat.textContent = error.message;
    galat.hidden = false;
    return;
  }
  let kode;
  let laporanBaru;
  try {
    kode = kodeBaru();
    laporanBaru = { ...draf, kode, token, status: 'Menunggu', waktu: Date.now(), pemilik: idTamu };
    simpan(K_LAPORAN, [...laporan, laporanBaru]);
  } catch (error) {
    console.error('Gagal menyimpan laporan.', error);
    galat.textContent = 'Laporan tidak dapat disimpan. Periksa penyimpanan browser lalu coba lagi.';
    galat.hidden = false;
    return;
  }
  laporan.push(laporanBaru);
  draf = null;
  $('#formBuat').reset();
  $('#tokenValue').value = token;
  $('#tokenCopyFeedback').textContent = '';
  tampil('status', 'maju', { kode, baru: true });
  $('#tokenModal').showModal();
});
$('#btnSalinToken').addEventListener('click', async () => {
  const field = $('#tokenValue');
  const feedback = $('#tokenCopyFeedback');
  try {
    await navigator.clipboard.writeText(field.value);
    feedback.textContent = 'Token berhasil disalin.';
  } catch {
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    feedback.textContent = 'Penyalinan otomatis gagal. Pilih token yang ditampilkan lalu salin secara manual.';
  }
});
$('#btnTutupToken').addEventListener('click', () => $('#tokenModal').close());
$('#tokenModal').addEventListener('close', () => {
  $('#tokenValue').value = '';
  $('#tokenCopyFeedback').textContent = '';
  $('#inputToken').focus();
});
const centang = '<svg class="cek" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" pathLength="1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function siapkanStatus(opsi = {}) {
  $('#bannerKirim').innerHTML = opsi.baru
    ? `<div class="banner">${centang}<div><strong>Laporan terkirim</strong><br>Token laporan ditampilkan satu kali pada konfirmasi.</div></div>` : '';
}
function formatTanggal(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  const tanggal = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const jam = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${tanggal}, ${jam}`;
}
function statusLaporan(l) {
  return LANGKAH.includes(l.status) ? l.status : null;
}
function hasilStatusToken(l) {
  const status = statusLaporan(l);
  if (!status) {
    $('#hasilToken').innerHTML = '<p class="galat" role="alert">Status laporan belum tersedia. Silakan hubungi admin.</p>';
    return;
  }
  const langkahAktif = LANGKAH.indexOf(status);
  const tanggalDibuat = formatTanggal(l.tanggalDibuat || l.waktu);
  const tanggalDiperbarui = l.tanggalDiperbarui
    ? `<div><dt>Tanggal diperbarui</dt><dd>${formatTanggal(l.tanggalDiperbarui)}</dd></div>` : '';
  $('#hasilToken').innerHTML = `<article class="kartu hasil-token">
    <div class="hasil-token-heading"><h3>Status terbaru</h3><span class="tag ${status}">${status}</span></div>
    <dl class="token-detail-grid">
      <div><dt>Nama pelapor</dt><dd>${esc(l.pelapor || '-')}</dd></div>
      <div><dt>Jenis barang</dt><dd>${esc(l.barang || '-')}</dd></div>
      <div><dt>Lokasi</dt><dd>${esc(l.lokasi || '-')}</dd></div>
      <div><dt>Deskripsi/ciri-ciri</dt><dd>${esc(l.ciri || '-')}</dd></div>
      <div><dt>Tanggal dibuat</dt><dd>${tanggalDibuat}</dd></div>
      ${tanggalDiperbarui}
    </dl>
    <ol class="token-timeline" aria-label="Tahapan status laporan">${LANGKAH.map((t, i) => `<li class="${i < langkahAktif ? 'selesai' : i === langkahAktif ? 'aktif' : ''}"><span class="timeline-number" aria-hidden="true">${i + 1}</span><span>${t}</span></li>`).join('')}</ol>
  </article>`;
}
function cekStatusToken() {
  const input = $('#inputToken');
  const hasil = $('#hasilToken');
  const token = normalisasiToken(input.value);
  if (!token) {
    hasil.innerHTML = '<p class="galat" role="alert">Masukkan token laporan terlebih dahulu.</p>';
    return;
  }
  try {
    muat();
    const cocok = laporan.find((l) => normalisasiToken(l.token || '') === token);
    if (!cocok) {
      hasil.innerHTML = '<p class="galat" role="alert">Token tidak ditemukan. Periksa kembali token Anda atau hubungi admin.</p>';
      return;
    }
    hasilStatusToken(cocok);
  } catch (error) {
    console.error('Gagal mencari status laporan berdasarkan token.', error);
    hasil.innerHTML = '<p class="galat" role="alert">Data laporan tidak dapat dibaca. Silakan coba lagi.</p>';
  }
}
$('#formCekToken').addEventListener('submit', (e) => { e.preventDefault(); cekStatusToken(); });
$('#btnCekToken').addEventListener('click', (e) => { e.preventDefault(); cekStatusToken(); });

// ----- Laporan publik (bisa dilihat siapa saja; nomor WhatsApp tidak ditampilkan) -----
function siapkanPublik() {
  $('#kembaliPublik').dataset.ke = masukSbg() ? 'menuLapor' : 'masuk';
  gambarPublik(true);
}
function gambarPublik(animasi) {
  $('#filter').innerHTML = ['Semua', 'Diproses', 'Ditemukan'].map((f) => `<button aria-pressed="${f === filter}" data-f="${f}">${f}</button>`).join('');
  const q = $('#cari').value.trim().toLowerCase();
  const cocok = (l) => {
    const s = statusLaporan(l);
    return (filter === 'Semua' || s === filter) && (l.barang + ' ' + l.lokasi).toLowerCase().includes(q);
  };
  const hasil = [...laporan].reverse().filter(cocok);
  $('#daftarPublik').innerHTML = hasil.length
    ? hasil.map((l, i) => {
      const status = statusLaporan(l);
      return `<article class="item ${animasi ? 'naik' : ''}" style="--i:${Math.min(i, 8)}"><strong>${esc(l.barang)}</strong><span>${esc(l.lokasi)}</span>${status ? `<span class="tag ${status}">${status}</span>` : '<span class="status-invalid">Status perlu diperiksa admin</span>'}</article>`;
    }).join('')
    : '<p>Belum ada laporan yang cocok. Coba kata kunci lain.</p>';
}
$('#cari').addEventListener('input', () => gambarPublik(false));
$('#filter').addEventListener('click', (e) => { if (e.target.dataset.f) { filter = e.target.dataset.f; gambarPublik(true); } });

// ----- Ikut berubah saat admin memperbarui data di tab lain -----
addEventListener('data-berubah', () => {
  const id = document.querySelector('.layar:not([hidden])')?.id;
  if (id === 'beranda') gambarParkir();
  if (id === 'publik') gambarPublik(false);
  if (id === 'status' && $('#inputToken').value.trim()) cekStatusToken();
});

// ----- Setelah refresh (Ctrl+R), kembali ke layar terakhir -----
(function pulihkan() {
  let id = sessionStorage.getItem('sp_layar_p') || 'masuk';
  if (id === 'periksa') id = 'formLapor'; // data yang belum dikirim hilang saat refresh
  if (!document.getElementById(id)) id = 'masuk';
  tampil(id, 'tanpa');
})();
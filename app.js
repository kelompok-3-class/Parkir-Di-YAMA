// ===== Halaman pengunjung (index.html): tanpa akun, langsung masuk =====
const LANGKAH = ['Menunggu', 'Diproses', 'Ditemukan'];
const supabaseClient = window.supabaseClient;
let draf = null, filter = 'Semua', laporanPublik = [];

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
  if (id === 'publik') void siapkanPublik();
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
const tokenDatabase = (token) => token.startsWith('PKR') && token.length === 9
  ? `${token.slice(0, 3)}-${token.slice(3)}` : token;
function tokenAcak() {
  if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
    throw new Error('Browser ini tidak mendukung pembuatan token aman.');
  }
  const batasByte = Math.floor(256 / TOKEN_ALPHABET.length) * TOKEN_ALPHABET.length;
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
  return 'PKR-' + isi;
}
async function tokenBaru() {
  if (!supabaseClient) throw new Error('Supabase belum dikonfigurasi.');
  for (let percobaan = 0; percobaan < 20; percobaan++) {
    const token = tokenAcak();
    const { data, error } = await supabaseClient.from('laporan').select('id').eq('token', token).limit(1);
    if (error) throw error;
    if (Array.isArray(data) && data.length === 0) return token;
    if (!Array.isArray(data)) throw new Error('Respons pemeriksaan token tidak valid.');
  }
  throw new Error('Token unik tidak dapat dibuat.');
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

const modalHubungiAdmin = $('#modalHubungiAdmin');
function resetFormHubungi() {
  $('#formHubungiAdmin').reset();
  $('#hubDataFields').hidden = false;
  $('#hubFormActions').hidden = false;
  $('#hubTokenHasil').hidden = true;
  $('#hubTokenValue').value = '';
  $('#hubFeedback').textContent = '';
  $('#hubFeedback').className = 'hubungi-feedback';
  $('#hubTokenCopyFeedback').textContent = '';
}
$('#btnHubungiAdmin').addEventListener('click', () => {
  resetFormHubungi();
  modalHubungiAdmin.showModal();
  $('#hubNama').focus();
});
$('#btnTutupHubungi').addEventListener('click', () => modalHubungiAdmin.close());
$('#btnTutupHubungiSelesai').addEventListener('click', () => modalHubungiAdmin.close());
modalHubungiAdmin.addEventListener('close', () => {
  resetFormHubungi();
});

function tokenChatAcak() {
  if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
    throw new Error('Browser ini tidak mendukung pembuatan token aman.');
  }
  const batasByte = Math.floor(256 / TOKEN_ALPHABET.length) * TOKEN_ALPHABET.length;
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
  return 'CHT-' + isi;
}
async function kirimPesanDenganToken({ nama_pengirim, kontak, pesan }) {
  for (let percobaan = 0; percobaan < 20; percobaan++) {
    const token_pesan = tokenChatAcak();
    const { data: pesanSebelumnya, error: errorCek } = await supabaseClient
      .rpc('cek_pesan_admin', { p_token: token_pesan });
    if (errorCek) throw errorCek;
    const tokenSudahDipakai = Array.isArray(pesanSebelumnya)
      ? pesanSebelumnya.length > 0 : Boolean(pesanSebelumnya);
    if (tokenSudahDipakai) continue;

    const { error } = await supabaseClient.from('pesan_admin').insert({
      token_pesan,
      nama_pengirim,
      kontak,
      pesan,
      status: 'Belum Dibalas',
    });
    if (!error) return token_pesan;
    if (error.code !== '23505') throw error;
  }
  throw new Error('Token pesan unik tidak dapat dibuat.');
}

$('#formHubungiAdmin').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nama = $('#hubNama').value.trim();
  const kontak = $('#hubKontak').value.trim();
  const pesan = $('#hubPesan').value.trim();
  const feedback = $('#hubFeedback');
  const button = $('#btnKirimHubungi');
  if (!nama || !pesan) {
    feedback.textContent = 'Nama dan pesan wajib diisi.';
    feedback.className = 'hubungi-feedback gagal';
    return;
  }
  if (!supabaseClient) {
    feedback.textContent = 'Pesan belum dapat dikirim. Periksa koneksi lalu coba lagi.';
    feedback.className = 'hubungi-feedback gagal';
    return;
  }
  button.disabled = true;
  try {
    const token = await kirimPesanDenganToken({
      nama_pengirim: nama,
      kontak: kontak || null,
      pesan,
    });
    $('#hubDataFields').hidden = true;
    $('#hubFormActions').hidden = true;
    $('#hubTokenValue').value = token;
    $('#hubTokenCopyFeedback').textContent = '';
    $('#hubTokenHasil').hidden = false;
    feedback.textContent = 'Pesan terkirim. Simpan token untuk mengecek balasan admin.';
    feedback.className = 'hubungi-feedback sukses';
  } catch (error) {
    console.error('Gagal mengirim pesan ke admin.', error);
    feedback.textContent = 'Pesan gagal dikirim. Periksa koneksi lalu coba lagi.';
    feedback.className = 'hubungi-feedback gagal';
  } finally {
    button.disabled = false;
  }
});
$('#btnSalinTokenChat').addEventListener('click', async () => {
  const field = $('#hubTokenValue');
  const feedback = $('#hubTokenCopyFeedback');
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

const normalisasiTokenChat = (value) => String(value).trim().replace(/[\s-]/g, '').toUpperCase();
function tokenChatDatabase(value) {
  const token = normalisasiTokenChat(value);
  const isi = token.slice(3);
  return token.startsWith('CHT') && isi.length === 6 && /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(isi)
    ? `CHT-${isi}` : '';
}
function hasilCekTokenChat(pesan) {
  const status = ['Belum Dibalas', 'Sudah Dibalas'].includes(pesan.status)
    ? pesan.status : 'Status tidak tersedia';
  const balasan = pesan.balasan
    ? `<div class="pesan-balasan"><strong>Balasan admin</strong><p>${esc(pesan.balasan)}</p>
        <small>${pesan.tanggal_dibalas ? formatTanggal(pesan.tanggal_dibalas) : 'Tanggal balasan tidak tersedia'}</small></div>`
    : '<p class="chat-belum-dibalas">Admin belum membalas pesan ini.</p>';
  $('#hasilTokenChat').innerHTML = `<article class="kartu hasil-chat">
    <h3>Pesan Anda</h3>
    <dl class="chat-detail-grid">
      <div><dt>Nama pengirim</dt><dd>${esc(pesan.nama_pengirim || '-')}</dd></div>
      <div><dt>Status</dt><dd><span class="tag-pesan ${status === 'Sudah Dibalas' ? 'sudah-dibalas' : 'belum-dibalas'}">${esc(status)}</span></dd></div>
      <div><dt>Tanggal dibuat</dt><dd>${formatTanggal(pesan.tanggal_dibuat)}</dd></div>
      <div class="chat-pesan"><dt>Isi pesan</dt><dd>${esc(pesan.pesan || '-')}</dd></div>
    </dl>
    ${balasan}
  </article>`;
}
$('#formCekTokenChat').addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = tokenChatDatabase($('#inputTokenChat').value);
  const hasil = $('#hasilTokenChat');
  if (!$('#inputTokenChat').value.trim()) {
    hasil.innerHTML = '<p class="galat" role="alert">Masukkan token terlebih dahulu.</p>';
    return;
  }
  if (!token) {
    hasil.innerHTML = '<p class="galat" role="alert">Token tidak ditemukan. Periksa kembali token Anda.</p>';
    return;
  }
  if (!supabaseClient) {
    hasil.innerHTML = '<p class="galat" role="alert">Gagal memeriksa token. Periksa koneksi lalu coba lagi.</p>';
    return;
  }
  const button = $('#btnCekTokenChat');
  button.disabled = true;
  hasil.innerHTML = '<p>Memeriksa token...</p>';
  try {
    const { data, error } = await supabaseClient.rpc('cek_pesan_admin', { p_token: token });
    if (error) throw error;
    const pesan = Array.isArray(data) ? data[0] : data;
    if (!pesan) {
      hasil.innerHTML = '<p class="galat" role="alert">Token tidak ditemukan. Periksa kembali token Anda.</p>';
      return;
    }
    hasilCekTokenChat(pesan);
  } catch (error) {
    console.error('Gagal memeriksa token pesan di Supabase.', error);
    hasil.innerHTML = '<p class="galat" role="alert">Gagal memeriksa token. Periksa koneksi lalu coba lagi.</p>';
  } finally {
    button.disabled = false;
  }
});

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
$('#btnKirim').addEventListener('click', async () => {
  if (!draf) return tampil('formLapor', 'mundur');
  const galat = $('#galatKirim');
  galat.hidden = true;
  galat.textContent = '';
  let token;
  try {
    token = await tokenBaru();
    const { error } = await supabaseClient.from('laporan').insert({
      token,
      nama_pelapor: draf.pelapor,
      nim: draf.nim,
      jenis_barang: draf.barang,
      lokasi: draf.lokasi,
      deskripsi: draf.ciri,
      nomor_whatsapp: draf.wa,
      status: 'Menunggu',
    });
    if (error) throw error;
  } catch (error) {
    console.error('Gagal menyimpan laporan ke Supabase.', error);
    galat.textContent = 'Laporan tidak dapat disimpan. Periksa koneksi lalu coba lagi.';
    galat.hidden = false;
    return;
  }
  draf = null;
  $('#formBuat').reset();
  $('#tokenValue').value = token;
  $('#tokenCopyFeedback').textContent = '';
  tampil('status', 'maju', { baru: true });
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
  const tanggalDibuat = formatTanggal(l.tanggal_dibuat);
  const tanggalDiperbarui = l.tanggal_diperbarui
    ? `<div><dt>Tanggal diperbarui</dt><dd>${formatTanggal(l.tanggal_diperbarui)}</dd></div>` : '';
  $('#hasilToken').innerHTML = `<article class="kartu hasil-token">
    <div class="hasil-token-heading"><h3>Status terbaru</h3><span class="tag ${status}">${status}</span></div>
    <dl class="token-detail-grid">
      <div><dt>Nama pelapor</dt><dd>${esc(l.nama_pelapor || '-')}</dd></div>
      <div><dt>Jenis barang</dt><dd>${esc(l.jenis_barang || '-')}</dd></div>
      <div><dt>Lokasi</dt><dd>${esc(l.lokasi || '-')}</dd></div>
      <div><dt>Deskripsi/ciri-ciri</dt><dd>${esc(l.deskripsi || '-')}</dd></div>
      <div><dt>Tanggal dibuat</dt><dd>${tanggalDibuat}</dd></div>
      ${tanggalDiperbarui}
    </dl>
    <ol class="token-timeline" aria-label="Tahapan status laporan">${LANGKAH.map((t, i) => `<li class="${i < langkahAktif ? 'selesai' : i === langkahAktif ? 'aktif' : ''}"><span class="timeline-number" aria-hidden="true">${i + 1}</span><span>${t}</span></li>`).join('')}</ol>
  </article>`;
}
async function cekStatusToken() {
  const input = $('#inputToken');
  const hasil = $('#hasilToken');
  const token = normalisasiToken(input.value);
  if (!token) {
    hasil.innerHTML = '<p class="galat" role="alert">Masukkan token laporan terlebih dahulu.</p>';
    return;
  }
  if (!supabaseClient) {
    hasil.innerHTML = '<p class="galat" role="alert">Gagal memeriksa token. Periksa koneksi Anda lalu coba lagi.</p>';
    return;
  }
  try {
    const { data, error } = await supabaseClient.rpc('cek_laporan_token', { p_token: token });
    if (error) throw error;
    const laporan = Array.isArray(data) && data.length > 0 ? data[0] : null;
    if (!laporan) {
      hasil.innerHTML = '<p class="galat" role="alert">Token tidak ditemukan. Periksa kembali token Anda atau hubungi admin.</p>';
      return;
    }
    hasilStatusToken(laporan);
  } catch (error) {
    console.error('Gagal memeriksa token di Supabase.', error);
    hasil.innerHTML = '<p class="galat" role="alert">Gagal memeriksa token. Periksa koneksi Anda lalu coba lagi.</p>';
  }
}
$('#formCekToken').addEventListener('submit', (e) => { e.preventDefault(); void cekStatusToken(); });
$('#btnCekToken').addEventListener('click', (e) => { e.preventDefault(); void cekStatusToken(); });

// ----- Laporan publik (bisa dilihat siapa saja; nomor WhatsApp tidak ditampilkan) -----
async function siapkanPublik() {
  $('#kembaliPublik').dataset.ke = masukSbg() ? 'menuLapor' : 'masuk';
  $('#daftarPublik').innerHTML = '<p>Memuat laporan...</p>';
  if (!supabaseClient) {
    $('#daftarPublik').innerHTML = '<p class="galat">Daftar laporan tidak dapat dimuat. Periksa koneksi lalu coba lagi.</p>';
    return;
  }
  try {
    const { data, error } = await supabaseClient.from('laporan')
      .select('jenis_barang, lokasi, status').order('tanggal_dibuat', { ascending: false });
    if (error) throw error;
    laporanPublik = data || [];
    gambarPublik(true);
  } catch (error) {
    console.error('Gagal memuat daftar laporan publik dari Supabase.', error);
    $('#daftarPublik').innerHTML = '<p class="galat">Daftar laporan tidak dapat dimuat. Periksa koneksi lalu coba lagi.</p>';
  }
}
function gambarPublik(animasi) {
  $('#filter').innerHTML = ['Semua', ...LANGKAH].map((f) => `<button aria-pressed="${f === filter}" data-f="${f}">${f}</button>`).join('');
  const q = $('#cari').value.trim().toLowerCase();
  const cocok = (l) => {
    const s = statusLaporan(l);
    return (filter === 'Semua' || s === filter) && (l.jenis_barang + ' ' + l.lokasi).toLowerCase().includes(q);
  };
  const hasil = laporanPublik.filter(cocok);
  $('#daftarPublik').innerHTML = hasil.length
    ? hasil.map((l, i) => {
      const status = statusLaporan(l);
      return `<article class="item ${animasi ? 'naik' : ''}" style="--i:${Math.min(i, 8)}"><strong>${esc(l.jenis_barang)}</strong><span>${esc(l.lokasi)}</span>${status ? `<span class="tag ${status}">${status}</span>` : '<span class="status-invalid">Status perlu diperiksa admin</span>'}</article>`;
    }).join('')
    : '<p>Belum ada laporan yang cocok. Coba kata kunci lain.</p>';
}
$('#cari').addEventListener('input', () => gambarPublik(false));
$('#filter').addEventListener('click', (e) => { if (e.target.dataset.f) { filter = e.target.dataset.f; gambarPublik(true); } });

// ----- Ikut berubah saat admin memperbarui data di tab lain -----
addEventListener('data-berubah', () => {
  const id = document.querySelector('.layar:not([hidden])')?.id;
  if (id === 'beranda') gambarParkir();
});

// ----- Setelah refresh (Ctrl+R), kembali ke layar terakhir -----
(function pulihkan() {
  let id = sessionStorage.getItem('sp_layar_p') || 'masuk';
  if (id === 'periksa') id = 'formLapor'; // data yang belum dikirim hilang saat refresh
  if (!document.getElementById(id)) id = 'masuk';
  tampil(id, 'tanpa');
})();
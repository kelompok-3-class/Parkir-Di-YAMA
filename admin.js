// ===== Halaman admin (admin.html): login, dashboard, kelola parkiran dan laporan =====
const ADMIN = { user: 'admin', pass: 'admin123' }; // hanya untuk prototipe, bukan keamanan sungguhan
const STATUS = ['Menunggu', 'Diproses', 'Ditemukan'];

const sesi = () => { try { return JSON.parse(sessionStorage.getItem('sp_sesi_a')); } catch { return null; } };
const boleh = (id) => id === 'loginAdmin' || !!sesi();

function tampil(id, arah = 'maju') {
  if (!boleh(id)) { id = 'loginAdmin'; arah = 'tanpa'; }
  document.querySelectorAll('.layar').forEach((s) => { s.hidden = s.id !== id; s.classList.remove('maju', 'mundur'); });
  if (arah !== 'tanpa') $('#' + id).classList.add(arah);
  sessionStorage.setItem('sp_layar_a', id);
  $('#btnHeader').hidden = !sesi();
  if (id === 'dashAdmin') gambarDash();
  if (id === 'panelAdmin') {
    $('#adminFeedback').hidden = true;
    $('#adminFeedback').textContent = '';
    gambarAdmin();
  }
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
  const jumlah = Object.fromEntries(STATUS.map((status) => [status, laporan.filter((l) => statusLaporan(l) === status).length]));
  const tidakValid = laporan.filter((l) => !statusLaporan(l)).length;
  $('#dashboardFeedback').hidden = !tidakValid;
  $('#dashboardFeedback').textContent = tidakValid
    ? `${tidakValid} laporan memiliki status yang perlu diperiksa di halaman Kelola Data.` : '';
  $('#ringkas').innerHTML = STATUS
    .map((status, i) => `<div class="tile naik" style="--i:${i}"><b data-t="${jumlah[status]}">0</b><span>${status}</span></div>`).join('');
  const penuh = parkiran.filter((p) => p.isi >= p.kap).length;
  $('#infoParkir').innerHTML = `<span>Parkiran penuh</span><span><b data-t="${penuh}">0</b> dari ${parkiran.length}</span>`;
  animasiAngka($('#dashAdmin'));
}
function statusLaporan(l) {
  return STATUS.includes(l.status) ? l.status : null;
}
function formatTanggal(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  const tanggal = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const jam = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${tanggal}, ${jam}`;
}
function setFeedbackAdmin(message, jenis) {
  const feedback = $('#adminFeedback');
  feedback.textContent = message;
  feedback.className = `admin-feedback ${jenis}`;
  feedback.hidden = false;
}
function gambarAdmin() {
  $('#adminParkir').innerHTML = parkiran.map((p, i) => `<label>${p.kode} ${p.nama} (kapasitas ${p.kap})
    <input type="number" min="0" max="${p.kap}" value="${p.isi}" data-parkir="${i}"></label>`).join('');
  if (!laporan.length) { $('#adminLaporan').innerHTML = '<p>Belum ada laporan masuk.</p>'; return; }
  $('#adminLaporan').innerHTML = [...laporan].reverse().map((l, i) => {
    const id = String(l.kode || l.id || '');
    const status = statusLaporan(l);
    return `<article class="item admin-report" data-report-id="${esc(id)}" style="--i:${Math.min(i, 8)}">
      <h4>${esc(l.kode || 'Laporan kehilangan')}</h4>
      <dl class="admin-report-details">
        <div><dt>Nama pelapor</dt><dd>${esc(l.pelapor || '-')}</dd></div>
        <div><dt>Jenis barang</dt><dd>${esc(l.barang || '-')}</dd></div>
        <div><dt>Lokasi</dt><dd>${esc(l.lokasi || '-')}</dd></div>
        <div><dt>Tanggal dibuat</dt><dd>${formatTanggal(l.tanggalDibuat || l.waktu)}</dd></div>
        <div><dt>NIM</dt><dd>${esc(l.nim || '-')}</dd></div>
        <div><dt>Nomor WhatsApp</dt><dd>${esc(l.wa || '-')}</dd></div>
        <div><dt>Deskripsi/ciri-ciri</dt><dd>${esc(l.ciri || '-')}</dd></div>
      </dl>
      ${status ? `<span class="tag ${status}">${status}</span>` : '<p class="status-invalid">Status laporan perlu ditetapkan ulang melalui tombol Perbarui Status.</p>'}
      <button type="button" class="btn btn-perbarui-status" data-id="${esc(id)}" data-status-valid="${Boolean(status)}">Perbarui Status</button>
      <div class="status-editor" data-status-editor="${esc(id)}" hidden>
        <label for="status-${i}">Status laporan
          <select id="status-${i}" data-status-select>${STATUS.map((s) => `<option value="${s}"${s === status ? ' selected' : ''}>${s}</option>`).join('')}</select>
        </label>
        <div class="status-actions">
          <button type="button" class="btn btn-simpan-status" data-id="${esc(id)}">Simpan</button>
          <button type="button" class="btn outline btn-batal-status" data-id="${esc(id)}">Batal</button>
        </div>
      </div>
      <button type="button" class="btn bahaya" data-hapus="${esc(id)}">Hapus laporan</button>
    </article>`;
  }).join('');
}
document.addEventListener('change', (e) => {
  const t = e.target;
  if (!sesi()) return; // hanya admin yang boleh mengubah data
  if (t.dataset.parkir !== undefined) {
    muat(); // ambil data terbaru dulu supaya laporan baru dari pengunjung tidak tertimpa
    const p = parkiran[t.dataset.parkir];
    p.isi = Math.max(0, Math.min(p.kap, Number(t.value) || 0));
    simpan(K_PARKIR, parkiran);
    t.value = p.isi;
  }
});

function kartuLaporan(id) {
  return [...document.querySelectorAll('.admin-report')].find((item) => item.dataset.reportId === id);
}
document.addEventListener('click', (e) => {
  const mulai = e.target.closest('.btn-perbarui-status');
  if (mulai && sesi()) {
    const card = kartuLaporan(mulai.dataset.id);
    if (!card) return;
    card.querySelector('[data-status-editor]').hidden = false;
    mulai.hidden = true;
    const select = card.querySelector('[data-status-select]');
    if (mulai.dataset.statusValid !== 'true') select.selectedIndex = -1;
    select.focus();
    $('#adminFeedback').hidden = true;
    return;
  }
  const batal = e.target.closest('.btn-batal-status');
  if (batal && sesi()) {
    const card = kartuLaporan(batal.dataset.id);
    if (card) {
      card.querySelector('[data-status-editor]').hidden = true;
      card.querySelector('.btn-perbarui-status').hidden = false;
    }
    return;
  }
  const simpanStatus = e.target.closest('.btn-simpan-status');
  if (!simpanStatus || !sesi()) return;
  const card = kartuLaporan(simpanStatus.dataset.id);
  const select = card?.querySelector('[data-status-select]');
  if (!card || !select || !STATUS.includes(select.value)) {
    setFeedbackAdmin('Pilih status laporan yang valid.', 'gagal');
    return;
  }
  try {
    muat();
    const l = laporan.find((item) => String(item.kode || item.id || '') === simpanStatus.dataset.id);
    if (!l) {
      setFeedbackAdmin('Laporan tidak ditemukan. Muat ulang daftar lalu coba lagi.', 'gagal');
      gambarAdmin();
      return;
    }
    const statusSebelumnya = l.status;
    const tanggalSebelumnya = l.tanggalDiperbarui;
    l.status = select.value;
    l.tanggalDiperbarui = new Date().toISOString();
    try {
      simpan(K_LAPORAN, laporan);
    } catch (error) {
      l.status = statusSebelumnya;
      if (tanggalSebelumnya === undefined) delete l.tanggalDiperbarui;
      else l.tanggalDiperbarui = tanggalSebelumnya;
      throw error;
    }
    gambarAdmin();
    setFeedbackAdmin('Status laporan berhasil diperbarui.', 'sukses');
  } catch (error) {
    console.error('Gagal memperbarui status laporan.', error);
    setFeedbackAdmin('Status laporan gagal disimpan. Periksa penyimpanan browser lalu coba lagi.', 'gagal');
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
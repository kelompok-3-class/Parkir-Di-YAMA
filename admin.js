// ===== Halaman admin: Supabase Auth, laporan, dan kapasitas parkir =====
const STATUS = ['Menunggu', 'Diproses', 'Ditemukan'];
const supabaseClient = window.supabaseClient;
let sessionAdmin = null;
let laporanAdmin = [];
let pesanAdmin = [];

const boleh = (id) => id === 'loginAdmin' || Boolean(sessionAdmin);

function setDashboardFeedback(message, jenis = 'gagal') {
  const feedback = $('#dashboardFeedback');
  feedback.textContent = message;
  feedback.className = `admin-feedback ${jenis}`;
  feedback.hidden = !message;
}
function setFeedbackAdmin(message, jenis = 'gagal') {
  const activeScreen = document.querySelector('.layar:not([hidden])')?.id;
  const feedbackId = activeScreen === 'panelAdmin' ? 'adminFeedback'
    : activeScreen === 'pesanAdmin' ? 'pesanFeedback' : 'dashboardFeedback';
  const feedback = $('#' + feedbackId);
  feedback.textContent = message;
  feedback.className = `admin-feedback ${jenis}`;
  feedback.hidden = !message;
}

function tampil(id, arah = 'maju') {
  if (!boleh(id)) { id = 'loginAdmin'; arah = 'tanpa'; }
  document.querySelectorAll('.layar').forEach((screen) => {
    screen.hidden = screen.id !== id;
    screen.classList.remove('maju', 'mundur');
  });
  if (arah !== 'tanpa') $('#' + id).classList.add(arah);
  $('#btnHeader').hidden = !sessionAdmin;
  if (id === 'dashAdmin') gambarDash();
  if (id === 'panelAdmin') {
    $('#adminFeedback').hidden = true;
    $('#adminFeedback').textContent = '';
    gambarParkirAdmin();
    $('#adminLaporan').innerHTML = '<p>Memuat laporan...</p>';
    void muatLaporanAdmin();
  }
  if (id === 'pesanAdmin') {
    $('#pesanFeedback').hidden = true;
    $('#pesanFeedback').textContent = '';
    $('#daftarPesanAdmin').innerHTML = '<p>Memuat pesan...</p>';
    void muatPesanAdmin();
  }
  scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-ke]');
  if (button) tampil(button.dataset.ke, button.hasAttribute('data-balik') ? 'mundur' : 'maju');
});

$('#btnHeader').addEventListener('click', () => { void keluar(); });
$('#btnKeluar').addEventListener('click', () => { void keluar(); });

$('#formLogin').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#galatLogin').textContent = '';
  if (!supabaseClient) {
    $('#galatLogin').textContent = 'Supabase belum dikonfigurasi. Lengkapi URL dan anon key di supabase.js.';
    return;
  }
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: $('#email').value.trim(),
      password: $('#pass').value,
    });
    if (error || !data.session) {
      $('#galatLogin').textContent = 'Email atau password salah.';
      return;
    }
    sessionAdmin = data.session;
    $('#formLogin').reset();
    const laporanDimuat = await muatLaporanAdmin();
    tampil('dashAdmin');
    if (!laporanDimuat) setDashboardFeedback('Daftar laporan gagal dimuat. Periksa koneksi lalu coba lagi.');
  } catch (error) {
    console.error('Login admin Supabase gagal.', error);
    $('#galatLogin').textContent = 'Email atau password salah.';
  }
});

async function keluar() {
  if (!supabaseClient) {
    sessionAdmin = null;
    tampil('loginAdmin', 'mundur');
    return;
  }
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    sessionAdmin = null;
    tampil('loginAdmin', 'mundur');
  } catch (error) {
    console.error('Logout admin Supabase gagal.', error);
    setFeedbackAdmin('Logout gagal. Silakan coba lagi.');
  }
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    sessionAdmin = session;
    if (!session) tampil('loginAdmin', 'tanpa');
  });
}

async function pulihkanSesi() {
  if (!supabaseClient) {
    tampil('loginAdmin', 'tanpa');
    $('#galatLogin').textContent = 'Supabase belum dikonfigurasi. Lengkapi URL dan anon key di supabase.js.';
    return;
  }
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    sessionAdmin = data.session;
    if (!sessionAdmin) {
      tampil('loginAdmin', 'tanpa');
      return;
    }
    const laporanDimuat = await muatLaporanAdmin();
    tampil('dashAdmin', 'tanpa');
    if (!laporanDimuat) setDashboardFeedback('Daftar laporan gagal dimuat. Periksa koneksi lalu coba lagi.');
  } catch (error) {
    console.error('Gagal memeriksa sesi admin Supabase.', error);
    sessionAdmin = null;
    tampil('loginAdmin', 'tanpa');
    $('#galatLogin').textContent = 'Sesi tidak dapat diperiksa. Periksa koneksi lalu coba masuk kembali.';
  }
}

function gambarDash() {
  const jumlah = Object.fromEntries(STATUS.map((status) => [
    status, laporanAdmin.filter((laporan) => statusLaporan(laporan) === status).length,
  ]));
  const statusTakDikenal = laporanAdmin.filter((laporan) => !statusLaporan(laporan)).length;
  setDashboardFeedback(statusTakDikenal
    ? `${statusTakDikenal} laporan memiliki status yang perlu diperiksa di halaman Kelola Data.` : '', 'gagal');
  $('#ringkas').innerHTML = STATUS
    .map((status, i) => `<div class="tile naik" style="--i:${i}"><b data-t="${jumlah[status]}">0</b><span>${status}</span></div>`).join('');
  const penuh = parkiran.filter((p) => p.isi >= p.kap).length;
  $('#infoParkir').innerHTML = `<span>Parkiran penuh</span><span><b data-t="${penuh}">0</b> dari ${parkiran.length}</span>`;
  animasiAngka($('#dashAdmin'));
}

function statusLaporan(laporan) {
  return STATUS.includes(laporan.status) ? laporan.status : null;
}
function formatTanggal(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  const tanggal = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const jam = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${tanggal}, ${jam}`;
}
function gambarParkirAdmin() {
  $('#adminParkir').innerHTML = parkiran.map((p, i) => `<label>${esc(p.kode)} ${esc(p.nama)} (kapasitas ${p.kap})
    <input type="number" min="0" max="${p.kap}" value="${p.isi}" data-parkir="${i}"></label>`).join('');
}
function gambarAdmin() {
  if (!laporanAdmin.length) {
    $('#adminLaporan').innerHTML = '<p>Belum ada laporan masuk.</p>';
    return;
  }
  $('#adminLaporan').innerHTML = laporanAdmin.map((laporan, i) => {
    const id = String(laporan.id);
    const status = statusLaporan(laporan);
    return `<article class="item admin-report" data-report-id="${esc(id)}" style="--i:${Math.min(i, 8)}">
      <h4>${esc(laporan.jenis_barang || 'Barang tidak disebutkan')}</h4>
      <dl class="admin-report-details">
        <div><dt>ID laporan</dt><dd>${esc(id)}</dd></div>
        <div><dt>Token</dt><dd>${esc(laporan.token || '-')}</dd></div>
        <div><dt>Nama pelapor</dt><dd>${esc(laporan.nama_pelapor || '-')}</dd></div>
        <div><dt>Jenis barang</dt><dd>${esc(laporan.jenis_barang || '-')}</dd></div>
        <div><dt>Lokasi</dt><dd>${esc(laporan.lokasi || '-')}</dd></div>
        <div><dt>Deskripsi/ciri-ciri</dt><dd>${esc(laporan.deskripsi || '-')}</dd></div>
        <div><dt>NIM</dt><dd>${esc(laporan.nim || '-')}</dd></div>
        <div><dt>Nomor WhatsApp</dt><dd>${esc(laporan.nomor_whatsapp || '-')}</dd></div>
        <div><dt>Tanggal dibuat</dt><dd>${formatTanggal(laporan.tanggal_dibuat)}</dd></div>
        <div><dt>Tanggal diperbarui</dt><dd>${laporan.tanggal_diperbarui ? formatTanggal(laporan.tanggal_diperbarui) : 'Belum diperbarui'}</dd></div>
      </dl>
      ${status ? `<span class="tag ${status}">${status}</span>` : '<p class="status-invalid">Status laporan perlu ditetapkan ulang melalui tombol Perbarui Status.</p>'}
      <button type="button" class="btn btn-perbarui-status" data-id="${esc(id)}" data-status-valid="${Boolean(status)}">Perbarui Status</button>
      <div class="status-editor" data-status-editor="${esc(id)}" hidden>
        <label for="status-${i}">Status laporan
          <select id="status-${i}" data-status-select>${STATUS.map((item) => `<option value="${item}"${item === status ? ' selected' : ''}>${item}</option>`).join('')}</select>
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

async function muatLaporanAdmin() {
  if (!sessionAdmin || !supabaseClient) return false;
  try {
    const { data, error } = await supabaseClient.from('laporan').select('*')
      .order('tanggal_dibuat', { ascending: false });
    if (error) throw error;
    laporanAdmin = data || [];
    if (!$('#panelAdmin').hidden) gambarAdmin();
    return true;
  } catch (error) {
    console.error('Gagal memuat laporan admin dari Supabase.', error);
    $('#adminLaporan').innerHTML = '<p class="galat">Daftar laporan gagal dimuat. Periksa koneksi lalu coba lagi.</p>';
    setFeedbackAdmin('Daftar laporan gagal dimuat. Periksa koneksi lalu coba lagi.');
    return false;
  }
}

function gambarPesanAdmin() {
  const daftar = $('#daftarPesanAdmin');
  if (!pesanAdmin.length) {
    daftar.innerHTML = '<p>Belum ada pesan masuk.</p>';
    return;
  }
  daftar.innerHTML = pesanAdmin.map((pesan, i) => {
    const id = String(pesan.id);
    const sudahDibalas = pesan.status === 'Sudah Dibalas';
    const statusValid = sudahDibalas || pesan.status === 'Belum Dibalas';
    const status = statusValid ? pesan.status : 'Status tidak diketahui';
    const balasan = pesan.balasan
      ? `<div class="pesan-balasan"><strong>Balasan admin</strong><p>${esc(pesan.balasan)}</p>
          <small>${pesan.tanggal_dibalas ? formatTanggal(pesan.tanggal_dibalas) : 'Tanggal balasan tidak tersedia'}</small></div>`
      : '';
    return `<article class="item admin-message" data-message-id="${esc(id)}" style="--i:${Math.min(i, 8)}">
      <h3>${esc(pesan.nama_pengirim || 'Nama tidak tersedia')}</h3>
      <dl class="admin-message-details">
        <div><dt>Kontak</dt><dd>${esc(pesan.kontak || 'Tidak dicantumkan')}</dd></div>
        <div><dt>Tanggal dibuat</dt><dd>${formatTanggal(pesan.tanggal_dibuat)}</dd></div>
        ${pesan.token_pesan ? `<div class="admin-message-token"><dt>Token pengunjung</dt><dd>${esc(pesan.token_pesan)}</dd></div>` : ''}
      </dl>
      <p class="pesan-isi">${esc(pesan.pesan || '')}</p>
      <span class="tag-pesan ${sudahDibalas ? 'sudah-dibalas' : 'belum-dibalas'}">${esc(status)}</span>
      ${balasan}
      <button type="button" class="btn outline btn-balas-pesan" data-id="${esc(id)}">${pesan.balasan ? 'Edit Balasan' : 'Balas'}</button>
      <div class="pesan-editor" data-pesan-editor="${esc(id)}" hidden>
        <label for="balasan-${esc(id)}">Balasan
          <textarea id="balasan-${esc(id)}" data-balasan-input maxlength="2000" rows="4">${esc(pesan.balasan || '')}</textarea>
        </label>
        <div class="status-actions">
          <button type="button" class="btn btn-simpan-balasan" data-id="${esc(id)}">Simpan Balasan</button>
          <button type="button" class="btn outline btn-batal-balasan" data-id="${esc(id)}">Batal</button>
        </div>
      </div>
    </article>`;
  }).join('');
}

async function muatPesanAdmin() {
  if (!sessionAdmin || !supabaseClient) return false;
  try {
    const { data, error } = await supabaseClient.from('pesan_admin').select('*')
      .order('tanggal_dibuat', { ascending: false });
    if (error) throw error;
    pesanAdmin = data || [];
    gambarPesanAdmin();
    return true;
  } catch (error) {
    console.error('Gagal memuat pesan admin dari Supabase.', error);
    $('#daftarPesanAdmin').innerHTML = '<p class="galat">Pesan masuk gagal dimuat. Periksa koneksi lalu coba lagi.</p>';
    setFeedbackAdmin('Pesan masuk gagal dimuat. Periksa koneksi lalu coba lagi.');
    return false;
  }
}

document.addEventListener('change', (e) => {
  const input = e.target;
  if (!sessionAdmin || input.dataset.parkir === undefined) return;
  muat();
  const p = parkiran[input.dataset.parkir];
  p.isi = Math.max(0, Math.min(p.kap, Number(input.value) || 0));
  simpan(K_PARKIR, parkiran);
  input.value = p.isi;
});

function kartuLaporan(id) {
  return [...document.querySelectorAll('.admin-report')].find((item) => item.dataset.reportId === id);
}
function kartuPesan(id) {
  return [...document.querySelectorAll('.admin-message')].find((item) => item.dataset.messageId === id);
}
document.addEventListener('click', async (e) => {
  const balas = e.target.closest('.btn-balas-pesan');
  if (balas && sessionAdmin) {
    const card = kartuPesan(balas.dataset.id);
    if (!card) return;
    const editor = card.querySelector('[data-pesan-editor]');
    const textarea = card.querySelector('[data-balasan-input]');
    const pesan = pesanAdmin.find((item) => String(item.id) === balas.dataset.id);
    textarea.value = pesan?.balasan || '';
    editor.hidden = false;
    textarea.focus();
    return;
  }
  const batalBalasan = e.target.closest('.btn-batal-balasan');
  if (batalBalasan && sessionAdmin) {
    const card = kartuPesan(batalBalasan.dataset.id);
    const editor = card?.querySelector('[data-pesan-editor]');
    const textarea = card?.querySelector('[data-balasan-input]');
    const pesan = pesanAdmin.find((item) => String(item.id) === batalBalasan.dataset.id);
    if (editor && textarea) {
      textarea.value = pesan?.balasan || '';
      editor.hidden = true;
    }
    return;
  }
  const simpanBalasan = e.target.closest('.btn-simpan-balasan');
  if (simpanBalasan && sessionAdmin) {
    const card = kartuPesan(simpanBalasan.dataset.id);
    const textarea = card?.querySelector('[data-balasan-input]');
    const balasan = textarea?.value.trim();
    if (!balasan) {
      setFeedbackAdmin('Isi balasan terlebih dahulu.');
      return;
    }
    simpanBalasan.disabled = true;
    try {
      const { data, error } = await supabaseClient.from('pesan_admin')
        .update({
          balasan,
          status: 'Sudah Dibalas',
          tanggal_dibalas: new Date().toISOString(),
        })
        .eq('id', simpanBalasan.dataset.id).select('id').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Tidak ada pesan yang diperbarui.');
    } catch (error) {
      console.error('Gagal menyimpan balasan admin di Supabase.', error);
      setFeedbackAdmin('Balasan gagal disimpan. Periksa koneksi lalu coba lagi.');
      simpanBalasan.disabled = false;
      return;
    }
    const dimuat = await muatPesanAdmin();
    setFeedbackAdmin(dimuat
      ? 'Balasan berhasil disimpan.'
      : 'Balasan tersimpan, tetapi daftar pesan gagal dimuat. Muat ulang halaman.',
    dimuat ? 'sukses' : 'gagal');
    return;
  }
  const mulai = e.target.closest('.btn-perbarui-status');
  if (mulai && sessionAdmin) {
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
  if (batal && sessionAdmin) {
    const card = kartuLaporan(batal.dataset.id);
    if (card) {
      card.querySelector('[data-status-editor]').hidden = true;
      card.querySelector('.btn-perbarui-status').hidden = false;
    }
    return;
  }
  const simpanStatus = e.target.closest('.btn-simpan-status');
  if (!simpanStatus || !sessionAdmin) return;
  const card = kartuLaporan(simpanStatus.dataset.id);
  const select = card?.querySelector('[data-status-select]');
  if (!card || !select || !STATUS.includes(select.value)) {
    setFeedbackAdmin('Pilih status laporan yang valid.');
    return;
  }
  try {
    const { data, error } = await supabaseClient.from('laporan')
      .update({ status: select.value, tanggal_diperbarui: new Date().toISOString() })
      .eq('id', simpanStatus.dataset.id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Tidak ada laporan yang diperbarui.');
  } catch (error) {
    console.error('Gagal memperbarui status laporan di Supabase.', error);
    setFeedbackAdmin('Status laporan gagal disimpan. Periksa koneksi lalu coba lagi.');
    return;
  }
  const diperbarui = await muatLaporanAdmin();
  setFeedbackAdmin(diperbarui
    ? 'Status laporan berhasil diperbarui.'
    : 'Status tersimpan, tetapi daftar laporan gagal dimuat. Muat ulang halaman.', diperbarui ? 'sukses' : 'gagal');
});

document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-hapus]');
  if (!button || !sessionAdmin) return;
  const id = button.dataset.hapus;
  if (!confirm('Hapus laporan ini? Laporan tidak dapat dikembalikan.')) return;
  try {
    const { data, error } = await supabaseClient.from('laporan').delete()
      .eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Tidak ada laporan yang dihapus.');
  } catch (error) {
    console.error('Gagal menghapus laporan dari Supabase.', error);
    setFeedbackAdmin('Laporan gagal dihapus. Periksa koneksi lalu coba lagi.');
    return;
  }
  const diperbarui = await muatLaporanAdmin();
  setFeedbackAdmin(diperbarui
    ? 'Laporan berhasil dihapus.'
    : 'Laporan terhapus, tetapi daftar gagal dimuat. Muat ulang halaman.', diperbarui ? 'sukses' : 'gagal');
});

addEventListener('data-berubah', () => {
  const id = document.querySelector('.layar:not([hidden])')?.id;
  if (id === 'dashAdmin') gambarDash();
  if (id === 'panelAdmin' && !document.activeElement?.closest('#panelAdmin input, #panelAdmin select')) gambarParkirAdmin();
});

void pulihkanSesi();

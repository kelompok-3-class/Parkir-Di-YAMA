# Product Requirements Document (PRD)

## Parkir Di-YAMA

| Informasi | Nilai |
|---|---|
| Versi dokumen | 1.1 |
| Status | Revisi untuk implementasi |
| Tanggal | 15 Desember 2026 |
| Pemilik produk | Tim Parkir Di-YAMA |
| Platform | Web statis HTML, CSS, dan JavaScript |
| Deployment | Portal Control Panel kampus; domain `parkirdiyama.cloud.uym.ac.id` |

## 1. Ringkasan Eksekutif

Parkir Di-YAMA adalah aplikasi web untuk membantu warga Universitas Yatsi Madani melihat informasi kapasitas parkir dan melaporkan barang hilang. Pengunjung menggunakan aplikasi tanpa akun. Admin mengelola kapasitas parkir dan memperbarui status laporan.

Versi ini adalah **demo lokal satu perangkat**. Data disimpan menggunakan `localStorage`, sehingga halaman pengunjung dan admin hanya berbagi data pada browser/perangkat yang sama. Penggunaan lintas perangkat memerlukan backend dengan API dan penyimpanan bersama; pekerjaan ini direncanakan pada milestone M2.

Setiap laporan akan memperoleh token unik `PKR-XXXXXX` yang ditampilkan satu kali setelah laporan dikirim. Pelapor menggunakan token itu untuk melihat rincian yang diizinkan dan status terbaru. Fitur token dan alur baru dalam dokumen ini adalah kebutuhan produk dan belum tersedia pada kode saat ini.

## 2. Latar Belakang dan Tujuan Produk

Informasi kapasitas parkir dan tindak lanjut barang hilang sering tersebar atau harus ditanyakan langsung. Produk ini menyediakan satu tempat untuk melihat kondisi parkir, mencatat laporan kehilangan, dan memeriksa tindak lanjutnya.

### Tujuan

1. Menyajikan kapasitas dan kondisi parkir yang mudah dipahami.
2. Mempermudah pengunjung membuat laporan kehilangan tanpa membuat akun.
3. Memberikan cara privat dan sederhana untuk memeriksa laporan menggunakan token.
4. Memungkinkan admin memperbarui status laporan dan kapasitas parkir.
5. Mengurangi paparan data pribadi kepada pengunjung lain.

### Indikator keberhasilan

- Pengunjung dapat mengirim laporan tanpa bantuan admin.
- Token dapat menemukan laporan yang tepat dan hanya memberikan rincian yang diizinkan.
- Pembaruan admin tersimpan dan terlihat saat token diperiksa kembali pada demo satu perangkat.
- NIM dan nomor WhatsApp tidak tampil pada daftar publik maupun hasil pemeriksaan token.
- Informasi kapasitas dan waktu pembaruan jelas bagi pengguna.

## 3. Target Pengguna

| Persona | Kebutuhan utama | Hak akses |
|---|---|---|
| Mahasiswa | Mengetahui kondisi parkir, melaporkan barang hilang, dan memantau laporan sendiri | Akses pengunjung; tanpa login |
| Dosen | Memeriksa kapasitas parkir dan melaporkan barang hilang | Akses pengunjung; tanpa login |
| Pegawai/Staff | Memeriksa area parkir yang relevan dan mengirim laporan | Akses pengunjung; tanpa login |
| Admin | Mengelola data kapasitas, melihat detail laporan, dan menindaklanjuti laporan | Login admin dan izin pengelolaan |

## 4. Ruang Lingkup

### In-Scope

- Halaman pengunjung (`index.html`) dan halaman admin (`admin/index.html`).
- Ringkasan kapasitas parkir, jumlah terisi, dan label penuh/hampir penuh/tersedia.
- Formulir laporan kehilangan, pemeriksaan data sebelum dikirim, dan konfirmasi pengiriman.
- Pembuatan token, penampilan satu kali, dan tombol salin.
- Pemeriksaan rincian dan status laporan dengan token.
- Daftar laporan admin dan alur pembaruan status yang sederhana.
- Pengeditan kapasitas parkir oleh admin.
- Validasi input, tampilan responsif, dan perlindungan data pribadi.

### Out-of-Scope untuk versi ini

- Akun atau profil pengunjung.
- Pelacakan GPS, pesan/notifikasi otomatis, analitik individu, pembayaran, dan reservasi parkir.
- Penyimpanan isi foto secara permanen. Prototipe saat ini hanya mencatat nama file foto yang dipilih.
- Sinkronisasi lintas perangkat sebelum backend M2 tersedia.

## 5. Alur Pengguna

### 5.1 Membuat laporan dan menerima token

1. Pengunjung membuka halaman utama, memilih **Lapor Kehilangan**, lalu **Buat Laporan**.
2. Pengunjung mengisi nama, NIM, nama barang, ciri-ciri/deskripsi, lokasi terakhir, nomor WhatsApp, dan foto opsional. Prototipe hanya menyimpan nama file foto.
3. Sistem memvalidasi isian dan menampilkan ringkasan untuk diperiksa.
4. Setelah pengunjung mengonfirmasi pengiriman, sistem membuat token unik berformat `PKR-XXXXXX` dan menyimpan laporan dengan status awal **Menunggu**.
5. Sistem menampilkan token tepat satu kali pada layar konfirmasi beserta tombol **Salin Token** dan peringatan berikut:

> Simpan dan salin token ini baik-baik. Token ini adalah satu-satunya cara untuk mengecek status laporan Anda. Token tidak dapat dipulihkan jika hilang.

6. Jika penyalinan otomatis gagal, token tetap ditampilkan agar dapat dipilih dan disalin manual. Setelah pengunjung meninggalkan layar konfirmasi, token tidak ditampilkan kembali.

### 5.2 Memeriksa status menggunakan token

1. Pengunjung membuka **Lihat Laporan Kehilangan** atau bagian **Cek Status Laporan**.
2. Pengunjung memasukkan token dan menekan **Cek Status**.
3. Sistem menerima huruf besar/kecil, mengabaikan spasi dan tanda hubung, lalu membandingkan token dalam bentuk normal.
4. Jika cocok, sistem menampilkan nama pelapor, jenis barang, lokasi, deskripsi, tanggal dibuat, status terbaru, dan tanggal diperbarui.
5. NIM dan nomor WhatsApp tidak ditampilkan kepada pemegang token.
6. Jika token tidak ditemukan, sistem menampilkan pesan ramah dan membiarkan input tetap terisi agar dapat dikoreksi.

### 5.3 Admin memperbarui status

1. Admin membuka halaman admin dan login.
2. Admin memilih laporan dari daftar; NIM dan nomor WhatsApp hanya tersedia di area admin.
3. Setiap laporan memiliki tombol **Perbarui Status**. Klik tombol menampilkan pilihan **Menunggu**, **Diproses**, dan **Ditemukan**, serta tombol **Simpan**.
4. Admin memilih status dan menekan **Simpan**. Sistem memperbarui `localStorage` dan `tanggalDiperbarui`, lalu menampilkan feedback sukses atau gagal.
5. Pengunjung yang memeriksa token melihat status terbaru pada browser/perangkat yang sama. Sinkronisasi lintas perangkat menunggu backend M2.

## 6. Kebutuhan Fungsional (MoSCoW)

| ID | Prioritas | Kebutuhan |
|---|---|---|
| F-01 | Must | Pengunjung dapat membuka aplikasi tanpa akun dan melihat area parkir, kapasitas, jumlah terisi, serta label kondisi. |
| F-02 | Must | Formulir laporan memvalidasi data wajib, menampilkan ringkasan sebelum kirim, dan memberikan konfirmasi setelah penyimpanan berhasil. |
| F-03 | Must | Setiap laporan memperoleh token unik berformat `PKR-XXXXXX`: prefix `PKR-` diikuti enam karakter alfanumerik uppercase. Karakter `0/O` dan `1/I/L` tidak digunakan. Contoh: `PKR-8A3F2C`. Jika terjadi tabrakan, sistem membuat token baru sebelum menyimpan laporan. |
| F-04 | Must | Token ditampilkan tepat satu kali setelah laporan berhasil dikirim bersama peringatan pada Bagian 5.1. Tombol **Salin Token** wajib tersedia; jika Clipboard API gagal, token tetap terlihat dan dapat disalin manual. |
| F-05 | Must | Pada **Lihat Laporan Kehilangan** / **Cek Status Laporan**, pengunjung dapat memasukkan token. Pencarian tidak peka huruf besar/kecil dan mengabaikan spasi serta tanda hubung. Hasil memuat rincian dan status yang diizinkan; token tidak ditemukan menampilkan pesan ramah tanpa mengosongkan input. |
| F-06 | Must | Status laporan hanya **Menunggu**, **Diproses**, atau **Ditemukan**. Status awal adalah **Menunggu**. Setiap baris laporan admin menyediakan tombol **Perbarui Status** yang membuka pilihan status dan tombol **Simpan**. Simpan perubahan ke `localStorage`, perbarui `tanggalDiperbarui`, dan tampilkan feedback sukses/gagal. |
| F-07 | Should | Untuk demo, halaman admin memakai alur login yang tersedia dan tidak diperlakukan sebagai keamanan produksi. Pada M2, gunakan autentikasi serta otorisasi server sebelum aplikasi mengelola data kampus sungguhan. |
| F-08 | Must | NIM dan nomor WhatsApp hanya dapat dilihat admin. Keduanya tidak boleh muncul pada daftar publik maupun hasil token pengunjung. |
| F-09 | Must | Versi ini menggunakan `localStorage` sebagai penyimpanan demo satu perangkat. `data.js` hanya menyediakan data default, bukan penyimpanan perubahan pengguna. Penggunaan lintas perangkat memerlukan API dan database bersama pada M2. |
| F-10 | Should | Sistem menampilkan waktu terakhir data kapasitas parkir diperbarui agar pengguna dapat menilai kesegaran informasinya. |
| F-11 | Won't | Akun pengunjung, reservasi, GPS, dan integrasi pesan otomatis tidak termasuk versi ini. |

## 7. Kebutuhan Non-Fungsional

### Responsif dan aksesibilitas

- Berfungsi pada ponsel, tablet, dan desktop tanpa scroll horizontal.
- Form, tombol, dan pesan status dapat digunakan dengan keyboard dan memiliki label yang jelas.
- Status tidak dibedakan hanya dengan warna; sertakan teks.
- Layar token mudah dibaca, fokus keyboard terkelola, dan token mudah dipilih/disalin.

### Keamanan dan privasi

- Token diperlakukan sebagai rahasia yang memberi akses ke satu laporan; jangan tampilkan token pada daftar publik atau log analitik.
- Karena token memiliki enam karakter, produksi memerlukan pembatasan percobaan dan pemantauan pencarian di backend.
- Pada backend, simpan representasi token yang aman jika layak dan gunakan HTTPS.
- Escape konten pengguna saat ditampilkan untuk mencegah XSS.
- Jangan menaruh kredensial admin atau rahasia API di berkas JavaScript publik.
- Tetapkan persetujuan, retensi, penghapusan, dan akses terhadap NIM, nomor WhatsApp, serta foto sesuai kebijakan kampus.

### Performa dan kompatibilitas

- Halaman awal dan aksi utama terasa responsif pada jaringan kampus umum.
- Mendukung versi terbaru Chrome, Edge, Firefox, dan Safari; fungsi salin menyediakan fallback jika Clipboard API tidak tersedia atau ditolak.
- Kegagalan penyimpanan ditampilkan dengan jelas; sistem tidak memberi konfirmasi sukses palsu.
- Pastikan tautan aset dan rute benar pada document root Portal Control Panel maupun konfigurasi subdirektori `/Parkir-Di-YAMA`.

### Batasan sinkronisasi

- `localStorage` hanya tersedia pada browser/perangkat yang sama. Event `storage` dapat memperbarui tab lain pada origin dan browser yang sama, tetapi bukan perangkat berbeda.
- Versi ini adalah demo lokal satu perangkat. Data kapasitas dan laporan lintas perangkat memerlukan backend/API bersama dan direncanakan pada M2.

## 8. Rancangan Data

Contoh struktur logis satu laporan (bukan kode implementasi):

| Field | Tipe/aturan | Akses dan catatan |
|---|---|---|
| `id` | ID internal unik | Internal; bukan token publik |
| `token` | String unik, format `PKR-XXXXXX` | Rahasia pemegang laporan; pada demo tersimpan bersama laporan di `localStorage` |
| `namaPelapor` | String, wajib | Ditampilkan pada hasil token dan panel admin |
| `nim` | String, wajib | Pribadi; admin saja |
| `jenisBarang` | String, wajib | Ditampilkan pada hasil token |
| `lokasi` | String, wajib | Ditampilkan pada hasil token |
| `deskripsi` | String dengan batas panjang | Ciri-ciri barang; sanitasi sebelum ditampilkan |
| `nomorWhatsApp` | String tervalidasi | Pribadi; admin saja |
| `foto` | Nama file opsional | Prototipe hanya mencatat nama file, bukan isi foto |
| `tanggalDibuat` | Timestamp | Ditampilkan pada hasil token |
| `tanggalDiperbarui` | Timestamp | Diperbarui saat admin menyimpan perubahan status |
| `status` | Enum tiga nilai | `Menunggu`, `Diproses`, atau `Ditemukan`; nilai awal `Menunggu` |

Pada prototipe, laporan disimpan di key `sp_laporan` dan data parkir di `sp_parkiran`. `data.js` menyediakan nilai default area parkir P1-P4; nilai tersebut bukan sumber penyimpanan perubahan pengguna. Pada M2, API dan database menjadi sumber data bersama. Token yang dikirim ke backend sebaiknya tidak disimpan sebagai teks biasa jika rancangan autentikasi memungkinkan.

### Pesan Admin

| Field | Tipe/aturan | Akses dan catatan |
|---|---|---|
| `id` | Bigint identity, primary key | ID internal pesan |
| `nama_pengirim` | Text, wajib | Nama pengunjung |
| `kontak` | Text, opsional | Kontak WhatsApp atau email |
| `pesan` | Text, wajib | Isi pesan pengunjung |
| `balasan` | Text, opsional | Diisi admin saat membalas |
| `status` | Text, default `Belum Dibalas` | Nilai: `Belum Dibalas` atau `Sudah Dibalas` |
| `tanggal_dibuat` | Timestamptz, default `now()` | Waktu pesan dikirim |
| `tanggal_dibalas` | Timestamptz, opsional | Diisi saat admin menyimpan balasan |
| `token_pesan` | Text, unique, format `CHT-XXXXXX` | Token unik untuk pemilik pesan; enam karakter uppercase tanpa `0/O/1/I/L` |

Kebijakan RLS tabel `pesan_admin`: peran `anon` hanya boleh `INSERT`; peran `authenticated` (admin) boleh `SELECT` dan `UPDATE`. Peran `anon` tidak boleh `SELECT`, `UPDATE`, atau `DELETE`. `token_pesan` memiliki constraint unique. Pengunjung mengirim pesan satu arah tanpa login; payload insert hanya berisi `token_pesan`, `nama_pengirim`, `kontak`, `pesan`, dan `status`. Insert tidak meminta baris kembali dengan `.select()`. Sebelum insert, aplikasi memeriksa kandidat melalui RPC `cek_pesan_admin`, bukan membaca tabel secara langsung sehingga tidak membutuhkan hak `SELECT` anon. Jika token sudah digunakan, aplikasi membuat kandidat baru; constraint unique tetap menjadi perlindungan terhadap benturan konkuren dan insert dicoba ulang pada konflik.

Pemeriksaan keunikan token dan balasan publik menggunakan RPC `cek_pesan_admin(p_token text)` yang dikonfigurasi di Supabase sebagai `SECURITY DEFINER` dengan `search_path` tetap ke skema tepercaya. Fungsi menormalisasi token dengan mengabaikan kapitalisasi, spasi, dan tanda hubung, lalu hanya mengembalikan `nama_pengirim`, `pesan`, `balasan`, `status`, `tanggal_dibuat`, dan `tanggal_dibalas` untuk token yang cocok. Fungsi tidak mengembalikan `kontak` atau informasi kontak lain; hak `EXECUTE` untuk `PUBLIC` dicabut dan diberikan kepada `anon`. Pengunjung hanya dapat melihat pesan dan balasan secara read-only menggunakan token; tidak ada mekanisme balas untuk pengunjung. Kebijakan RLS dan RPC dibuat di Supabase, bukan dijalankan dari JavaScript.

## 9. Rancangan UI/UX Singkat

- **Konfirmasi token:** tampilkan token `PKR-XXXXXX` dengan kontras tinggi tepat satu kali, peringatan persis seperti Bagian 5.1, dan tombol **Salin Token**. Jika penyalinan gagal, tampilkan token yang dapat dipilih manual.
- **Cek status:** letakkan input di bagian **Lihat Laporan Kehilangan** / **Cek Status Laporan**. Terima variasi kapitalisasi, spasi, dan tanda hubung; pertahankan isi input jika pencarian gagal.
- **Detail hasil:** tampilkan nama pelapor, jenis barang, lokasi, deskripsi, tanggal dibuat, status terbaru, dan tanggal diperbarui. Jangan tampilkan NIM atau nomor WhatsApp kepada pemegang token.
- **Admin:** tiap laporan memiliki tombol **Perbarui Status**. Klik menampilkan dropdown berisi tiga status dan tombol **Simpan**; tampilkan feedback sukses/gagal tanpa modal berlapis.
- **Parkir:** pertahankan tampilan kapasitas dan kondisi dengan label teks, tidak hanya warna.
- Semua komponen mengikuti gaya visual biru Universitas Yatsi Madani dan mudah digunakan pada layar kecil.

## 10. Kriteria Penerimaan

| Fitur | Kriteria penerimaan |
|---|---|
| Pembuatan token | Setiap laporan tersimpan dengan token unik berformat `PKR-` dan tepat enam karakter uppercase dari alfabet yang mengecualikan `0/O` dan `1/I/L`. Tabrakan memicu pembuatan ulang sebelum penyimpanan. |
| Penampilan token | Token hanya tampil sekali setelah laporan dikirim. Peringatan yang tampil harus persis: “Simpan dan salin token ini baik-baik. Token ini adalah satu-satunya cara untuk mengecek status laporan Anda. Token tidak dapat dipulihkan jika hilang.” |
| Salin token | Tombol **Salin Token** menyalin token dan memberi feedback. Jika Clipboard API gagal, token tetap tampil, dapat dipilih, dan dapat disalin manual. |
| Normalisasi token | Pencarian berhasil tanpa membedakan kapitalisasi dan setelah spasi/tanda hubung diabaikan. Contoh `pkr-8a3f2c` mengarah ke token yang sama dengan `PKR-8A3F2C`. |
| Detail token valid | Hasil menampilkan nama pelapor, jenis barang, lokasi, deskripsi, tanggal dibuat, status terbaru, dan tanggal diperbarui untuk token yang tepat. |
| Privasi hasil | NIM dan nomor WhatsApp tidak tampil pada hasil pemegang token atau daftar publik; keduanya hanya tersedia di area admin. |
| Token tidak ditemukan | Pesan ramah tampil dan input token tetap terisi agar pengguna dapat mengoreksi. Tidak ada rincian laporan lain yang dibocorkan. |
| Status awal | Laporan baru disimpan dengan status **Menunggu**. Tidak ada nilai status lain di luar tiga pilihan yang ditentukan. |
| Pembaruan admin | Tombol **Perbarui Status** membuka pilihan tiga status dan tombol **Simpan**. Simpan memperbarui `localStorage` serta `tanggalDiperbarui`, lalu menampilkan feedback sukses atau gagal. |
| Sinkronisasi demo | Perubahan dapat dibaca kembali oleh halaman pengunjung/admin pada browser dan perangkat yang sama. Tidak dijanjikan sinkronisasi lintas perangkat sebelum backend M2. |
| Responsif | Form, layar token, dan kontrol admin dapat dibaca dan digunakan pada lebar ponsel 320 px tanpa kontrol terpotong. |

## 11. Risiko dan Catatan Teknis

1. **Token hilang:** tidak ada pemulihan token pada alur awal. Peringatan dan tombol salin harus terlihat; token tidak ditampilkan ulang setelah layar konfirmasi ditinggalkan.
2. **Token dapat ditebak:** enam karakter lebih mudah ditebak daripada token panjang. Pada demo lokal risikonya dibatasi oleh ruang lingkup satu perangkat; sebelum penggunaan produksi, backend M2 perlu menerapkan pembatasan percobaan, pemantauan, dan penyimpanan aman.
3. **Demo lokal satu perangkat:** `localStorage` pengunjung dan admin tidak sama di perangkat berbeda. Versi ini tidak menyediakan sinkronisasi lintas perangkat; backend adalah pekerjaan lanjutan M2.
4. **Keamanan admin prototipe:** login dan pemeriksaan sesi pada JavaScript browser dapat dibaca atau dilewati. Login browser bukan keamanan produksi; autentikasi server direncanakan pada M2.
5. **Data pribadi:** laporan memuat NIM dan nomor WhatsApp. Batasi keduanya ke admin, hindari daftar publik yang memuat PII, dan tentukan retensi bersama pihak kampus.
6. **Kehilangan data:** pengguna dapat menghapus data browser; `localStorage` memiliki batas kapasitas dan tidak memiliki backup terpusat.
7. **Foto:** prototipe hanya menyimpan nama file, bukan isi foto. Penyimpanan file permanen tidak termasuk versi ini.
8. **Rute deployment:** pemetaan document root harus dipastikan agar `/admin` menyajikan `admin/index.html` dan aset dapat dimuat pada domain yang digunakan.

## 12. Roadmap/Milestone

| Milestone | Hasil | Kriteria kelulusan |
|---|---|---|
| M0 - Validasi kebutuhan | Konfirmasi format token, informasi yang boleh ditampilkan, hak akses, dan batas demo satu perangkat | Keputusan tercatat dan disetujui pemilik produk/kampus |
| M1 - Demo lokal | Token, layar konfirmasi, salin token, pencarian, tiga status, dan penyimpanan lokal | Acceptance criteria alur dasar lulus pada satu browser/perangkat |
| M2 - Backend dan keamanan produksi | API/database bersama, autentikasi admin server, pembatasan percobaan token, dan sinkronisasi lintas perangkat | Pengunjung dan admin pada perangkat berbeda melihat data konsisten dengan akses terotorisasi |
| M3 - Privasi dan pengujian | Uji responsif, browser, validasi, XSS, privasi, dan kegagalan penyimpanan/jaringan | Tidak ada kebocoran PII; hasil uji dan kebijakan disetujui |
| M4 - Deployment kampus | Konfigurasi Portal Control Panel, document root, HTTPS, dan rute `/admin` | Rute utama dan admin dapat diakses; aset serta alur token terverifikasi |

---

Dokumen ini adalah spesifikasi produk. Token dan alur baru di atas belum dianggap tersedia hanya karena tercantum di PRD; implementasi dan validasi dilakukan terpisah.

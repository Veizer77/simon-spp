# Rekomendasi Keputusan Awal: Aplikasi Monitoring Berkas SPP

Dokumen persiapan PRD · 16 November 2026 · Sumber data: Opname\_Berkas\_SP\_2026\_-\_OPNAME.csv

## Latar belakang

Aplikasi web ini dibuat agar tiga peran, yaitu **Loket**, **SPP** (Survei, Pengukuran dan Pemetaan) dan **PHP** (Penetapan Hak dan Pendaftaran), dapat memantau dan melacak berkas dari sheet rekap SPP. SPP meng-upload sheet (CSV, XLSX atau XLS), lalu semua peran melihatnya dalam antarmuka yang mudah dibaca dan bersifat baca saja.

Dokumen ini memuat rekomendasi untuk pertanyaan-pertanyaan terbuka sebelum PRD ditulis. Rekomendasi disusun dari kondisi data aktual: sekitar 2.462 berkas valid (hampir semuanya tahun 2026), 38 nilai Posisi yang berbeda, 15 berkas yang muncul ganda, serta penulisan kecamatan dan nama petugas yang tidak seragam.

## Data dan import

### 1. Berkas duplikat

Tampilkan satu berkas dengan status dari **TANGGAL POSISI terbaru**. Kalau tanggalnya sama, pakai baris yang paling bawah. Baris duplikat dicantumkan di laporan import supaya SPP bisa memeriksanya. Sheet ini ditulis tangan, jadi sebagian duplikat kemungkinan memang kesalahan input.

### 2. Nilai kolom Posisi

Simpan nilai aslinya, lalu petakan ke status standar lewat tabel yang bisa diubah tanpa mengubah kode:

- `SELESAI` → Selesai
- `LOKET` → Di Loket
- `DITUTUP` → Ditutup
- `DISURATI` → Disurati
- `ERROR` → Bermasalah
- Nama orang (`P HARI`, `SULIKAH`, dan sebagainya) → Diproses SPP, dengan keterangan “dipegang oleh X”
- `SP BA`, `307`, `ALIHMEDIA BT` → Lainnya, sampai artinya dikonfirmasi

Pemetaan ini hanya tebakan dari nama nilainya, jadi arti kedelapan nilai tersebut perlu dikonfirmasi ke orang SPP.

### 3. Isi setiap upload

Anggap tiap upload adalah **rekap penuh**. Data aktif diganti dengan isi upload terbaru. Berkas yang tidak ada lagi **tidak dihapus**, tetapi ditandai “tidak ada di upload terakhir”. Setiap upload disimpan sebagai snapshot (waktu, nama file, pengunggah), sehingga bisa dikembalikan ke versi sebelumnya kalau SPP salah upload.

### 4. Baris bermasalah

Sistem menampilkan **pratinjau dan laporan** sebelum import dikonfirmasi:

- Baris kosong atau `#VALUE!` dilewati otomatis.
- Tahun atau tanggal janggal (misalnya tahun `206` atau `2027`) tetap diimpor tetapi diberi tanda.
- File hanya ditolak kalau kolom wajib tidak ada.

### 5. Normalisasi data

Otomatis untuk hal sederhana: hapus spasi di kecamatan (`D I W E K` menjadi `DIWEK`), huruf kapital, dan trim. Untuk nama petugas dipakai **tabel alias** yang dikelola SPP (misalnya `SOEKARNO` = `SUKARNO`). Nama baru yang belum dikenal muncul di laporan import.

### 6. Kolom yang dipakai

Kolom `302`, `305` dan `BERKAS` diabaikan, dan nomor berkas dibentuk dari NO BERKAS/TAHUN. Kolom dicocokkan **berdasarkan nama header**, bukan urutan, supaya perubahan kecil di sheet tidak merusak import.

Kolom wajib: NO BERKAS, TAHUN, NAMA, PERMOHONAN, Posisi, TANGGAL POSISI.

## Pengguna dan fitur

### 7. Akses

Pakai **login sederhana dengan 3 peran** (Loket, SPP, PHP). Data berisi nama pemohon, jadi sebaiknya tidak terbuka bebas walaupun di jaringan kantor. Kolom Keterangan dibuat **bisa diatur tampil atau tidaknya per peran**. Defaultnya tampil untuk semua, karena Loket butuh informasi itu untuk menjawab pemohon. Hal ini perlu dikonfirmasi ke pimpinan karena isinya ada catatan internal.

### 8. Hak ubah data

Hanya SPP yang mengubah data, **lewat upload**. Peran lain murni baca, tanpa edit dan tanpa komentar di versi pertama. Dengan begitu sheet tetap menjadi satu-satunya sumber data yang benar.

### 9. Fitur versi pertama

- Pencarian (nomor berkas, nama)
- Filter (status, kecamatan, jenis permohonan, petugas)
- Halaman detail berkas dengan timeline tahapan dari kolom tanggal
- Dashboard ringkas jumlah per status
- Indikator lama di satu posisi (hari sejak TANGGAL POSISI)
- Export hasil filter
- Riwayat upload

Ditunda ke tahap berikutnya: notifikasi, aturan batas waktu (SLA) per jenis permohonan, dan riwayat perpindahan per berkas.

### 10. Riwayat per berkas

Snapshot dari poin 3 sudah menyimpan bahan untuk riwayat. Tampilannya bisa dibuat di tahap kedua. Riwayat hanya ada sejak upload pertama di sistem baru dan tidak mundur ke masa lalu.

### 11. Platform

Aplikasi **web yang responsif**, bisa dibuka dari HP dan komputer, tanpa aplikasi terpisah. Pilihan teknologi dan server tidak dikunci di PRD. Satu hal yang perlu ditanyakan ke IT kantor: apakah data harus disimpan di server sendiri.

## Yang perlu ditanyakan ke pihak lain

Hanya tiga hal ini yang tidak bisa diputuskan dari data:

- **SPP:** arti nilai Posisi `LOKET`, `SELESAI`, `DISURATI`, `SP BA`, `307` dan `ALIHMEDIA BT`.
- **Pimpinan:** boleh tidaknya kolom Keterangan dilihat Loket dan PHP.
- **IT:** apakah data wajib disimpan di server sendiri.

Di PRD ketiganya dicatat sebagai *open questions* dengan asumsi sementara, sehingga penulisan PRD tetap bisa berjalan.

## Langkah berikutnya

1. Konfirmasi atau ubah rekomendasi di atas.
2. Tanyakan tiga hal terbuka ke SPP, pimpinan dan IT.
3. Susun PRD lengkap: persona, user story per peran, requirement fungsional, aturan import, dan rencana tahapan rilis.

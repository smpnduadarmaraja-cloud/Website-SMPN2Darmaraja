# Website Resmi SMP Negeri 2 Darmaraja

**Alamat:** Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Provinsi Jawa Barat  
**Email Administrator Awal (Super Admin):** `smpnduadarmaraja@gmail.com`

Website resmi dan sistem manajemen konten (CMS) **SMP Negeri 2 Darmaraja** yang dibangun menggunakan React, TypeScript, Tailwind CSS, Express.js, Drizzle ORM, PostgreSQL (Cloud SQL), Firebase Authentication, dan Google Maps Platform.

> **Prinsip Keaslian Data:** Seluruh data sekolah yang belum dikonfirmasi (NPSN, akreditasi, nama kepala sekolah, data guru, jumlah peserta didik, prestasi, berita, dan foto kegiatan) **tidak dikarang**. Pengelola dapat mengisi dan memperbarui seluruh informasi secara resmi melalui halaman Administrator (`/admin`).

---

## 1. Fitur Utama

### Halaman Publik
- **Beranda (`/`):** Banner pengumuman mendesak, hero slideshow/carousel, sambutan kepala sekolah, profil singkat, berita & pengumuman dengan filter kategori, ringkasan pusat sumber belajar digital, ekstrakurikuler, galeri foto/video (lightbox), prestasi terverifikasi, tautan resmi pendidikan, dan statistik pengunjung riil.
- **Profil Sekolah (`/profil`):** Identitas sekolah, sejarah, visi & misi, tujuan, struktur pimpinan, sarana prasarana, program unggulan, dan kontak resmi.
- **Program Kerja (`/program-kerja/:bidang`):** Kurikulum, Kesiswaan, Sarana & Prasarana, serta Hubungan Masyarakat (Humas) — lengkap dengan gambaran umum, tujuan, rencana kegiatan, dokumentasi, laporan, dan file unduhan.
- **Dapodik (`/dapodik/*`):**
  - **Pendidik:** Profil guru (NIP hanya tampil jika administrator mengaktifkan izin publikasi `show_nip`).
  - **Tenaga Kependidikan:** Profil dan uraian tugas tenaga kependidikan.
  - **Peserta Didik:** Rekapitulasi jumlah siswa per tingkat dan rombongan belajar beserta grafik. **Data pribadi sensitif (NIK, NISN, alamat rumah, telepon, data keluarga) tidak pernah dipublikasikan.**
- **Asesmen (`/asesmen`):** Informasi pelaksanaan, jadwal, pengumuman, tata tertib, informasi ruang, unduhan dokumen, arsip kategori yang dapat diubah administrator, dan galeri dokumentasi.
- **Pusat Sumber Belajar Digital (`/sumber-belajar`):** Perangkat Ajar, Bahan Ajar, dan Media Pembelajaran dengan pencarian, filter, dan pelacakan jumlah unduhan.
- **Publikasi & Komunitas:** Berita (`/berita`), Pengumuman (`/pengumuman`), Ekstrakurikuler (`/ekstrakurikuler`), Galeri (`/galeri`), Prestasi Terverifikasi (`/prestasi`), Pusat Unduhan (`/unduhan`), dan Pencarian Global (`/cari`).
- **Lokasi (`/lokasi`):** Peta interaktif Google Maps Platform, pencarian lokasi otomatis (Places API New) atau koordinat khusus yang diatur admin, petunjuk arah menuju sekolah, dan kontak resmi.

### Halaman Administrator (`/admin`)
- Terpisah dari tampilan publik dan dilindungi autentikasi Google (Firebase Auth) serta dukungan akun operator lokal opsional.
- **Kontrol Akses Berbasis Peran (RBAC):**
  1. `super_admin` — Akses penuh seluruh modul, manajemen akun/peran pengguna, pengaturan sistem, dan ekspor cadangan (backup) database JSON.
  2. `admin_website` — Mengelola profil sekolah, tampilan, seluruh modul konten, publikasi, dan pustaka media.
  3. `editor_konten` — Membuat, menyunting, dan memublikasikan konten berita, pengumuman, program kerja, asesmen, galeri, serta sumber belajar.
  4. `kontributor` — Menulis draf konten dan mengunggah berkas untuk ditinjau editor/admin.
- **Manajemen 21+ Modul:** Ringkasan & grafik pengunjung 14 hari, identitas & hero, profil lengkap, pimpinan sekolah, program kerja & dokumen bidang, pendidik, tenaga kependidikan, rekap rombel/siswa, kategori & data asesmen, berita, pengumuman, sumber belajar digital, ekstrakurikuler (+ galeri per ekskul), galeri umum, prestasi (dengan status verifikasi), fasilitas, dokumen unduhan, tautan pendidikan, pustaka media, kontak & konfigurasi Google Maps, pengaturan tampilan, manajemen pengguna, dan cadangan database JSON.

---

## 2. Struktur Folder & Database

```text
├── public/
│   ├── assets/aistudio/      # Logo resmi sekolah
│   └── uploads/              # Berkas hasil unggahan administrator
├── src/
│   ├── components/           # Layout, navbar dropdown, footer, lightbox, komponen UI
│   ├── context/              # AuthContext (token di memori) & SiteContext
│   ├── db/
│   │   ├── schema.ts         # Definisi 24 tabel PostgreSQL (Drizzle ORM)
│   │   ├── index.ts          # Koneksi pg.Pool (metode objek)
│   │   ├── repository.ts     # Query terstruktur & penanganan galat
│   │   └── drizzle.config.ts # Konfigurasi migrasi Drizzle Kit
│   ├── lib/                  # Firebase client/admin, helper API, format, keamanan
│   ├── middleware/           # Verifikasi token & otorisasi peran (RBAC)
│   └── pages/
│       ├── admin/            # Dashboard administrator & pengelola CRUD
│       └── *.tsx             # Halaman-halaman publik
├── server.ts                 # Server Express + API REST + Vite middleware / static prod
├── index.html                # Meta SEO, OpenGraph, Schema.org School JSON-LD
├── metadata.json             # Identitas aplikasi
└── .env.example              # Daftar variabel lingkungan (tanpa rahasia)
```

### Daftar 24 Tabel PostgreSQL (`src/db/schema.ts`)
1. `roles` — Definisi 4 peran RBAC (`super_admin`, `admin_website`, `editor_konten`, `kontributor`)
2. `users` — Akun administrator dan operator sekolah
3. `school_profile` — Identitas, alamat, logo, hero, visi/misi, sejarah, fasilitas/program, kontak, dan koordinat Maps
4. `school_leadership` — Kepala sekolah & jajaran wakil/pimpinan (opsi tampil NIP)
5. `teachers` — Data pendidik / guru (opsi tampil NIP)
6. `education_staff` — Data tenaga kependidikan dan uraian tugas
7. `students_summary` — Rekapitulasi agregat jumlah peserta didik per tingkat kelas (tanpa PII)
8. `class_groups` — Data rombongan belajar per tingkat (tanpa PII)
9. `work_programs` — Program kerja 4 bidang (Kurikulum, Kesiswaan, Sarpras, Humas), kegiatan, dokumentasi, laporan, dan dokumen
10. `news` — Berita sekolah dan publikasi artikel
11. `announcements` — Pengumuman resmi & prioritas banner mendesak
12. `assessments` — Informasi, jadwal, tata tertib, ruang, dokumen, dokumentasi, dan arsip asesmen
13. `learning_documents` — Perangkat ajar digital (ATP, Modul Ajar, Prota, Promes, dll.)
14. `teaching_materials` — Bahan ajar digital
15. `learning_media` — Media pembelajaran (video, presentasi, interaktif, dll.)
16. `extracurriculars` — Daftar kegiatan ekstrakurikuler
17. `extracurricular_gallery` — Dokumentasi foto/video per ekstrakurikuler
18. `school_gallery` — Galeri foto dan video sekolah (termasuk penanda slide hero)
19. `achievements` — Prestasi sekolah/siswa (tampil publik hanya jika terverifikasi & terbit)
20. `education_links` — Tautan resmi portal pendidikan pemerintah
21. `downloads` — Pusat unduhan dokumen publik
22. `media_files` — Pustaka berkas hasil unggahan administrator
23. `website_settings` — Pengaturan tampilan dan perilaku website
24. `visitor_statistics` — Statistik kunjungan anonim harian (page views & pengunjung unik)

---

## 3. Panduan Instalasi & Pengaturan Lokal

### Prasyarat
- Node.js versi 20 atau lebih baru (disarankan Node.js 22 LTS)
- Database PostgreSQL 15+ (lokal, Cloud SQL, Supabase, atau Neon)
- Proyek Firebase (Google Sign-In aktif) & API Key Google Maps Platform (Maps JavaScript API + Places API New)

### Langkah Instalasi
1. Salin berkas contoh variabel lingkungan:
   ```bash
   cp .env.example .env
   ```
2. Isi nilai variabel di `.env`:
   - `APP_URL` — URL publik website (contoh: `http://localhost:3000`)
   - `VITE_GOOGLE_MAPS_API_KEY` — Kunci API Google Maps Platform
   - `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD` — Kredensial runtime PostgreSQL
   - `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Kredensial admin untuk sinkronisasi skema
   - `ADMIN_OWNER_EMAIL` — Email Super Admin awal (`smpnduadarmaraja@gmail.com`)
   - `SESSION_SECRET` — String acak panjang (minimal 32 karakter) untuk penandatanganan token operator lokal
3. Pasang dependensi:
   ```bash
   npm install
   ```
4. Dorong skema database ke PostgreSQL:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
5. Jalankan mode pengembangan (port `3000`):
   ```bash
   npm run dev
   ```
6. Untuk mode produksi:
   ```bash
   npm run build
   npm start
   ```

---

## 4. Panduan Login Administrator & Pengelolaan Konten

1. Buka alamat `/admin` pada browser.
2. Klik **Masuk dengan Google** menggunakan akun `smpnduadarmaraja@gmail.com` (otomatis dikenali sebagai `Super Admin`).
3. Untuk menambahkan admin/editor/kontributor baru, buka menu **Manajemen Pengguna** di sidebar kiri lalu daftarkan email Google atau akun operator lokal sesuai perannya. Akun Google yang belum didaftarkan tidak dapat masuk ke dashboard.
4. **Checklist Pengisian Awal:**
   - **Identitas & Hero:** Verifikasi/ubah slogan hero, lengkapi NPSN, status akreditasi, tahun berdiri, dan unggah foto gedung/kegiatan sebagai slide hero (`Galeri` → centang *Tampilkan di Hero*).
   - **Profil Lengkap:** Isi sambutan kepala sekolah, sejarah, visi, misi, dan tujuan sekolah.
   - **Kontak & Lokasi:** Lengkapi nomor telepon/email resmi, jam layanan, tautan media sosial, serta koordinat Google Maps sekolah bila ingin mengunci titik lokasi secara manual.
   - **Tautan Pendidikan:** Periksa tautan resmi; lengkapi tautan SPMB/PPDB Kabupaten Sumedang saat sudah tersedia dan aktifkan status terverifikasi.
   - **Cadangan Data:** Lakukan ekspor JSON secara berkala melalui menu **Cadangan Database**.

---

## 5. Panduan Deployment

Aplikasi ini adalah **aplikasi full-stack** (frontend React/Vite + backend Express.js + database PostgreSQL + penyimpanan file `public/uploads/`).

### A. Hostinger (Node.js Web App / VPS)
- **Cloud / VPS (Disarankan):**
  1. Pasang Node.js 22, Nginx (reverse proxy + SSL), PM2, dan PostgreSQL (atau hubungkan ke database terkelola).
  2. Unggah/clone repositori ke server, isi `.env`, lalu jalankan:
     ```bash
     npm ci
     npm run build
     pm2 start "npm start" --name smpn2darmaraja
     pm2 save
     ```
  3. Arahkan Nginx `proxy_pass http://127.0.0.1:3000;` dan aktifkan HTTPS dengan Certbot (Let's Encrypt).
  4. Pastikan folder `public/uploads/` dicadangkan secara berkala.

### B. cPanel (Hosting Node.js)
1. Buka **Setup Node.js App** di cPanel, pilih Node.js 20/22.
2. Atur **Application root** ke folder proyek, **Application startup file** ke `server.ts` (atau jalankan lewat skrip `npm start` dengan `tsx`).
3. Masukkan seluruh variabel `.env` pada menu **Environment variables**.
4. Jalankan **Run NPM Install** dan **Run JS script → `build`**, lalu **Restart** aplikasi.
5. Buat database PostgreSQL melalui menu **PostgreSQL Databases** di cPanel (atau gunakan PostgreSQL cloud eksternal).

### C. Vercel
- Vercel cocok untuk frontend dan serverless functions; karena server ini menggunakan Express stateful + upload file lokal (`public/uploads/`):
  1. Deploy frontend (`dist/`) atau bungkus Express di layanan server Node.js persisten (seperti Google Cloud Run, Railway, atau Render) bersama PostgreSQL terkelola.
  2. Untuk penyimpanan gambar/dokumen di platform serverless, pindahkan unggahan dari disk lokal ke object storage (misalnya Cloud Storage / S3 / Cloudflare R2).

### D. Netlify & GitHub Pages (Hosting Statis)
- **Catatan Penting:** Netlify (paket statis) dan GitHub Pages **tidak menjalankan server Node.js, tidak memiliki PostgreSQL bawaan, dan tidak menyimpan file upload lokal**.
- Jika tetap ingin menayangkan frontend di Netlify/GitHub Pages:
  1. Deploy backend `server.ts` dan database PostgreSQL di layanan Node.js (mis. Google Cloud Run / VPS Hostinger / Railway).
  2. Arahkan permintaan `/api/*` dan `/uploads/*` ke domain backend tersebut (di Netlify gunakan aturan redirect `_redirects` / `netlify.toml` untuk SPA fallback `/* /index.html 200`).

### E. Menggunakan Domain Sendiri (`.sch.id`)
1. Daftarkan domain resmi sekolah (`.sch.id`) melalui PANDI / registrar resmi dengan dokumen surat keputusan sekolah.
2. Arahkan **A Record** ke alamat IP server (atau **CNAME** sesuai instruksi penyedia hosting).
3. Aktifkan sertifikat **SSL/HTTPS**.
4. Perbarui variabel `APP_URL`, daftar **Authorized Domains** di Firebase Authentication, serta batasan **HTTP Referrer** pada API Key Google Maps Platform agar mencakup domain baru Anda.

---

## 6. Pemeliharaan & Tahun Pelajaran Baru

- **Pergantian Tahun Pelajaran:** Perbarui data rombongan belajar (`Peserta Didik`), jadwal asesmen, arsip kategori asesmen, dan program kerja 4 bidang melalui `/admin`. Data tahun sebelumnya dapat disimpan sebagai arsip tanpa perlu dihapus.
- **Backup Berkala:** Unduh file JSON melalui **Admin → Cadangan Database** minimal sebulan sekali dan cadangkan folder `public/uploads/`.
- **Keamanan:**
  - Jangan pernah membagikan isi berkas `.env` atau mengunggahnya ke repositori publik.
  - Batasi API Key Google Maps Platform berdasarkan domain website (HTTP referrer) dan aktifkan hanya API yang digunakan (*Maps JavaScript API* dan *Places API New*).
  - Cabut/nonaktifkan akun operator yang sudah tidak bertugas melalui menu **Manajemen Pengguna**.

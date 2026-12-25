# Product Requirements Document (PRD): BersihGuard

> Dokumen ini disusun sesuai standar **ZettBOT v4.1 (Zettbos)** dan **Playbook Next.js + Neon Full-Stack**.
> **Status:** Menunggu Persetujuan Pengguna (`OKE TERAPKAN`)

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)

### 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** **BersihGuard**
- **Masalah yang Diselesaikan:**
  Pengguna HP Android umum sering terganggu oleh iklan pop-up, iklan banner di browser, dan iklan di dalam aplikasi/game ringan, namun merasa kesulitan dengan istilah teknis jaringan atau takut melakukan *root* pada HP mereka.
- **Solusi Nyata (Technical Reality):**
  BersihGuard hadir sebagai **Aplikasi Web / PWA (Progressive Web App)** yang dapat langsung di-install ke layar utama HP Android tanpa perlu unduh dari Play Store. Aplikasi ini memandu pengguna umum mengaktifkan **Private DNS Android (tanpa root)** dalam 3 langkah mudah, menyediakan **Tes Cek Status Proteksi** untuk memastikan iklan benar-benar terblokir, serta menyediakan **Kamus & Filter Domain Iklan** yang terhubung langsung ke database PostgreSQL Neon (region Singapore) dan dapat diekspor ke format AdGuard/Hosts.
  *(Catatan Jujur: Pemblokiran berbasis Private DNS efektif memblokir iklan di browser, pop-up, tracker, dan banyak game/aplikasi pihak ketiga, namun tidak dapat memblokir iklan yang menyatu satu server dengan konten utama seperti iklan di dalam aplikasi YouTube resmi).*

### 2. Peran Pengguna (User Roles)
1. **Pengguna Umum (Tanpa Login):**
   - Langsung membuka aplikasi tanpa registrasi/login yang merepotkan.
   - Menginstall BersihGuard sebagai aplikasi di HP Android (PWA).
   - Mengikuti panduan 3 langkah & menyalin alamat Private DNS dengan 1 sentuhan jari.
   - Menjalankan **Tes Cek Status Proteksi** untuk mengecek apakah HP sudah terlindungi.
   - Melihat, mencari, dan mengekspor **Kamus & Filter Domain Iklan** (`.txt` format AdGuard / Hosts).
2. **Admin (Dilindungi PIN Khusus via `ADMIN_PIN`):**
   - Masuk melalui halaman `/admin` menggunakan PIN rahasia (disimpan di Environment Variable, bukan di kode).
   - Menambah, mengubah status, atau menghapus daftar server Private DNS rekomendasi.
   - Menambah, mengedit, atau menghapus daftar domain di Kamus Filter (Blocklist / Whitelist).
   - Melihat ringkasan statistik tes proteksi dari pengguna.

### 3. Arsitektur & Lingkungan Kerja
- **Mode Eksekusi:** Mode A — Full Otomatis oleh Antigravity.
- **Frontend & Backend:** Next.js (App Router, TypeScript, Tailwind CSS) — arsitektur **Modular** (`src/app`, `src/db`, `src/components`, `src/lib`).
- **PWA Support:** `manifest.json` + ikon vektor SVG/PNG agar muncul tombol **"Install Aplikasi"** di Chrome Android.
- **Database:** Neon PostgreSQL Serverless (**Region Singapore: `aws-ap-southeast-1`**, akun Google `petroprabubangkit@gmail.com`, nama project DB: `bersihguard-db`).
- **ORM:** Drizzle ORM (`drizzle-orm` + `@neondatabase/serverless` + `drizzle-kit`).
- **Repository & Hosting:** GitHub (`Public`) + Vercel (`*.vercel.app` — nama repo & domain akan dicek ketersediaannya bersama pengguna sebelum deploy).

### 4. Alur Kerja Aplikasi (User Flow)
1. **Buka Aplikasi (Beranda / Proteksi):**
   - Pengguna melihat kartu status ringkas (Grid 2 kolom: jumlah domain terblokir di database & status panduan siap pakai), tombol besar **"Aktifkan Proteksi Sekarang"** (panduan 3 langkah Private DNS + tombol **Salin Alamat DNS** 1-klik), serta tombol **"Install ke Layar HP"** jika dibuka dari browser.
2. **Cek Proteksi (Tab Tes):**
   - Pengguna menekan tombol **"Mulai Tes Blokir Iklan"**.
   - Sistem menguji keterjangkauan beberapa domain tracker/iklan uji coba dari perangkat pengguna secara aman, menampilkan skor proteksi (Terlindungi Penuh / Sebagian / Belum Aktif), lalu mencatat hasil tes anonim ke database Neon.
3. **Kamus & Filter Domain (Tab Filter):**
   - Pengguna dapat mencari domain iklan/tracker, memfilter berdasarkan kategori (`Iklan`, `Pelacak`, `Malware`, `Whitelist`), dan berpindah halaman (*pagination* & *search* murni di backend).
   - Tersedia tombol **"Unduh Daftar Filter (.txt)"** dalam format Hosts atau AdGuard.
4. **Panel Admin (Tab Admin / `/admin`):**
   - Meminta input PIN Admin (`ADMIN_PIN`). Jika valid (disimpan via cookie `HttpOnly` bertanda tangan / session token sederhana), Admin dapat mengelola DNS Server dan Daftar Domain dengan penomoran kode otomatis (`DOM-YYYYMM-XXX`).

### 5. Desain Basis Data (Neon PostgreSQL - Drizzle Schema)
Semua tabel menggunakan nama jamak/jelas tanpa singkatan membingungkan:

1. **Tabel `dnsServers` (`dns_servers`)** — Daftar penyedia Private DNS rekomendasi:
   - `id`: `serial` (Primary Key)
   - `code`: `text` (Unique, contoh: `DNS-202612-001`)
   - `name`: `text` (Contoh: `AdGuard DNS Default`, `Mullvad AdBlock`)
   - `hostname`: `text` (Contoh: `dns.adguard-dns.com`)
   - `description`: `text` (Penjelasan singkat ramah pemula)
   - `isRecommended`: `boolean` (Default `false`)
   - `isActive`: `boolean` (Default `true`)
   - `createdAt`: `timestamp` (Default `now()`)

2. **Tabel `filterDomains` (`filter_domains`)** — Kamus domain iklan & whitelist:
   - `id`: `serial` (Primary Key)
   - `code`: `text` (Unique, contoh: `DOM-202612-001`)
   - `domain`: `text` (Unique, contoh: `doubleclick.net`)
   - `category`: `text` (`ads` | `tracker` | `malware` | `whitelist`)
   - `ruleType`: `text` (`block` | `allow`)
   - `notes`: `text` (Keterangan fungsi domain)
   - `createdAt`: `timestamp` (Default `now()`)

3. **Tabel `protectionChecks` (`protection_checks`)** — Log hasil tes proteksi pengguna:
   - `id`: `serial` (Primary Key)
   - `checkCode`: `text` (Unique, contoh: `CHK-202612-001`)
   - `status`: `text` (`protected` | `partial` | `unprotected`)
   - `blockedCount`: `integer`
   - `totalTested`: `integer`
   - `deviceHint`: `text` (Contoh: `Android Mobile` / `Desktop`)
   - `createdAt`: `timestamp` (Default `now()`)

### 6. Aturan Validasi & Logika Khusus
- **Zero Dummy Hardcode di Frontend:** Seluruh daftar DNS, domain filter, dan metrik ringkasan diambil dari database Neon (`export const dynamic = "force-dynamic";` pada halaman/API dinamis).
- **Search, Filter & Pagination Murni di Backend:** Endpoint `/api/domains?q=...&category=...&page=1&limit=10` mengeksekusi query `ILIKE`, `eq`, `limit`, dan `offset` langsung di PostgreSQL Neon.
- **Client-Side In-Memory Caching:** Perpindahan antar tab menu di HP terasa instan (0 detik) dengan cache state di sisi klien, dan otomatis di-invalidate saat Admin melakukan mutasi data (tambah/ubah/hapus).
- **Penomoran Kode Unik Otomatis (`PREFIX-YYYYMM-XXX`):** Dihitung di backend menggunakan `MAX + 1` pada periode berjalan di dalam transaksi database agar anti-tabrakan.
- **Keamanan Kredensial:** `DATABASE_URL` dan `ADMIN_PIN` hanya disimpan di `.env.local` dan Environment Variables Vercel. Input pengguna divalidasi dan disanitasi (validasi format domain/hostname).
- **Anti-Button Deadlock & Modal/Toast Kustom:** Semua tombol aksi punya status loading dan penanganan error (`try/catch/finally`) agar tidak pernah macet, serta menggunakan toast/modal kustom (tanpa `alert()`/`confirm()` bawaan browser).

### 7. Rencana Antarmuka (Mobile-First, Desain Anti-AI: Clean & Modern)
- **Palet Warna:** Latar putih bersih (`#FFFFFF` / `#F8FAFC` Slate-50), teks Deep Navy/Slate (`#0F172A`), aksen Emerald aman (`#059669`) untuk status terlindungi, Amber (`#D97706`) untuk peringatan, tanpa gradasi neon murahan dan tanpa emoji berlebihan.
- **Ikonografi:** Ikon SVG vektor minimalis yang seragam di seluruh navigasi, kartu, dan tombol.
- **Navigasi Bawah (Fixed Bottom Navbar khusus Mobile):**
  1. **Beranda** (Status & Panduan 3 Langkah Private DNS)
  2. **Tes** (Cek Status Blokir Iklan di HP)
  3. **Filter** (Kamus Domain & Ekspor `.txt`)
  4. **Admin** (Kelola DNS & Domain dengan PIN)
- **Tata Letak Kartu:** Grid 2 kolom yang ringkas dan proporsional agar metrik utama langsung terlihat dalam satu layar HP tanpa scroll panjang.

### 8. Kriteria Pengujian
- [ ] Aplikasi dapat dibuka rapi di layar HP Android (tidak ada teks terpotong atau melebar keluar layar).
- [ ] Muncul opsi "Install Aplikasi" / "Tambahkan ke Layar Utama" (PWA valid).
- [ ] Tombol "Salin Alamat DNS" berhasil menyalin hostname Private DNS ke clipboard HP dan memunculkan toast konfirmasi.
- [ ] Halaman **Tes** dapat dijalankan dan menyimpan hasil tes ke Neon PostgreSQL (`protection_checks`).
- [ ] Halaman **Filter** menampilkan daftar domain dari Neon, pencarian/filter kategori/pagination berjalan dari backend, dan tombol Ekspor `.txt` mengunduh file filter dengan benar.
- [ ] Halaman **Admin** menolak PIN salah, menerima `ADMIN_PIN` yang benar, dan berhasil menambah/menghapus domain & server DNS.
- [ ] `npm run build` sukses tanpa error TypeScript/ESLint.

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **Status Proyek:** Live di Production (`https://bersihguard.vercel.app`).
- **Arsitektur Aktif:** Next.js 16.5.3 (App Router, `cacheComponents: true`) + Tailwind CSS + Drizzle ORM + Neon PostgreSQL (`gentle-recipe-74374032`, region `aws-ap-southeast-1` Singapore, akun `petroprabubangkit@gmail.com`).
- **Repository & Hosting:** GitHub `https://github.com/mafdndapk-sys/bersihguard` (Public) & Vercel `https://bersihguard.vercel.app`.
- **Skema Database Terkini:** `dns_servers`, `filter_domains`, `protection_checks` (sudah di-push ke Neon Singapore).
- **Logika Bisnis Berlaku:**
  - Pengguna umum tidak perlu login; Admin menggunakan `ADMIN_PIN` (cookie `HttpOnly` bertanda tangan HMAC-SHA256, default `123456` di `.env.local` & Vercel Env).
  - Penomoran otomatis `DNS-YYYYMM-XXX`, `DOM-YYYYMM-XXX`, `CHK-YYYYMM-XXX` menggunakan `MAX + 1` per periode `YYYYMM`.
  - Search, filter kategori, dan pagination `/api/domains` dieksekusi murni di backend PostgreSQL, dipadukan dengan client-side in-memory cache dan invalidasi otomatis saat mutasi Admin.
  - **Preferensi Alur Revisi Pengguna:** Untuk revisi selanjutnya, langsung terapkan tanpa meminta konfirmasi `OKE TERAPKAN` terlebih dahulu.
- **Log Pembaruan Resmi:**
  - **2026-12-25 (Revisi Dark Security UI, Ikon Berwarna & Info Pengembang Paul D&D):**
    - Perubahan tampilan penuh ke **Dark Security Mode** (`#090E17` / `#111827` / `#0B1120`) yang nyaman di mata dengan aksen keamanan Emerald, Sky, Amber, dan Violet.
    - Pembaruan ikon navigasi bawah dengan warna hidup berbeda per tab (Beranda Emerald, Tes Sky, Filter Amber, Admin Violet) + efek glow lembut saat aktif.
    - Pembaruan nama pengembang di footer menjadi **Paul D&D**.
  - **2026-12-25 (Revisi Keamanan, Kecepatan HP, Cache & Info Pengembang):**
    - Penambahan HTTP Security Headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, `Permissions-Policy`, `Referrer-Policy`) di `next.config.ts`.
    - Penambahan Rate Limiting & Brute-Force Lockout (`src/lib/rate-limit.ts`) di `POST /api/admin/session` (maks 5x percobaan/menit, blokir 5 menit) dan `POST /api/checks`, serta penghapusan fallback secret di `src/lib/admin-auth.ts`.
    - Penambahan fitur **Kecepatan & Cache HP** (`GET /api/ping` + `TestTab.tsx`) untuk ukur latensi jaringan HP, pembersih cache aplikasi BersihGuard, dan panduan hapus cache aplikasi Android.
    - Penambahan footer **Info Pengembang** di `BersihGuardApp.tsx`.
  - **2026-12-25 (Revisi Logo PWA):** Pembaruan logo keamanan (perisai + gembok Deep Navy & Emerald), penambahan ikon PNG `192x192`, `512x512`, `maskable 512x512`, `icon.png`, `apple-icon.png`, pembaruan `manifest.ts`, `layout.tsx`, dan header `BersihGuardApp.tsx` agar logo tampil di layar utama Android setelah di-install.
  - **2026-12-25:** Setup awal Next.js + Neon Singapore + Drizzle ORM, implementasi UI Mobile-First PWA (`Beranda`, `Tes`, `Filter`, `Admin`), push GitHub, dan deploy production ke `https://bersihguard.vercel.app`.

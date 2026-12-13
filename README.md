# Discord Quiz Feed Bot (SKDCORE)

Bot kuis latihan CPNS/SKD serverless untuk Discord yang berjalan di **Cloudflare Workers (TypeScript)**, **Cloudflare D1 (SQLite)**, dan frontend **React + Vite + Tailwind CSS v4** (disajikan lewat Cloudflare Static Assets). Admin dapat membuat soal satuan, mengimpor bank soal CSV/JSON, serta menjadwalkan penerbitan harian otomatis lewat panel web `/admin` atau CLI `scripts/upload.ts`, sementara peserta menjawab lewat tombol interaktif Discord dan langsung menerima pembahasan secara privat (Ephemeral Message).

## Fitur Utama

- **Channel Feed Interaktif**: Soal dikirim sebagai Discord Embed lengkap dengan tombol opsi (`A`–`D` atau opsional `E`), statistik langsung (`Benar % | Salah % | jumlah peserta`), serta gambar soal jika ada.
- **Warna Embed per Kategori**:
  - Biru (`#2563EB`): TIU, Deret Angka, Numerik, Aritmatika, Logika, Figural
  - Hijau (`#16A34A`): TWK, Pancasila, UUD, Sejarah, Kebangsaan
  - Kuning (`#EAB308`): TKP, Kepribadian, Pelayanan Publik, Jejaring, Profesionalisme
  - Teal (`#0891B2`): Umum / kategori lain
- **Anti Double-Vote**: Setiap peserta hanya bisa menjawab 1 kali per soal (`UNIQUE(question_id, user_id)`). Klik ulang akan membalas pengingat jawaban sebelumnya tanpa mengubah statistik.
- **Penilaian Standar & TKP Skala 1–5 (Auto-Swap)**:
  - Mendukung soal Standar TIU/TWK (`+5` jika benar, `0` jika salah) dan **TKP** dengan bobot `1–5` pada tiap opsi `A`–`E`.
  - Di panel admin, mengganti nilai poin salah satu opsi TKP otomatis menukar nilai dengan opsi sebelumnya (auto-swap) sehingga poin `1–5` selalu unik tanpa bentrok.
- **Editor Visual ala Word (`WordEditor`)**:
  - Menulis soal dan pembahasan secara WYSIWYG tanpa perlu menghafal sintaks rumus.
  - Toolbar visual untuk menyisipkan **Pecahan** (biasa & campuran), **Pangkat**, **Akar**, **Langkah Hitungan (`=`)** sejajar otomatis, **Tabel dengan header maupun tanpa header** (bisa toggle `Baris Header` dan tambah/hapus baris/kolom), blok kutipan/catatan, daftar bernomor/poin, format Tebal/Miring/Garis Bawah, dan sisip simbol cepat (`×`, `÷`, `±`, `≤`, `≥`, dll.).
  - Tetap kompatibel penuh dengan input teks/Markdown/KaTeX untuk kebutuhan import massal.
- **Gambar & Halaman Pembahasan (`/q/<slug>`)**:
  - Mendukung gambar pada soal maupun pembahasan (drag & drop / `Ctrl+V` screenshot, otomatis dikompres ke WebP di browser, disimpan di D1 `/media/:id`, maks. 750 KB, atau memakai URL eksternal).
  - Balasan privat di Discord menampilkan pembahasan ringkas (termasuk blok `[langkah]` sejajar dan tabel monospace) disertai tombol **Buka Pembahasan & Rumus** menuju `/q/<slug>` dengan render **KaTeX**, tabel HTML, dan mode terang/gelap.
  - Slug `/q/<slug>` dibuat acak (20 karakter hex) agar soal dan kunci jawaban tidak dapat ditebak berurutan.
- **Import CSV / JSON & Penjadwalan Feed Otomatis (WIB)**:
  - Tab **Import & Jadwal** mendukung unggah file `.csv` (dari Excel/Google Sheets, otomatis membaca pemisah `,` atau `;`) maupun JSON array, lengkap dengan tombol **Muat Contoh** dan **Unduh Template** (.csv/.json).
  - Soal tunggal maupun hasil import batch bisa diterbitkan langsung atau dimasukkan ke **Antrean Jadwal (WIB)** untuk terbit otomatis via Cloudflare Cron Trigger setiap 5 menit (`*/5 * * * *`).
  - Tersedia penjadwalan harian berjeda otomatis dengan 2 strategi: **Paket SKD (`TIU · TWK · TKP`)** (mengatur kuota masing-masing kategori per hari, otomatis mengisi acak dari sisa soal jika kuota kategori habis) atau **Custom Jumlah / Hari** dengan slot jam WIB berjeda (misal `07:00, 12:30, 19:00`) dan simulasi jadwal sebelum dikirim.
- **Tutup Otomatis & Rekap Terjadwal**:
  - Batas waktu menjawab fleksibel (`1–720` jam atau dikosongkan sebagai **Aktif Terus** untuk ditutup manual). Soal yang melewati tenggat akan ditutup otomatis oleh Cron Trigger dan langsung mengirim embed rekap ke channel.
- **Panel Admin (`/admin`)**:
  - **Buat Soal**: Form terpadu (kategori preset + sub-materi opsional, editor visual soal & pembahasan, opsi `A`–`E`, penjadwalan WIB, ping notifikasi `@everyone`/`@here`/Role, dan **Lihat Preview Discord** 3 mode: `Embed Discord`, `Balasan Discord`, `Halaman Web`).
  - **Import & Jadwal**: Import massal CSV/JSON dengan antrean harian WIB.
  - **Daftar Soal**: Pencarian teks/ID/slug, filter kategori & status (`Terjadwal`/`Terbuka`/`Ditutup`), pengurutan (`Terbaru`, `Kesalahan Tertinggi`, `Paling Ramai`, `Jadwal Terdekat`), tombol **Posting Sekarang** untuk antrean terjadwal, edit langsung sinkron ke Discord, lihat daftar peserta, tutup/buka kembali, serta hapus satuan atau reset seluruh data.
  - **Klasemen & Bot**: Leaderboard peserta (`Semua Waktu`, `30 Hari Terakhir`, `7 Hari Terakhir`) dan tombol 1-klik untuk mendaftarkan slash command `/leaderboard` & `/skor` ke Discord.

---

## Catatan Penggunaan (Self-Host vs Bot Publik)

Saat ini arsitektur bot dirancang untuk **1 instansi bot per server/channel (Self-Host)**:
- Setiap pengelola server dapat meng-clone/fork repository ini dan men-deploy ke akun **Cloudflare Workers + D1** masing-masing (berjalan nyaman di paket gratis Cloudflare).
- **Mengapa belum 1 bot publik multi-server?** Karena `DISCORD_CHANNEL_ID` dan `ADMIN_SECRET` saat ini berupa 1 secret global untuk satu target channel dan satu panel admin, serta belum memiliki isolasi pengaturan per `guild_id`.

---

## Panduan Setup & Deploy (Self-Host)

### Prasyarat
- Akun [Cloudflare](https://dash.cloudflare.com/) (Workers & D1)
- Akun [Discord Developer Portal](https://discord.com/developers/applications)
- Node.js v20+ dan npm

### 1. Buat Aplikasi & Bot di Discord
1. Buka **Discord Developer Portal** -> **New Application**.
2. Pada tab **General Information**, salin **Public Key** (`DISCORD_PUBLIC_KEY`).
3. Pada tab **Bot**:
   - Klik **Reset Token** dan salin token (`DISCORD_BOT_TOKEN`).
   - Invite bot ke server Discord Anda melalui **OAuth2 -> URL Generator** dengan scope `bot` dan `applications.commands`, serta permission: `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`, dan `Mention @everyone, @here, and All Roles` (jika memakai ping notifikasi).
4. Aktifkan Developer Mode di Discord (`User Settings -> Advanced -> Developer Mode`), klik kanan channel target feed soal, lalu pilih **Copy Channel ID** (`DISCORD_CHANNEL_ID`).

### 2. Install Dependencies & Buat Database D1
```bash
git clone <url-repo-ini>
cd bot-quiz
npm install
```

Login ke Cloudflare Wrangler dan buat database D1:
```bash
npx wrangler login
npx wrangler d1 create quiz-db
```

Salin `database_id` yang muncul ke dalam file `wrangler.toml`:
```toml
[[d1_databases]]
binding = "quiz_db"
database_name = "quiz-db"
database_id = "PASTE_DATABASE_ID_ANDA_DI_SINI"
```

Inisialisasi skema D1 untuk instalasi baru (lokal dan remote):
```bash
npm run db:init:local
npm run db:init:remote
```

*(Jika memperbarui database lama dari versi sebelumnya, jalankan file SQL di folder `migrations/` sesuai urutan, hingga `migrations/0005_v5_scheduled_feed.sql` via `npx wrangler d1 execute quiz-db --remote --file=./migrations/0005_v5_scheduled_feed.sql`.)*

### 3. Atur Secret & Deploy ke Cloudflare
Set secret produksi:
```bash
npx wrangler secret put DISCORD_PUBLIC_KEY
npx wrangler secret put DISCORD_BOT_TOKEN
npx wrangler secret put DISCORD_CHANNEL_ID
npx wrangler secret put ADMIN_SECRET
# Opsional:
# npx wrangler secret put DISCORD_PING_ROLE_ID
# npx wrangler secret put PUBLIC_URL
```

Build frontend dan deploy Worker:
```bash
npm run deploy
```

Setelah deploy selesai, Worker aktif di URL seperti `https://discord-quiz-bot.<subdomain>.workers.dev`.

### 4. Hubungkan Discord Interactions Endpoint & Daftarkan Slash Commands
1. Kembali ke **Discord Developer Portal** -> Aplikasi Anda -> **General Information**.
2. Isi **Interactions Endpoint URL** dengan:
   ```
   https://discord-quiz-bot.<subdomain>.workers.dev/interactions
   ```
3. Klik **Save Changes** (Discord memverifikasi signature Ed25519 melalui request `PING`).
4. Buka `/admin`, masukkan `ADMIN_SECRET`, lalu di tab **Klasemen & Bot** klik **Daftarkan Slash Commands ke Discord** agar `/leaderboard` dan `/skor` aktif di server.

---

## Cara Menggunakan

### Lewat Web Admin (`/admin`)
1. Buka `https://discord-quiz-bot.<subdomain>.workers.dev/admin`.
2. Masukkan `ADMIN_SECRET` di pojok kanan atas dan klik **Hubungkan**.
3. Di tab **Buat Soal**, pilih kategori + sub-materi opsional, tulis soal & pembahasan dengan editor visual (termasuk pecahan, pangkat, akar, langkah `=`, tabel dengan/tanpa header, serta gambar), atur opsi `A`–`E` & skor, atur batas waktu atau jadwal WIB, tinjau lewat **Lihat Preview Discord**, lalu klik **Kirim ke Discord** atau **Simpan Jadwal**.
4. Untuk input massal, buka tab **Import & Jadwal**, unduh/muat contoh template `.csv` atau `.json`, pilih mode **Posting Langsung** atau **Jadwal Harian (WIB)**, periksa simulasi antrean, lalu kirim.

### Lewat Script Batch CLI (`scripts/upload.ts`)
1. Siapkan daftar soal pada `questions.json`.
2. Jalankan dengan environment variable `WORKER_URL` dan `ADMIN_SECRET`:
   ```powershell
   $env:WORKER_URL="https://discord-quiz-bot.<subdomain>.workers.dev"
   $env:ADMIN_SECRET="secret_anda"
   npm run upload
   ```

### Pengembangan & Verifikasi Lokal
Salin `.dev.vars.example` menjadi `.dev.vars`, isi variabelnya, lalu jalankan:
```bash
npm run dev:web     # Frontend dev server (Vite)
npm run dev         # Cloudflare Worker + D1 lokal (Wrangler)
npm run typecheck   # Pengecekan TypeScript backend & frontend
npx tsx scripts/self-check.ts  # Uji assertion helper Discord
```

---

## Struktur Proyek

- `src/index.ts`: Router API Worker (`/api/*`, `/interactions`, `/media/*`), autentikasi admin, upload media D1, handler interaksi tombol/slash command, dan Cloudflare Cron (`scheduled`) untuk antrean feed & auto-close rekap
- `src/discord.ts`: Builder Embed Discord v10, warna kategori, formatter `[langkah]` & tabel monospace (dengan/tanpa header), serta balasan Ephemeral
- `src/types.ts`: Definisi tipe TypeScript untuk Worker, D1, dan payload Discord
- `web/src/pages/AdminPage.tsx`: Aplikasi panel admin `/admin` (tab Buat Soal, Import & Jadwal, Daftar Soal, Klasemen & Bot)
- `web/src/pages/ExplanationPage.tsx`: Halaman pembaca pembahasan publik `/q/<slug>`
- `web/src/components/WordEditor.tsx`: Editor WYSIWYG ala Word berbasis Tiptap + pembuat rumus & langkah visual + tabel fleksibel
- `web/src/components/RichMath.tsx`: Renderer HTML KaTeX, `[langkah]`, dan tabel (dengan/tanpa header) untuk web & preview
- `web/src/components/DiscordPreview.tsx`: Simulasi pratinjau langsung (`Embed Discord`, `Balasan Discord`, `Halaman Web`)
- `web/src/components/DropzoneField.tsx`: Uploader gambar drag-and-drop / paste clipboard dengan kompresi WebP
- `web/src/lib/editorCodec.ts`: Konverter dua arah antara Tiptap JSON/HTML dan format penyimpanan teks/Markdown
- `web/src/lib/utils.ts`: Parser CSV/JSON, penjadwalan batch harian WIB, kalkulator TKP, dan formatter teks Discord di browser
- `schema.sql`: Skema lengkap D1 untuk instalasi baru
- `migrations/`: Migrasi SQL bertahap (`0002_v2.sql` hingga `0005_v5_scheduled_feed.sql`)
- `scripts/upload.ts`: Script CLI upload batch dari `questions.json`
- `scripts/self-check.ts`: Script verifikasi unit/assertion helper Discord

# Discord Quiz Feed Bot

Bot kuis latihan serverless untuk Discord yang berjalan di **Cloudflare Workers (TypeScript)** dan **Cloudflare D1 (SQLite)**. Admin dapat mempublikasikan soal ke channel feed Discord lewat panel web `/admin` atau CLI batch `scripts/upload.ts`, sementara peserta menjawab lewat tombol interaktif dan langsung menerima pembahasan secara privat (Ephemeral Message).

## Fitur Utama

- **Channel Feed Interaktif**: Soal dikirim sebagai Discord Embed lengkap dengan tombol opsi (`A`–`D` atau opsional `E`) serta statistik live (`Benar % | Salah % | jumlah peserta`).
- **Warna Embed per Kategori**:
  - Biru (`#2563EB`): TIU, Deret Angka, Numerik, Logika
  - Hijau (`#16A34A`): TWK, Pancasila, UUD, Sejarah
  - Kuning (`#EAB308`): TKP, Kepribadian, Pelayanan
  - Teal (`#0891B2`): Umum / kategori lain
- **Anti Double-Vote**: Setiap peserta hanya bisa menjawab 1 kali per soal (`UNIQUE(question_id, user_id)`). Klik ulang akan membalas pengingat jawaban sebelumnya tanpa mengubah statistik.
- **Gambar & Pembahasan Lengkap (`/q/<slug>`)**:
  - Mendukung gambar pada soal maupun pembahasan (drag & drop / `Ctrl+V` screenshot, otomatis dikompres ke WebP di browser, disimpan di D1 `/media/:id`, maks. 750 KB, atau pakai URL eksternal).
  - Pembahasan di Discord menampilkan teks + blok `[langkah]` sejajar + tabel monospace, disertai tombol **Buka Pembahasan & Rumus** ke halaman web `/q/<slug>` dengan rendering **KaTeX** (pecahan, pangkat, akar), tabel HTML, dan mode terang/gelap.
  - Slug `/q/<slug>` dibuat acak (20 karakter hex) agar soal dan kunci jawaban tidak bisa ditebak secara berurutan.
- **Penilaian Standar & TKP Skala 1–5**: Mendukung soal TIU/TWK (`+5` jika benar, `0` jika salah) dan soal **TKP CPNS** dengan bobot poin `1–5` per opsi `A`–`E`.
- **Leaderboard & Statistik (`/leaderboard`, `/skor`)**: Slash command Discord untuk melihat klasemen poin SKD (semua waktu, 30 hari, 7 hari) dan rincian statistik pribadi per kategori secara ephemeral.
- **Tutup Otomatis & Rekap Terjadwal**: Pengaturan batas waktu soal (1–72 jam) yang otomatis ditutup oleh Cloudflare Cron Trigger setiap 5 menit dan langsung mengirim embed rekap hasil ke channel.
- **Panel Admin (`/admin`)**:
  - Editor soal dengan toolbar simbol matematika sticky, mode penilaian Standar/TKP, batas waktu otomatis, notifikasi channel (`@everyone`/`@here`/Role), dan pratinjau langsung 3 mode.
  - Tab **Daftar Soal & Peserta** untuk mengedit soal & pembahasan yang sudah terbit (langsung sinkron ke Discord), melihat daftar peserta, menutup/membuka kuis, dan menghapus soal.
  - Tab **Leaderboard & Bot** untuk melihat klasemen dan mendaftarkan slash command `/leaderboard` & `/skor` dengan 1 klik.

---

## Catatan Penggunaan untuk Orang Lain (Self-Host vs Bot Publik)

Saat ini arsitektur bot dirancang untuk **1 instansi bot per server/channel (Self-Host)**:
- Setiap orang yang ingin memakai bot ini di server Discord mereka masing-masing dapat **clone/fork repository ini** dan men-deploy-nya ke akun **Cloudflare Workers + D1** milik mereka sendiri (berjalan nyaman di paket gratis Cloudflare).
- **Mengapa belum 1 bot publik untuk banyak server sekaligus?** Karena `DISCORD_CHANNEL_ID` dan `ADMIN_SECRET` saat ini berupa 1 secret global untuk satu target channel dan satu admin panel, serta belum ada slash command per-server (`/setup`) atau isolasi admin per `guild_id`.

---

## Panduan Setup & Deploy (Self-Host)

### Prasyarat
- Akun [Cloudflare](https://dash.cloudflare.com/) (Workers & D1 gratis)
- Akun [Discord Developer Portal](https://discord.com/developers/applications)
- Node.js v20+ dan npm

### 1. Buat Aplikasi & Bot di Discord
1. Buka **Discord Developer Portal** -> **New Application**.
2. Pada tab **General Information**, salin **Public Key** (`DISCORD_PUBLIC_KEY`).
3. Pada tab **Bot**:
   - Klik **Reset Token** dan salin token (`DISCORD_BOT_TOKEN`).
   - Invite bot ke server Discord Anda melalui **OAuth2 -> URL Generator** dengan scope `bot` dan permission: `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`, dan `Mention @everyone, @here, and All Roles` (jika ingin memakai ping notifikasi).
4. Aktifkan Developer Mode di Discord (User Settings -> Advanced -> Developer Mode), klik kanan channel target feed soal, lalu pilih **Copy Channel ID** (`DISCORD_CHANNEL_ID`).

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

Inisialisasi tabel database D1 (lokal dan remote):
```bash
npm run db:init:local
npm run db:init:remote
```

### 3. Atur Secret & Deploy ke Cloudflare
Set keempat secret produksi:
```bash
npx wrangler secret put DISCORD_PUBLIC_KEY
npx wrangler secret put DISCORD_BOT_TOKEN
npx wrangler secret put DISCORD_CHANNEL_ID
npx wrangler secret put ADMIN_SECRET
# Opsional: jika ingin ping role khusus secara default
# npx wrangler secret put DISCORD_PING_ROLE_ID
```

Deploy Worker:
```bash
npm run deploy
```

Setelah deploy selesai, Anda akan mendapat URL seperti `https://discord-quiz-bot.<subdomain>.workers.dev`.

### 4. Hubungkan Discord Interactions Endpoint
1. Kembali ke **Discord Developer Portal** -> Aplikasi Anda -> **General Information**.
2. Isi **Interactions Endpoint URL** dengan:
   ```
   https://discord-quiz-bot.<subdomain>.workers.dev/interactions
   ```
3. Klik **Save Changes** (Discord akan mengirim request `PING` untuk memverifikasi signature Ed25519).

---

## Cara Menggunakan

### Lewat Web Admin (`/admin`)
1. Buka `https://discord-quiz-bot.<subdomain>.workers.dev/admin`.
2. Masukkan `ADMIN_SECRET` di pojok kanan atas.
3. Isi soal, pilih kategori, atur opsi `A`–`E` beserta kunci jawaban, tulis pembahasan (mendukung `$...$`, `$$...$$`, `[langkah]...[/langkah]`, tabel Markdown, dan gambar), lalu klik **Simpan & Kirim ke Discord**.

### Lewat Script Batch CLI (`scripts/upload.ts`)
1. Siapkan soal di `questions.json`.
2. Jalankan dengan environment variable `WORKER_URL` dan `ADMIN_SECRET`:
   ```powershell
   $env:WORKER_URL="https://discord-quiz-bot.<subdomain>.workers.dev"
   $env:ADMIN_SECRET="secret_anda"
   npm run upload
   ```

### Pengembangan Lokal
Salin `.dev.vars.example` menjadi `.dev.vars`, isi semua variabelnya, lalu jalankan:
```bash
npm run dev
```

---

## Struktur Proyek

- `src/index.ts`: Router Worker, validasi request, autentikasi admin, dan handler `/interactions`
- `src/discord.ts`: Builder Embed Discord v10, warna kategori, formatter `[langkah]` & tabel, serta balasan Ephemeral
- `src/types.ts`: Definisi tipe TypeScript untuk Worker, D1, dan payload Discord
- `src/templates/admin.ts`: Halaman web panel `/admin`
- `src/templates/explanation.ts`: Halaman pembaca pembahasan `/q/<slug>`
- `src/templates/shared.ts`: Token tema terang/gelap, renderer Markdown + `[langkah]` + Tabel + KaTeX
- `schema.sql`: Skema lengkap D1 untuk instalasi baru
- `migrations/`: Script migrasi SQL bertahap untuk database yang sudah berjalan
- `scripts/upload.ts`: Script CLI upload batch dari `questions.json`
- `scripts/self-check.ts`: Self-check assertion helper Discord

# Cersil Generator

Penempa novel **cerita silat Indonesia** bertenaga AI. Terinspirasi alur kerja [AI_NovelGenerator](https://github.com/YILING0013/AI_NovelGenerator) (ide → dunia → tokoh → kerangka → naskah), dibangun ulang untuk **Vercel + Neon Postgres**.

## Alur kerja

1. **Novel Baru** – tulis ide, AI menempa judul, premis, dunia persilatan, gaya, dan sinopsis. Tinjau, ubah, simpan.
2. **Tokoh & Perguruan** – AI merancang perguruan/golongan (aliran putih, hitam, netral) dan para pendekar lengkap dengan julukan, jurus, dan pusaka.
3. **Kerangka Bab** – AI menyusun rencana bab per kelompok (bawaan 10 bab sekali tempa), meneruskan dari bab terakhir.
4. **Naskah** – AI menulis bab mengikuti rencana, ringkasan bab sebelumnya, dan akhir bab sebelumnya. Bisa "Lanjutkan" dan diedit bebas. Saat disimpan, AI membuat ringkasan bab untuk menjaga kesinambungan.
5. **Tulis Otomatis** – di tab Naskah, satu tombol melengkapi tokoh dan kerangka lalu menulis, menyimpan, dan meringkas setiap bab sampai novel selesai. Bila model kehabisan token atau gagal (rate limit), tulisan dilanjutkan oleh model cadangan berikutnya (estafet). Tanpa pengaturan, cadangannya `openrouter/free` dan beberapa model gratis OpenRouter. Biarkan tab terbuka selama berjalan.
6. **Baca & Ekspor** – baca seperti buku, unduh PDF berformat buku A5 (sampul, daftar isi, nomor halaman), `.md`, atau `.txt`.

Semua hasil AI ditinjau dulu sebelum disimpan. Draf naskah yang belum disimpan dicadangkan di peramban.

## Model AI

- Bawaan: **OpenRouter** dengan model **`openrouter/free`** (router yang memilih model gratis yang tersedia). Cukup buat API key gratis di <https://openrouter.ai/keys>.
- Di **Pengaturan** bisa ganti penyedia apa pun yang kompatibel OpenAI (OpenRouter, Groq, Gemini, DeepSeek, OpenAI, Ollama), pilih model dari daftar (filter "Hanya gratis"), atur model khusus untuk menulis naskah, temperatur, maks token, dan catatan gaya.

## Deploy ke Vercel

1. Import repo ini di Vercel (framework terdeteksi otomatis: Next.js).
2. **Database**: di tab *Storage* proyek Vercel, sambungkan database Neon. `DATABASE_URL` akan terisi otomatis. Atau isi `DATABASE_URL` manual dengan connection string Neon.
   Tabel dibuat otomatis saat aplikasi pertama kali dipakai (lihat `schema.sql`).
3. (Opsional) Tambah env `OPENROUTER_API_KEY` supaya pengunjung bisa langsung menempa tanpa membuat key sendiri (key ini hanya dikirim ke openrouter.ai, dan kuotanya dipakai bersama semua pengunjung), `ADMIN_PASSWORD` untuk mengunci halaman Pengaturan (pengunjung tetap bisa menempa), dan/atau `APP_PASSWORD` untuk mengunci seluruh aplikasi.
4. Deploy, buka aplikasi, masuk **Pengaturan** → isi API key bila belum lewat env → **Uji model tersimpan**.

> Fungsi generate memakai streaming dan `maxDuration = 300` detik. Model gratis kadang lambat atau sibuk (rate limit); bila gagal, coba lagi atau pilih model gratis lain.

## Jalankan lokal

```bash
cp .env.example .env.local   # isi DATABASE_URL
npm install
npm run dev
```

## Teknologi

Next.js 16 (App Router), React 19, Tailwind CSS 4, `@neondatabase/serverless`, Lucide Icons. Tombol aksi memakai komponen **Sakuga VFX** (`public/sakuga/`, MIT) – efek tinta dan lettering ala anime saat menempa dan menyimpan; otomatis nonaktif bila `prefers-reduced-motion`.

## Desain

Tema "Kitab Silat": kertas tua `#F3EBDD`, tinta `#1C1917`, merah stempel `#B3261E`, giok `#2F6B4F`, emas `#A67C2E`. Judul Cormorant Garamond, UI Plus Jakarta Sans, naskah Literata. Kartu bergaris tinta dengan bayangan tegas 4px.

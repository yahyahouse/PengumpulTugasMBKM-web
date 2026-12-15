# Pengumpul Tugas MBKM — Web

Frontend untuk [PengumpulTugasMBKM](https://github.com/yahyahouse/PengumpulTugasMBKM): pengumpulan laporan dan tugas akhir MBKM.

Stack: React 19, Vite, TypeScript, Tailwind CSS 4, TanStack Query, React Router.

## Fitur per role

| Role | Halaman |
| --- | --- |
| Mahasiswa | Kumpulkan dan ubah laporan, upload tugas akhir (sertifikat, lembar pengesahan, nilai, laporan), lihat status dan catatan dosen |
| Dosen | Daftar laporan dan tugas akhir bimbingan, unduh berkas, terima atau tolak dengan catatan |
| Admin | Semua laporan dan tugas akhir, daftar pengguna, jadikan pengguna sebagai dosen, hapus dosen |
| Semua | Login, daftar (mahasiswa), lupa dan reset password, ubah profil dan password |

## Akun dan role

- Pendaftaran dari halaman Daftar selalu membuat akun **mahasiswa**.
- **Admin pertama** dibuat otomatis oleh backend saat start jika belum ada admin: set `ADMIN_EMAIL` dan `ADMIN_PASSWORD` (opsional `ADMIN_USERNAME`) di environment backend. Jika email itu sudah terdaftar, akunnya diberi role ADMIN.
- **Dosen**: admin membuka menu Pengguna lalu klik *Jadikan dosen*. Pengguna tersebut perlu keluar dan masuk lagi agar menu dosen muncul.

## Menjalankan

Butuh Node 20+ dan backend yang berjalan (default `http://localhost:8083`).

```bash
npm install
cp .env.example .env   # opsional
npm run dev            # http://localhost:5173
```

Saat `npm run dev`, request ke `/api` diteruskan oleh proxy Vite ke `VITE_PROXY_TARGET`, jadi tidak perlu CORS di lokal.

## Build produksi

```bash
VITE_API_BASE_URL=https://api.example.com npm run build   # hasil di dist/
```

Sesi login disimpan backend di cookie HttpOnly (`MBKM_SESSION`), bukan di `localStorage`. Agar cookie itu terkirim dan perlindungan CSRF berjalan, frontend dan API sebaiknya berada di origin yang sama: arahkan `/api` ke backend lewat reverse proxy (misalnya rewrite di Vercel) dan biarkan `VITE_API_BASE_URL` kosong. Jika terpaksa beda origin, izinkan origin frontend di `CORS_ALLOWED_ORIGINS` backend, set `AUTH_COOKIE_SECURE=true`, dan pastikan cookie bisa dikirim lintas situs.

Karena ini SPA, hosting harus mengarahkan semua path ke `index.html` (di Vercel otomatis untuk Vite).

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Typecheck lalu build |
| `npm test` | Unit test (Vitest) |
| `npm run lint` | Lint (oxlint) |

## Catatan

- ID program MBKM di-hardcode di `src/lib/programs.ts` (1 Bangkit, 2 Studi Independen, 3 Magang, 4 Mengajar) karena backend belum punya endpoint daftar program. ID ini mengikuti urutan seed `ProgramConfig`.

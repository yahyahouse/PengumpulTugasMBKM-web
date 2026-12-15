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

Untuk produksi, origin frontend harus diizinkan di backend lewat property `app.cors.allowed-origins`.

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

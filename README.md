# Anggaran Rumah Tangga

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/yorstann/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/yorstann/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Perencana anggaran rumah tangga berbahasa Indonesia, dalam Rupiah — untuk
Keluarga Raiyulistian di Banjar, Jawa Barat. Situs statis yang benar-benar
berfungsi: buka `app/index.html` di peramban, tanpa server dan tanpa
jaringan. Semua angka tersimpan lokal di peramban (localStorage); tidak ada
data yang dikirim ke mana pun.

## Yang bisa dilakukan

- **Ringkasan** — pemasukan bulan ini (Rp12.450.000), pengeluaran
  (Rp8.723.500), dan sisa anggaran (Rp3.726.500) dalam kartu besar; donat
  pengeluaran per kategori; tiga target tabungan; lima transaksi terakhir.
- **Grafik** — donat pengeluaran per kategori dan tren pemasukan vs
  pengeluaran Juni–November 2026, digambar sendiri di canvas (tanpa
  library), lengkap dengan satu kalimat wawasan yang dihitung dari data:
  rata-rata pengeluaran, bulan paling hemat, dan pergerakan bulan terakhir.
- **Anggaran** — delapan kategori dengan batas yang bisa diubah langsung
  (klik Ubah), bilah progres hijau/kuning/merah, dan sisa anggaran tiap
  kategori. Makan di Luar dan Tagihan & Utilitas sengaja melewati batas,
  supaya keadaan merah terlihat.
- **Transaksi** — tambah transaksi (deskripsi, kategori, jumlah, tanggal,
  pemasukan/pengeluaran); setiap tambahan langsung mengubah semua total,
  donat, dan tren. Daftar lengkap dengan filter kategori dan tombol hapus.
- **Target tabungan** — Dana Darurat Rp18.750.000/Rp50.000.000, Liburan
  Keluarga, dan DP Motor; masing-masing punya tombol + Tambah untuk setor.
- **Pemilih bulan** — Juni sampai November 2026; semua tampilan ikut
  berubah mengikuti bulan yang dipilih.
- **Layout HP** — tampil penuh tanpa geser mendatar di lebar 390px.

## Struktur

- `app/index.html` — kerangka halaman dan keempat tampilan
- `app/style.css` — tampilan krem/terakota, responsif
- `app/data.js` — data contoh yang deterministis (enam bulan, delapan
  kategori, tiga target tabungan) dan format Rupiah
- `app/charts.js` — donat dan grafik tren di canvas
- `app/views.js` — render tampilan, state localStorage, dan semua interaksi
- `app/main.js` — boot, routing hash, dan tampilan staged `?shot=`
- `main.ts` — menyalin `app/` dan `screenshots/` ke `/output` lalu menulis
  `dossier.json` (menjalankan pemeriksaan batas dan memastikan dossier
  deterministis)
- `shots.json` — tampilan yang dipakai untuk keempat screenshot

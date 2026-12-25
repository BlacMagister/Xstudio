# Xstudio Android

**[Unduh Xstudio 1.0.0](https://raw.githubusercontent.com/BlacMagister/Xstudio/main/downloads/Xstudio.apk)** · [SHA-256](downloads/Xstudio.apk.sha256) · [Analisis dan panduan](ANALISIS-STUDIO.md)

**Pindah dari 0.x** — Xstudio 1.0.0 memakai paket Android `id.xstudio.android` dan kunci rilis baru. Versi lama tetap terpasang. Pilih **File → Unduh proyek** di aplikasi lama, lalu **File → Buka proyek** di 1.0.0 untuk membuka salinan `.xstudio`. Pastikan semua proyek sudah dipindahkan sebelum mencopot versi lama. Kunci publikasi dan koneksi MCP perlu disiapkan kembali.

![Workspace kosong di emulator Android 15](docs/preview/android-landscape.png)

<img alt="Workspace kosong" src="docs/preview/blank.png" width="180"> <img alt="Move dan Part" src="docs/preview/edit.png" width="180"> <img alt="Properties" src="docs/preview/properties.png" width="180"> <img alt="Konsol Luau untuk Part" src="docs/preview/part-console.png" width="180">

Gambar utama berasal dari [pengujian APK di emulator Android 15](https://github.com/BlacMagister/Xstudio/actions/runs/51703791639). [Lihat layar tegak](docs/preview/android-portrait.png). Gambar fitur lainnya berasal dari simulasi browser HP. APK bertanda tangan menggunakan Android System WebView, Android 8+ dan OpenGL ES 3. Perbarui WebView. Aplikasi tidak memerlukan PC atau koneksi internet untuk membuat, menyimpan dan menguji proyek lokal.

Editor 3D untuk layar sentuh dengan konektor MCP, skrip Luau dan ekspor proyek Roblox. Aplikasi independen ini memakai Three.js. Roblox Studio resmi tersedia untuk [Windows dan Mac](https://create.roblox.com/docs/studio/setup).

## Coba di HP

Saat pertama kali dibuka, **Dunia Baru** berisi nol objek. Grid hanya panduan editor. Pilih **View → Grid** untuk menyembunyikannya. Xstudio membuka kembali proyek tersimpan pada penggunaan berikutnya. Ketuk nama proyek untuk memulai dunia kosong atau memilih template seperti Baseplate.

- Putar HP mendatar untuk melihat **Explorer** dan **Properties** bersamaan. Seret garis pembatas panel untuk mengubah ukuran. Di HP tegak, buka panel dari baris bawah.
- Ketuk **Home → Part** untuk mulai membangun. Geser baris alat ke samping untuk melihat alat lainnya. Ketuk **Toolbox** untuk memilih model lokal.
- Seret area kosong untuk memutar kamera, cubit untuk zoom, geser dua jari untuk menggeser kamera. Ketuk sumbu di kanan atas untuk mengubah sudut kamera.
- Pilih objek lewat viewport atau **Explorer**. Gunakan **Move**, **Scale**, **Rotate** atau ubah angka melalui **Properties**. Atur langkah dalam stud dan derajat lewat **Model → Snap**.
- Ketuk **Asisten AI** untuk mencoba “buat Lava Rush”, “buat robot biru”, “buat obby 12 tahap” atau “buat game Sinyal Terakhir”. Mode lokal mencocokkan kata kunci dan menjalankan template. Untuk permintaan bebas, gunakan MCP.
- Gunakan **Model → Multi** untuk memilih beberapa objek, kemudian ketuk **Group** atau **Folder**. Pilih grup di Explorer untuk mengganti namanya. **Ungroup** melepaskan satu tingkat pengelompokan.
- Buka **UI** untuk menambahkan Frame, TextLabel atau TextButton. Seret elemen atau gagang sudut, lalu sesuaikan warna, teks dan posisi di Properties. **Device** mengubah rasio pratinjau.
- Tombol **Test** memberi pratinjau gerak dan lompatan dengan tabrakan sederhana. Uji interaksi skrip dengan mesin Roblox di Studio resmi.
- Nama proyek membuka menu impor dan ekspor. Proyek terakhir disimpan lokal di perangkat. Unduh file `.xstudio` untuk cadangan dan `.rbxlx` untuk Roblox. Impor .rbxlx mendukung Part dan SpawnLocation di Workspace serta satu Script aktif per Part. Impor menjaga susunan Model dan Folder yang berisi Part serta elemen UI sederhana di StarterGui. Impor mungkin menghilangkan properti dan class lain. Pertahankan berkas asli.
- **Sinyal Terakhir** meminta pemain mendekati tiga suar berurutan lalu kembali ke spawn dalam 25 detik. Jangan ubah nama Suar 1–3 tanpa memperbarui skrip pada Spawn.

- **Lava Rush** memakai tombol, gerbang, checkpoint, lava, pelontar, koin dan finis. Pilih balok di Explorer, atur Mekanik, lalu samakan saluran tombol dan gerbang. Uji lokal mengenali skrip bawaan. Skrip Luau kustom bisa dicek sintaksnya lewat editor dan berjalan di Roblox.

## Menulis dan menguji Luau

Buka **Window → Source** atau ketuk ikon kode di sebelah tab proyek. Di dunia kosong, **Scratch** langsung terbuka. Ketik `print(6 * 7)` lalu ketuk **Run**. Console menampilkan `42` dan Workspace tetap kosong. Scratch disimpan lokal saat memilih **Simpan** dan tidak masuk ke proyek, ekspor atau MCP.

![Source, Console dan Environment](docs/preview/console.png)

- **Scripts** membuka skrip lain tanpa menutup tab aktif. Titik di tab menandai perubahan. **Outline** membawa kursor ke fungsi atau event. **Find in scripts** menyertakan perubahan yang belum disimpan.
- **Cek semua** melaporkan kesalahan sintaks pertama pada masing-masing skrip. Ketuk hasilnya untuk berpindah ke baris terkait. Pemeriksaan sintaks tidak mengeksekusi skrip.
- **Run** menjalankan pilihan atau seluruh tab dalam worker Luau lokal. Ketik ekspresi di Console, lihat variabel global di **Environment** dan buka kembali perintah di **History**. Sesi berakhir saat editor ditutup, direset atau dihentikan. Setiap eksekusi dibatasi tiga detik. Jalankan hanya kode tepercaya.
- Untuk Part dan SpawnLocation, coba `print(script.Parent.Name, script.Parent.Size.X)`. Setiap eksekusi menerima salinan properti dasar objek. Perubahan pada salinan itu muncul di Console dan tidak memindahkan objek di viewport. Layanan seperti `game`, `workspace`, event fisika dan multipemain memerlukan Roblox Studio.
- **Simpan** menyimpan semua tab dan kembali ke dunia 3D. Sekali **Undo** membatalkan perubahan skrip proyek tersebut. Bila aplikasi terhenti, buka Source pada proyek yang sama untuk memeriksa draf yang berhasil dipulihkan.

## Mengelola banyak objek dan versi

![Data Viewer untuk objek di dunia 3D](docs/preview/data.png)

**Window → Data Viewer** menampilkan objek proyek dalam tabel. Ketuk judul kolom untuk mengurutkan, atau saring tabel menurut nama, grup, material, status Locked, Unanchored dan keberadaan skrip. Ketuk nama untuk fokus atau kolom Script untuk membuka kode. **Pilih hasil** memilih semua objek yang terlihat di tabel untuk diedit bersama.

**File → Riwayat proyek** menyimpan versi bernama di perangkat. Saat beralih proyek, Xstudio juga menyimpan hingga 12 cadangan otomatis. Versi lokal dapat hilang jika data aplikasi dibersihkan. Untuk salinan terpisah, gunakan **File → Unduh proyek**.

Di viewport, gunakan **Ctrl+K** untuk mencari perintah dan objek, **Ctrl+.** untuk mencari skrip dan fungsi, serta **Shift+F** untuk fokus. Di Source, tekan **Ctrl+F** untuk cari dan ganti, **Ctrl+Shift+F** untuk pencarian lintas skrip, **Ctrl+G** untuk ke baris, **Ctrl+Enter** untuk pilihan atau baris aktif, **Ctrl+Shift+Enter** untuk seluruh tab, dan **Ctrl+S** untuk menyimpan semua tab.

## Pasang di Android

Unduh APK di atas lalu buka file APK di HP. Android mungkin meminta izin memasang aplikasi dari browser atau pengelola file. Periksa sumber dan file checksum pada halaman rilis. Simpan cadangan proyek sebelum menghapus data aplikasi.

## Jalankan server sendiri (opsional)

Gunakan Node.js 24 dari direktori repo.

```sh
npm ci
npm run build
npm start
```

Buka http://127.0.0.1:3000. Untuk pengembangan, jalankan juga `npm run dev` di terminal kedua. File tunggal `dist/index.html` dapat dipakai tanpa server untuk pengeditan lokal dan ekspor.

Untuk HP dan klien AI jarak jauh, jalankan satu instans Node di belakang HTTPS dengan domain yang dapat dijangkau klien. Atur HOST ke 0.0.0.0 dan PORT sesuai penyedia, atau gunakan Dockerfile. GitHub Pages hanya dapat menjalankan editor statis. Pratinjau yang memerlukan login browser tidak bisa diakses otomatis oleh klien AI eksternal.

Server ini untuk penggunaan pribadi. Lindungi editor dan /api dengan kontrol akses di reverse proxy. Izinkan POST ke /mcp/* dari klien tepercaya dengan URL rahasia. Matikan pencatatan URL sesi, isi request dan header rahasia. Batasi laju permintaan. SQLite menyimpan sesi tanpa batas waktu di .xstudio-data atau XSTUDIO_DATA. Gunakan volume permanen /data untuk Docker. Sediakan autentikasi pengguna, OAuth dan isolasi penyimpanan sebelum membuat layanan multi-pengguna.

## Pakai AI lewat MCP

1. Buka **Asisten AI → Hubungkan MCP → Buat URL privat**. Untuk proyek dengan bentuk baru atau Locked, gunakan server MCP dari versi ini. APK memiliki alamat Xstudio Link bawaan dan mendukung server sendiri. Setelah terhubung, server menyimpan proyek aktif, skrip, prompt, riwayat aktivitas dan gambar kanvas 3D. URL memberi akses baca dan tulis hingga diputus atau diganti. Jangan membagikannya di chat atau repo.
2. Tempel URL di pengaturan konektor MCP tepercaya yang mendukung Streamable HTTP dengan URL privat tanpa OAuth. Dukungan konektor dan izin menulis di ChatGPT atau Claude bergantung pada akun, aplikasi dan kebijakan workspace. Xstudio tidak membutuhkan API key OpenAI atau Anthropic.
3. Tutup dialog, biarkan tab Xstudio terbuka dan beri prompt di **chat yang terhubung**. Contoh prompt berikut bisa langsung dicoba.

> Baca get_scene. Buat robot penjaga mercusuar berwarna biru tua dengan mata jingga dari beberapa part. Taruh di tepi jembatan tanpa menghalangi jalur. Tambahkan misi menyalakan tiga lampu dengan urutan yang berubah setiap ronde. Beri petunjuk visual, umpan balik, kondisi kalah, dan cara mengulang. Pakai edit_scene, lalu audit_scene dan perbaiki temuan sebelum melaporkan hasil.

4. Kembali ke Xstudio. Sinkronisasi berjalan setiap detik saat editor terlihat dan tidak sedang menguji atau membuka dialog. Urungkan jika perlu. Pilih **MCP aktif → Putuskan** setelah selesai. Koneksi tersimpan di perangkat. Ganti URL untuk menonaktifkan tautan lama. Putuskan sebelum menghapus data aplikasi karena mencopot aplikasi tidak mencabut URL.

MCP memberi AI alat untuk mengedit. Mengetik di Xstudio saat terhubung menyimpan prompt terbaru agar dibaca klien dengan get_scene. Klien perlu dipanggil dari chat. Xstudio tidak menjalankan chatbot sendiri.

| Alat        | Fungsi                                                                                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| get_scene   | Membaca proyek, skrip, katalog, prompt dan nomor revisi.                                                                                                              |
| edit_scene  | Menerapkan perubahan yang lolos validasi. Revisi basi ditolak. Jika perubahan lokal belum terkirim, versi MCP muncul dan edit lokal dapat dipulihkan dengan Urungkan. |
| audit_scene | Memeriksa spawn, duplikasi, jumlah part dan beberapa pola skrip. Pemeriksaan ini tidak menjamin keamanan kode atau kualitas permainan.                                |

Editor mendukung maksimal 400 objek, 2.400 part dan skrip server per objek. Karakter bawaan adalah model statis. Rig, animasi, terrain asli, plugin Studio dan impor biner .rbxl belum didukung.

## Publikasi ke Roblox

**Publikasi mengganti isi Place tujuan secara penuh.** Gunakan Place uji privat, simpan cadangan dan periksa seluruh skrip buatan AI. Jangan taruh kredensial di skrip, prompt, repo atau chat.

1. Pilih Place yang sudah ada di [Creator Dashboard](https://create.roblox.com/dashboard/creations). Siapkan Place ID dan kunci Roblox Open Cloud terbatas pada izin `universe:publish` untuk pengalaman itu.
2. Di APK, ketuk Publikasi. Masukkan ID dan kunci satu kali. APK mengirim kunci langsung ke Roblox dan mengenkripsinya dengan Android Keystore setelah publikasi berhasil. Menu Perbarui mengingat Place dan versi terakhir pada HP. Pastikan ID sesuai proyek, terutama setelah membuka berkas lain. Ganti atau hapus kunci lewat menu ini. Aplikasi tidak memasukkan kunci ke proyek atau sesi MCP. GitHub Pages tidak menawarkan publikasi. Versi Node mandiri mengirim kunci melalui server milikmu pada setiap publikasi.
3. Tinjau skrip dan konfirmasi ID. Xstudio mengirim XML lewat PATCH Assets API. Tombol **Main di Roblox** membuka halaman game setelah Roblox mengonfirmasi versi terbit. Akses pemain mengikuti izin pengalaman. Gunakan starting place untuk menguji alur masuk dari halaman game.
4. Jika koneksi putus, cek Creator Dashboard sebelum mengirim ulang. Pembuatan pengalaman baru dan perubahan visibilitas dilakukan terpisah.

Lihat [panduan publikasi resmi Roblox](https://create.roblox.com/docs/cloud/guides/usage-place-publishing).

## Build APK

Gunakan Linux dengan Node 24, JDK 21, Android SDK Platform 35, Build Tools 35.0.0 dan zip. Siapkan keystore privat dengan alias xstudio dan password di luar repo. Atur ANDROID_HOME, XSTUDIO_KEYSTORE, dan XSTUDIO_PASSWORD_FILE. Jalankan npm ci lalu bash android/build.sh. Skrip memeriksa alignment dan tanda tangan serta menghasilkan dist/Xstudio.apk. Gunakan kunci yang sama dan naikkan versionCode saat memperbarui rilis.

Untuk membuat APK uji dengan paket terpisah, jalankan `XSTUDIO_VARIANT=debug bash android/build.sh` dengan kunci uji sendiri. Setelah build APK, jalankan `node scripts/check-apk.js` untuk memeriksa editor yang dibundel dengan kebijakan WebView di Chromium. Hasil tangkapan layar disimpan di `dist/screens`. Perintah ini memerlukan unzip dan Chromium. Jalankan sebelum build web berikutnya karena Vite mengosongkan dist.

## Verifikasi

```sh
npm test
npm run build
# Jalankan npx playwright install chromium bila Chromium belum tersedia.
npm run e2e
npm run examples
# Opsional dengan Lune 0.11.2
lune run scripts/check.luau
```

Tes memakai klien MCP SDK, Chromium dengan emulasi sentuh, dan respons Roblox simulasi. Lune membaca tujuh file .rbxlx dan mengompilasi Luau. Tes tidak memublikasikan konten dan tidak menggantikan pengujian perangkat fisik atau Roblox Studio.

Workflow [Install Xstudio on Android 15](https://github.com/BlacMagister/Xstudio/actions/workflows/android-smoke.yml) memasang APK rilis di emulator bersih, memeriksa apakah viewport dunia kosong dirender dalam dua orientasi dan menyimpan tangkapan layar pengujian selama tujuh hari.

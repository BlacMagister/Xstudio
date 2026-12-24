# Xstudio

Editor 3D untuk layar sentuh dengan konektor MCP, skrip Luau dan ekspor proyek Roblox. Prototipe independen ini memakai Three.js. Roblox Studio resmi tersedia untuk [Windows dan Mac](https://create.roblox.com/docs/studio/setup).

## Coba di HP

Buka alamat HTTPS Xstudio di browser yang mendukung WebGL 2. Ketuk kolom ide. Coba **buat robot biru**, **buat obby 12 tahap** atau **buat game Sinyal Terakhir**. Mode lokal mencocokkan kata kunci dan menjalankan templat. Untuk permintaan bebas, gunakan MCP.

- Seret untuk memutar kamera, cubit untuk zoom, geser dua jari untuk menggeser kamera. Ketuk sumbu di kanan atas untuk kembali.
- Ketuk objek dan pilih Geser, Putar atau Skala. Buka Explorer untuk mengubah warna, ukuran, posisi dan skrip.
- Tombol Uji memberi pratinjau gerak dan lompatan dengan tabrakan sederhana. Jalankan skrip dan uji fisika sebenarnya di Roblox.
- Nama proyek membuka menu impor dan ekspor. Proyek terakhir disimpan di browser ini. Unduh file `.xstudio` untuk cadangan dan `.rbxlx` untuk Roblox. Impor hanya menerima proyek Xstudio.
- **Sinyal Terakhir** meminta pemain mendekati tiga suar berurutan lalu kembali ke spawn dalam 25 detik. Jangan ubah nama Suar 1–3 tanpa memperbarui skrip pada Spawn.

## Jalankan server

Gunakan Node.js 24 dari direktori repo.

```sh
npm ci
npm run build
npm start
```

Buka http://127.0.0.1:3000. Untuk pengembangan, jalankan juga `npm run dev` di terminal kedua. File tunggal `dist/index.html` dapat dipakai tanpa server untuk pengeditan lokal dan ekspor.

Untuk HP dan klien AI jarak jauh, jalankan satu instans Node di belakang HTTPS dengan domain yang dapat dijangkau klien. Atur HOST ke 0.0.0.0 dan PORT sesuai penyedia, atau gunakan Dockerfile. GitHub Pages hanya dapat menjalankan editor statis. Pratinjau yang memerlukan login browser tidak bisa diakses otomatis oleh klien AI eksternal.

Server ini untuk penggunaan pribadi. Lindungi editor dan /api dengan kontrol akses di reverse proxy. Izinkan POST ke /mcp/* dari klien tepercaya dengan URL rahasia. Matikan pencatatan URL sesi, isi request dan header rahasia. Batasi laju permintaan. Sesi berada di memori satu proses dan berakhir ketika server restart. Sediakan autentikasi pengguna, OAuth dan isolasi penyimpanan sebelum membuat layanan multi-pengguna.

## Pakai AI lewat MCP

1. Pilih **Hubungkan MCP → Buat URL privat**. URL ini memberi akses baca dan tulis ke proyek beserta skrip selama dua jam. Jangan membagikannya di chat atau repo.
2. Tempel URL di pengaturan konektor MCP tepercaya yang mendukung Streamable HTTP dengan URL privat tanpa OAuth. Dukungan konektor dan izin menulis di ChatGPT atau Claude bergantung pada akun, aplikasi dan kebijakan workspace. Xstudio tidak membutuhkan API key OpenAI atau Anthropic.
3. Tutup dialog, biarkan tab Xstudio terbuka dan beri prompt di **chat yang terhubung**. Contoh prompt berikut bisa langsung dicoba.

> Baca get_scene. Buat robot penjaga mercusuar berwarna biru tua dengan mata jingga dari beberapa part. Taruh di tepi jembatan tanpa menghalangi jalur. Tambahkan misi menyalakan tiga lampu dengan urutan yang berubah setiap ronde. Beri petunjuk visual, umpan balik, kondisi kalah, dan cara mengulang. Pakai edit_scene, lalu audit_scene dan perbaiki temuan sebelum melaporkan hasil.

4. Kembali ke Xstudio. Sinkronisasi berjalan tiap 2,2 detik saat editor terlihat dan tidak sedang menguji atau membuka dialog. Urungkan jika perlu. Pilih **MCP aktif → Putuskan** setelah selesai. Memuat ulang tab menghilangkan koneksi browser. URL lama tetap berlaku hingga kedaluwarsa bila belum diputuskan.

MCP memberi AI alat untuk mengedit. Mengetik di Xstudio saat terhubung menyimpan prompt terbaru agar dibaca klien dengan get_scene. Klien perlu dipanggil dari chat. Xstudio tidak menjalankan chatbot sendiri.

| Alat        | Fungsi                                                                                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| get_scene   | Membaca proyek, skrip, katalog, prompt dan nomor revisi.                                                                                                              |
| edit_scene  | Menerapkan perubahan yang lolos validasi. Revisi basi ditolak. Jika perubahan lokal belum terkirim, versi MCP muncul dan edit lokal dapat dipulihkan dengan Urungkan. |
| audit_scene | Memeriksa spawn, duplikasi, jumlah part dan beberapa pola skrip. Pemeriksaan ini tidak menjamin keamanan kode atau kualitas permainan.                                |

Editor mendukung maksimal 400 objek, 2.400 part dan skrip server per objek. Karakter bawaan adalah model statis. Rig, animasi, terrain asli, plugin Studio dan impor place eksternal belum didukung.

## Publikasi ke Roblox

**Publikasi mengganti isi Place tujuan secara penuh.** Gunakan Place uji privat, simpan cadangan dan periksa seluruh skrip buatan AI. Jangan taruh kredensial di skrip, prompt, repo atau chat.

1. Pilih Place yang sudah ada di [Creator Dashboard](https://create.roblox.com/dashboard/creations). Siapkan Place ID dan kunci Roblox Open Cloud terbatas pada izin `universe:publish` untuk pengalaman itu.
2. Pada server HTTPS yang kamu percaya, ketuk Publikasi. Masukkan ID dan kunci. Kunci melewati server Xstudio untuk diteruskan ke Roblox. Aplikasi tidak menulis kunci ke penyimpanan proyek, log atau sesi MCP.
3. Tinjau skrip dan konfirmasi ID. Server mengirim XML lewat PATCH Assets API. Tombol **Main di Roblox** membuka halaman game setelah Roblox mengonfirmasi versi terbit. Akses pemain mengikuti izin pengalaman. Gunakan starting place untuk menguji alur masuk dari halaman game.
4. Jika koneksi putus, cek Creator Dashboard sebelum mengirim ulang. Pembuatan pengalaman baru dan perubahan visibilitas dilakukan terpisah.

Lihat [panduan publikasi resmi Roblox](https://create.roblox.com/docs/cloud/guides/usage-place-publishing).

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

Tes memakai klien MCP SDK, Chromium dengan emulasi sentuh, dan respons Roblox simulasi. Lune membaca tiga file .rbxlx dan mengompilasi Luau. Tes tidak memublikasikan konten dan tidak menggantikan pengujian perangkat fisik atau Roblox Studio.

# Adaptasi Roblox Studio untuk Xstudio 0.3.0 Preview

## Apa yang terjadi saat aplikasi dibuka

Di versi 0.1.0, fungsi pemuatan di `src/main.js` memilih Pulau Pinus saat tidak menemukan proyek. Perintah Dunia Baru memanggil `base()`, sehingga dua objek tetap muncul. Awan dekoratif juga dirender terpisah dari proyek dan terlihat di dunia kosong.

Sekarang pembukaan pertama langsung menuju **Dunia Baru**. Explorer menampilkan **Workspace 0**. Perintah Dunia baru kosong, template Kosong dan instruksi lokal “dunia kosong” memakai pembuat proyek yang sama. Proyek tidak berisi Part, Model, SpawnLocation atau Script. Awan dekoratif sudah dihapus. Grid dan penanda sumbu hanya panduan editor. Keduanya tidak memiliki tabrakan dan tidak ikut masuk ke file proyek. Untuk menyembunyikan grid, pilih **View → Grid**.

Xstudio masih memulihkan satu proyek terakhir yang tersimpan di instalasi tersebut. Pilih nama proyek lalu **Unduh proyek** sebelum membuka proyek lain untuk menyimpan salinan permanen. Undo dapat memulihkan proyek sebelumnya selama riwayat sesi masih tersedia. Riwayat itu dibatasi 40 perubahan dan hilang saat aplikasi dimuat ulang.

## Susunan layar

![Workspace baru di layar mendatar](docs/preview/blank-844.png)

Posisi mendatar paling mendekati Studio desktop. Dari atas ke bawah ada menu, kontrol Test dan pilihan tab, alat tab aktif, lalu tab dokumen. Area kerja dibagi menjadi Toolbox opsional di kiri, viewport di tengah, serta Explorer dan Properties di kanan. Panel Output terbuka di bawah viewport. Saat layar tegak, panel kanan berpindah ke lembar yang bisa dibuka dari bagian bawah supaya masih ada ruang untuk menggerakkan objek.

![Studio dengan Toolbox dan proyek contoh yang dibuka secara manual](docs/preview/studio.png)

Gambar kedua memakai template Pulau Pinus. Template dan model lokal hanya ditambahkan saat dipilih.

## Perbandingan alur kerja

| Acuan Roblox Studio | Adaptasi di Xstudio | Batas dan alasan |
| --- | --- | --- |
| [Antarmuka dan toolbar](https://create.roblox.com/docs/studio/overview) | Urutan Home, Model, Avatar, UI, Script dan Plugins mengikuti toolbar Studio. Tab View menambahkan akses ke panel dan kamera. Kontrol Test berada di kiri atas. | Geser toolbar ke samping di HP. Avatar menambah model karakter atau SpawnLocation. Plugins berisi pintasan alat lokal dan MCP. Rig, animasi avatar dan pemuatan plugin eksternal belum tersedia. |
| [Pembuatan Part](https://create.roblox.com/docs/parts) | Part menambahkan bentuk di tengah pandangan. Toolbox memuat model lokal. Pulau, obby dan Baseplate tersedia lewat menu template. | Penempatan memakai sinar dari kamera dan permukaan di bawah titik hasil. Untuk susunan presisi, periksa posisi setelah menambah Part pada permukaan miring. |
| [Jenis bentuk](https://create.roblox.com/docs/reference/engine/enums/PartType) | Ball, Block, Cylinder, Wedge dan CornerWedge mengikuti nilai PartType 0–4. Silinder sejajar sumbu X lokal. | Koin memakai bentuk Ball. Pratinjau tabrakan lokal masih menggunakan kotak pembatas, termasuk untuk baji dan silinder. |
| [Transformasi](https://create.roblox.com/docs/parts#transform-parts) | Select, Move, Scale dan Rotate memakai urutan tombol 1–4. Model menyediakan Snap dan pilihan World/Local. Jarak atau ukuran ditampilkan ketika menyeret. | Select menggeser pilihan pada bidang XZ. Gunakan panah Y untuk ketinggian. Skala sebuah model atau beberapa objek selalu seragam agar bentuknya terjaga. |
| [Explorer](https://create.roblox.com/docs/studio/explorer) | Cabang Workspace dapat dilipat, dicari berdasarkan nama atau class, serta ditambahi objek lewat tombol +. Skrip muncul di bawah pemiliknya. Lighting mengubah siang dan malam. | Ctrl+G membuat Model, Ctrl+Alt+G membuat Folder, Ctrl+U membongkar grup. Kontainer kosong tidak disimpan. Camera, Terrain dan Players merupakan pintasan alat. Layanan lengkap dan pemindahan parent dengan seret belum tersedia. |
| [Properties](https://create.roblox.com/docs/studio/properties) | Pemilihan objek di viewport atau Explorer memperbarui nama, class dan bagian Data, Transform, Appearance serta Behavior. Ketik “posisi” atau “position” di filter. | Saat layar mendatar dan lebarnya minimal 640 piksel CSS, batas panel dapat diseret. Gunakan Window → Reset layout untuk kembali ke ukuran awal. |
| [Script Editor](https://create.roblox.com/docs/studio/script-editor) | Editor Luau menampilkan warna sintaks, saran kata berbasis awalan, nomor baris, Ctrl+F untuk cari dan ganti teks literal, serta tautan ke baris bermasalah. Script → Analisis memeriksa skrip proyek sampai kesalahan pertama. | Pemeriksa hanya mengompilasi kode di worker. Valid secara sintaks belum menjamin kode aman atau berfungsi saat dijalankan di Roblox. |
| [Pengujian](https://create.roblox.com/docs/studio/testing-modes) | Uji memakai spawn atau posisi awal nominal bila spawn belum dibuat. Test Here memakai titik yang disasar kamera. Jeda menghentikan simulasi, Stop memulihkan kamera editor. | Simulasi lokal meliputi gerak, lompatan dan mekanik bawaan. Simulasi klien/server, fisika penuh Roblox, debugger dan eksekusi Luau kustom memerlukan Studio resmi. |
| [UI di layar](https://create.roblox.com/docs/ui/on-screen-containers) | Tab UI menambahkan Frame, TextLabel dan TextButton di StarterGui → ScreenGui. Posisi dan ukuran memakai persentase. Tombol Device mengubah rasio layar. | Satu ScreenGui, maksimal 64 elemen datar. Impor mengharuskan offset nol. Tombol belum menjalankan interaksi Luau di simulator lokal. |
| [Output](https://create.roblox.com/docs/studio/output) | Window → Output menampilkan hasil kompilasi, pembuatan grup dan sesi Test. Gunakan Filter atau tombol hapus riwayat. | Menyimpan 200 pesan lokal selama sesi. Pesan print dan warn dari Roblox Engine memerlukan runtime resmi. |
| [Terrain Editor](https://create.roblox.com/docs/studio/terrain-editor) | Home → Terrain membuat model berisi balok Grass. Satu kali Undo menghapus seluruh hasil. | Lanskap berbasis Part memakai batas 400 objek proyek. Editor voxel Roblox belum tersedia. |

## Cara membangun dari nol

1. Ketuk **Home → Part → Balok**. Balok pertama berukuran 4 × 1 × 2 stud. Pada pandangan awal pusatnya berada di X = 0, Y = 0,5 dan Z = 0, sehingga bagian bawahnya tepat di grid.
2. Buka **Properties → Transform**. Sesuaikan Size menjadi 32 × 1 × 32 untuk membuat lantai. Ketuk **Part → Spawn** untuk menambahkan titik mulai.
3. Pilih **Model → Snap**. Langkah awal 1 stud dan 15°. Isi 0 untuk gerakan bebas. Saat pusat balok berada di Y = 0,5, menaikkannya satu langkah menghasilkan Y = 1,5. Snap mengukur perpindahan dari posisi awal.
4. Ketuk **Multi** lalu pilih beberapa objek di viewport atau Explorer. Ubah Color, Material atau Anchor bersama, kemudian gunakan Undo untuk membatalkan satu operasi. **Lock** mencegah pemilihan langsung dari viewport. Pilih kembali objek melalui Explorer untuk melepas kunci. **Anchor** menentukan nilai Anchored saat diekspor.
5. Gunakan satu jari di area kosong untuk memutar kamera, dua jari untuk menggeser, dan cubit untuk zoom. Ketuk sumbu atau menu Perspektif untuk mengarahkan kamera. Dengan keyboard gunakan WASD, Q/E, F untuk fokus, Ctrl+D untuk duplikasi, dan F5 untuk menguji.
6. Pilih **Test** lalu ketuk tombol segitiga biru. Gunakan **Stop** untuk kembali menyunting. Simpan cadangan .xstudio sebelum mengekspor .rbxlx. Buka hasil ekspor di Studio resmi untuk memeriksa skrip, tabrakan dan pengalaman multipemain sebelum publikasi.

## Kompatibilitas dan verifikasi

- APK Preview memakai paket `id.xstudio.editor.preview` dan sertifikat yang sama dengan Preview 0.2.0. Pembaruan langsung dari Preview 0.2.0 mempertahankan data lokal. Rilis 0.1.0 memiliki penyimpanan sendiri. Pindahkan proyek lama melalui **Unduh proyek → Buka proyek** dengan format .xstudio.
- APK rilis utama memakai paket `id.xstudio.editor`. Pembaruan langsung memerlukan kunci penandatanganan rilis lama. Build Preview memakai sertifikat tersendiri. Kunci privat tidak disertakan dalam repo.
- Proyek lama dengan format yang didukung tetap bisa dibuka. Versi lama dan server MCP lama bisa menolak proyek dengan grup, UI atau properti baru. Untuk proyek tersebut gunakan server dari versi yang sama. Impor .rbxlx mempertahankan jalur Model dan Folder menuju Part. Hanya satu Script aktif langsung di bawah setiap Part yang dibaca. Skrip di bawah Model, prefab asli, class atau properti lain bisa hilang. Simpan file .xstudio untuk kembali mengedit tanpa konversi.
- Pengujian menggabungkan Node, Chromium dengan sentuhan sintetis, pemeriksaan isi APK di bawah kebijakan keamanan WebView, serta pembacaan tujuh file .rbxlx dengan Lune. API publikasi disimulasikan. Pengujian belum mencakup HP fisik, layanan MCP publik, Roblox Studio resmi atau publikasi Place sungguhan.

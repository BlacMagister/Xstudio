# Adaptasi Roblox Studio untuk Xstudio 0.2.0 Preview

## Apa yang terjadi saat aplikasi dibuka

Di versi 0.1.0, fungsi pemuatan di `src/main.js` memilih Pulau Pinus saat tidak menemukan proyek. Perintah Dunia Baru memanggil `base()`, sehingga dua objek tetap muncul. Awan dekoratif juga dirender terpisah dari proyek dan terlihat di dunia kosong.

Sekarang pembukaan pertama langsung menuju **Dunia Baru**. Explorer menampilkan **Workspace 0**. Perintah Dunia baru kosong, template Kosong dan instruksi lokal “dunia kosong” memakai pembuat proyek yang sama. Proyek tidak berisi Part, Model, SpawnLocation atau Script. Awan dekoratif sudah dihapus. Grid dan penanda sumbu hanya panduan editor. Keduanya tidak memiliki tabrakan dan tidak ikut masuk ke file proyek. Untuk menyembunyikan grid, pilih **View → Grid**.

Xstudio masih memulihkan satu proyek terakhir yang tersimpan di instalasi tersebut. Pilih nama proyek lalu **Unduh proyek** sebelum membuka proyek lain untuk menyimpan salinan permanen. Undo dapat memulihkan proyek sebelumnya selama riwayat sesi masih tersedia. Riwayat itu dibatasi 40 perubahan dan hilang saat aplikasi dimuat ulang.

## Perbandingan alur kerja

| Acuan Roblox Studio | Adaptasi di Xstudio | Batas dan alasan |
| --- | --- | --- |
| [Antarmuka dan toolbar](https://create.roblox.com/docs/studio/overview) | Tab Home, Model, Script dan View berada di atas viewport. Uji, Undo, Redo dan Publikasi tetap mudah dijangkau ketika toolbar dilipat. | Di HP, geser toolbar secara horizontal. Tab View mengumpulkan pengaturan tampilan. Fitur Avatar, UI dan Plugins belum tersedia. |
| [Pembuatan Part](https://create.roblox.com/docs/parts) | Part menambahkan bentuk di tengah pandangan. Toolbox memuat model lokal. Pulau, obby dan Baseplate tersedia lewat menu template. | Penempatan memakai sinar dari kamera dan permukaan di bawah titik hasil. Untuk susunan presisi, periksa posisi setelah menambah Part pada permukaan miring. |
| [Jenis bentuk](https://create.roblox.com/docs/reference/engine/enums/PartType) | Ball, Block, Cylinder, Wedge dan CornerWedge mengikuti nilai PartType 0–4. Silinder sejajar sumbu X lokal. | Koin memakai bentuk Ball. Pratinjau tabrakan lokal masih menggunakan kotak pembatas, termasuk untuk baji dan silinder. |
| [Transformasi](https://create.roblox.com/docs/parts#transform-parts) | Select, Move, Scale dan Rotate memakai urutan tombol 1–4. Model menyediakan Snap dan pilihan World/Local. Jarak atau ukuran ditampilkan ketika menyeret. | Select menggeser pilihan pada bidang XZ. Gunakan panah Y untuk ketinggian. Skala sebuah model atau beberapa objek selalu seragam agar bentuknya terjaga. |
| [Explorer](https://create.roblox.com/docs/studio/explorer) | Cabang Workspace dapat dilipat, dicari berdasarkan nama atau class, serta ditambahi objek lewat tombol +. Skrip muncul di bawah pemiliknya. Lighting mengubah siang dan malam. | Struktur proyek masih berupa daftar objek dengan satu skrip per objek. Folder bertingkat, pemindahan parent dan hierarki lengkap layanan Roblox belum tersedia. |
| [Properties](https://create.roblox.com/docs/studio/properties) | Pemilihan objek di viewport atau Explorer memperbarui nama, class dan bagian Data, Transform, Appearance serta Behavior. Ketik “posisi” atau “position” di filter. | Pada layar lebar kedua panel terlihat bersama. HP menampilkan satu panel setiap saat supaya ruas angka X, Y dan Z tetap bisa disentuh. |
| [Script Editor](https://create.roblox.com/docs/studio/script-editor) | Editor Luau menampilkan nomor baris, hasil pemeriksaan sintaks dan tautan ke baris bermasalah. Script → Analisis memeriksa skrip proyek sampai kesalahan pertama. | Pemeriksa hanya mengompilasi kode di worker. Valid secara sintaks belum menjamin kode aman atau berfungsi saat dijalankan di Roblox. |
| [Pengujian](https://create.roblox.com/docs/studio/testing-modes) | Uji memakai spawn atau posisi awal nominal bila spawn belum dibuat. Test Here memakai titik yang disasar kamera. Jeda menghentikan simulasi, Stop memulihkan kamera editor. | Simulasi lokal meliputi gerak, lompatan dan mekanik bawaan. Simulasi klien/server, fisika penuh Roblox, debugger dan eksekusi Luau kustom memerlukan Studio resmi. |

## Cara membangun dari nol

1. Ketuk **Home → Part → Balok**. Balok pertama berukuran 4 × 1 × 2 stud. Pada pandangan awal pusatnya berada di X = 0, Y = 0,5 dan Z = 0, sehingga bagian bawahnya tepat di grid.
2. Buka **Properties → Transform**. Sesuaikan Size menjadi 32 × 1 × 32 untuk membuat lantai. Ketuk **Part → Spawn** untuk menambahkan titik mulai.
3. Pilih **Model → Snap**. Langkah awal 1 stud dan 15°. Isi 0 untuk gerakan bebas. Saat pusat balok berada di Y = 0,5, menaikkannya satu langkah menghasilkan Y = 1,5. Snap mengukur perpindahan dari posisi awal.
4. Ketuk **Multi** lalu pilih beberapa objek di viewport atau Explorer. Ubah Color, Material atau Anchor bersama, kemudian gunakan Undo untuk membatalkan satu operasi. **Lock** mencegah pemilihan langsung dari viewport. Pilih kembali objek melalui Explorer untuk melepas kunci. **Anchor** menentukan nilai Anchored saat diekspor.
5. Gunakan satu jari di area kosong untuk memutar kamera, dua jari untuk menggeser, dan cubit untuk zoom. Ketuk sumbu atau menu Perspektif untuk mengarahkan kamera. Dengan keyboard gunakan WASD, Q/E, F untuk fokus, Ctrl+D untuk duplikasi, dan F5 untuk menguji.
6. Pilih **Uji**. Gunakan **Stop** untuk kembali menyunting. Simpan cadangan .xstudio sebelum mengekspor .rbxlx. Buka hasil ekspor di Studio resmi untuk memeriksa skrip, tabrakan dan pengalaman multipemain sebelum publikasi.

## Kompatibilitas dan verifikasi

- APK Preview memakai paket `id.xstudio.editor.preview`. Instalasi lama, proyek, koneksi MCP dan kunci publikasi tetap terpisah. Pindahkan proyek lama melalui **Unduh proyek → Buka proyek** dengan format .xstudio.
- APK rilis utama memakai paket `id.xstudio.editor`. Pembaruan langsung memerlukan kunci penandatanganan rilis lama. Build Preview memakai sertifikat tersendiri. Kunci privat tidak disertakan dalam repo.
- Proyek lama dengan format yang didukung tetap bisa dibuka. Versi lama dan server MCP lama bisa menolak bentuk baru atau properti Locked. Untuk proyek tersebut gunakan server dari versi yang sama. Impor .rbxlx mengurai model menjadi Part terpisah dan dapat menghilangkan class atau properti yang belum didukung.
- Pengujian menggabungkan Node, Chromium dengan sentuhan sintetis, pemeriksaan isi APK di bawah kebijakan keamanan WebView, serta pembacaan enam file .rbxlx dengan Lune. API publikasi disimulasikan. Pengujian belum mencakup HP fisik, layanan MCP publik, Roblox Studio resmi atau publikasi Place sungguhan.

**Xstudio 1.0.0** adalah rilis Android bertanda tangan. Unduh **Xstudio.apk** untuk Android 8 atau lebih baru dengan Android System WebView terbaru dan OpenGL ES 3.

### Pindah dari versi 0.x

Rilis ini memakai paket baru `id.xstudio.android` dengan kunci rilis baru. Versi 0.x tetap terpasang dan datanya terpisah. Di aplikasi lama, pilih **File → Unduh proyek**. Buka berkas `.xstudio` itu lewat **File → Buka proyek** di versi baru. Pastikan proyek lengkap sebelum mencopot aplikasi lama. Pindahkan semua proyek yang diperlukan dan putuskan koneksi MCP lama secara terpisah.

### Yang baru

- Instalasi baru dibuka dengan **Workspace kosong**. Proyek terakhir tersimpan otomatis di perangkat.
- **Window → Source** membuka beberapa tab Luau. Cari di semua skrip, lompat ke fungsi atau event, periksa sintaks dan simpan perubahan bersama. Draf yang terputus dapat dipulihkan saat Source dibuka kembali pada proyek yang sama.
- **Console**, **Environment** dan **History** mendukung eksperimen Luau lokal. Gunakan Scratch untuk mencoba kode tanpa menambah objek. Pada Part, Run menyediakan salinan sementara `script.Parent` dan menampilkan perubahannya di Console.
- **Window → Data Viewer** menyaring dan mengurutkan objek. Ketuk nama untuk fokus, kolom Script untuk membuka kode, atau **Pilih hasil** untuk mengedit beberapa objek sekaligus.
- Cari perintah, objek, fungsi dan event dengan tombol pencarian atau Ctrl+K. Ukuran panel tersimpan di perangkat.
- **File → Riwayat proyek** menyimpan versi bernama dan hingga 12 cadangan otomatis. Simpan juga salinan `.xstudio` di luar aplikasi.

Run menjalankan kode yang kamu pilih secara lokal. Jalankan hanya kode tepercaya. Mode Test memakai mekanik bawaan. Layanan Roblox, event fisika dan uji multipemain memerlukan Roblox Studio. Pengujian mencakup 16 pengujian kode, 28 skenario antarmuka, pembacaan tujuh berkas ekspor dan [instalasi di emulator Android 15](https://github.com/BlacMagister/Xstudio/actions/runs/51703791639). Belum diuji di HP fisik.

[Lihat layar mendatar](https://github.com/BlacMagister/Xstudio/blob/v1.0.0/docs/preview/android-landscape.png) · [Lihat layar tegak](https://github.com/BlacMagister/Xstudio/blob/v1.0.0/docs/preview/android-portrait.png)

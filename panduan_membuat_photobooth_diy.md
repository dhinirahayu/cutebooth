Spesifikasi Proyek: Website Photobooth Interaktif (Referensi Funcam.id)

Dokumen ini adalah panduan spesifikasi (project spec) untuk Google Antigravity guna membangun aplikasi Photobooth Berbasis Website dengan alur lengkap mulai dari halaman utama, mode tamu/login, pengambilan foto langsung, pemilihan frame estetik, editor filter manual, pembuatan GIF/video pendek, hingga halaman hasil dengan QR Code dan tombol cetak.

Instruksi Eksekusi untuk Antigravity

Tugas Agen: Bangun aplikasi web photobooth modern dan responsif (desktop & mobile) menggunakan HTML, CSS, dan JavaScript modular (atau React + Tailwind CSS) berdasarkan seluruh spesifikasi di bawah ini. Pastikan seluruh alur berjalan mulus di sisi klien (client-side), bebas error console, dan langsung dapat dijalankan di server lokal untuk diuji di browser.

1. Alur Penggunaan (User Flow Utama)

Tampilkan navigasi tahapan (step indicator) yang jelas agar pengguna tahu posisi mereka di setiap langkah:

Beranda & Panduan Singkat: Pengguna melihat tampilan utama, penjelasan Alur Penggunaan (4 langkah ringkas dengan ikon), dan tombol Mulai Foto (bisa langsung coba sebagai Tamu atau Login dulu).

Sesi Foto Langsung: Izinkan kamera -> atur timer & mirror -> ambil 4 pose berturut-turut.

Pilih Frame: Pilih template frame estetik/lucu (2x6 strip atau 4R grid).

Edit Foto & Filter Manual: Sesuaikan filter preset, slider warna manual, dan stiker.

Edit Video / GIF & Filter: Ubah rangkaian pose menjadi animasi GIF/Video loop, atur kecepatan, dan pilih filter.

Hasil Akhir: Tampilkan hasil foto + GIF, QR Code untuk di-scan, tombol Unduh, Cetak Foto, dan Ambil Foto Lagi.

2. Sistem Login & Mode Langsung Coba (Guest Mode)

A. Bisa Langsung Dicoba (Guest Mode)

Pengunjung tidak wajib login untuk menggunakan photobooth.

Klik tombol "Mulai Sekarang" di halaman utama langsung masuk ke tahap kamera dengan seluruh fitur dasar aktif.

B. Sistem Login (Profil & Riwayat Foto)

Sediakan tombol "Masuk / Login" di navbar (gunakan autentikasi lokal berbasis localStorage / mock auth dengan email & nama, atau siap dihubungkan ke Google/Firebase Auth).

Jika sudah Login:

Navbar menampilkan Avatar & Nama Profil pengguna.

Tersedia halaman/modal Profil & Riwayat Foto (Gallery History) yang menyimpan seluruh hasil photo strip dan GIF milik pengguna secara otomatis setiap kali sesi selesai (disimpan di IndexedDB / localStorage agar tahan refresh), lengkap dengan tombol lihat ulang, unduh, atau hapus.

3. Tahap Foto Langsung (Live Camera Booth)

Akses Kamera: Gunakan navigator.mediaDevices.getUserMedia({ video: { facingMode } }) dengan tombol switch camera (kamera depan/belakang untuk HP).

Mode Mirror: Toggle cermin (transform: scaleX(-1)) aktif secara default untuk kamera depan dan diterapkan juga saat menggambar ke <canvas>.

Kontrol Sesi:

Pilihan jumlah pose: 3 Foto atau 4 Foto (default: 4 foto).

Pilihan Countdown Timer: 3 detik, 5 detik, atau 10 detik.

Efek Pengambilan Gambar:

Tampilkan angka hitung mundur besar di tengah layar.

Berikan efek Screen Flash (layar berkedip putih sesaat) dan suara shutter (Web Audio API / file audio) saat jepretan diambil.

Pratinjau & Retake:

Tampilkan thumbnail 4 foto yang sudah diambil di samping/bawah kamera.

Sediakan tombol Retake pada masing-masing slot foto jika pengguna ingin mengulang pose tertentu tanpa mengulang dari awal.

4. Tahap Pilih Frame (Estetik & Lucu)

Gunakan HTML5 <canvas> (600 × 1800 px untuk strip 2x6 atau 1200 × 1800 px untuk 4R) untuk menumpuk foto di bawah frame PNG/SVG transparan:

Kategori & Koleksi Frame Bawaan:

Snap Receipt (Viral): Gaya struk kasir estetik dengan teks monospace, garis putus-putus, dan barcode di bawah.

Coquette Ribbon: Pink pastel dengan hiasan pita satin, mutiara, dan renda lembut.

Y2K Cyber Chrome: Bingkai jendela retro OS pastel, tombol [ - ] [ □ ] [ × ], dan stiker bintang sparkles.

The Daily Snap (Newspaper): Gaya koran vintage editorial dengan masthead tegas dan badge merah.

Korean Minimalist: Polos estetik (Pilihan warna: Putih, Hitam, Sage Green, Butter Yellow) + timestamp tanggal otomatis.

Kustomisasi Cepat: Sediakan color picker untuk mengubah warna dasar frame minimalis, serta opsi Upload Frame PNG Sendiri (overlay transparan).

5. Tahap Atur Filter Manual & Edit Foto

Berikan panel kontrol interaktif yang langsung memperbarui pratinjau <canvas> secara real-time:

Preset Filter Cepat:

Original, Soft Glow (Beauty), B&W High Contrast, Vintage Warm 90s, Cool Y2K.

Atur Filter Manual (Sliders):

Brightness (0% – 200%, default 100%)

Contrast (0% – 200%, default 100%)

Saturation (0% – 200%, default 100%)

Warmth / Sepia (0% – 100%, default 0%)

Soft Blur / Glow (0px – 5px, default 0px)

Tombol Reset Filter untuk mengembalikan semua slider ke nilai awal.

Dekorasi Tambahan:

Tambah stiker lucu (klik untuk tempel / drag-and-drop di atas strip foto) dan input teks catatan kecil di bagian bawah frame.

6. Tahap Edit Video / GIF & Edit Filter

Setelah foto selesai, pengguna masuk ke tahap pembuatan animasi dari rangkaian 3–4 pose tersebut:

Pembuatan GIF / Video Loop:

Gunakan library client-side seperti gif.js (untuk ekspor .gif) atau canvas.captureStream() + MediaRecorder (untuk ekspor .webm/.mp4).

Kontrol Edit Video / GIF:

Kecepatan Animasi (Speed / Delay): Lambat (800ms), Normal (450ms), Cepat (250ms).

Mode Putar: Normal Loop (1-2-3-4-1-2...) atau Boomerang (1-2-3-4-3-2-1).

Filter Khusus Video/GIF: Pilihan preset filter warna dan slider Brightness/Contrast yang diterapkan ke setiap frame animasi secara live.

Toggle Bingkai: Opsi menampilkan animasi polos atau dibingkai teks/tanggal di pojok video.

7. Tahap Terakhir: Hasil Foto, QR Code, Cetak & Ambil Lagi

Halaman final menampilkan hasil karya pengguna dengan aksi lengkap:

Pratinjau Hasil Akhir: Tab/tampilan berdampingan untuk Photo Strip (PNG) dan Video/GIF Animasi.

QR Code untuk Di-scan:

Gunakan library qrcode.js / qrcode untuk menampilkan QR Code di layar.

Catatan Implementasi: Jika berjalan di server lokal/backend, QR mengarah ke URL unduhan unik sesi tersebut; jika murni client-side tanpa backend, sediakan tombol "Buat Link / QR" (atau tampilkan QR yang mengarah ke URL halaman unduhan/cloud upload opsional seperti Cloudinary/Supabase Storage jika dikonfigurasi, dengan pesan informatif saat mode offline).

Tombol Unduh Instan:

Download Foto (PNG) resolusi tinggi.

Download Video / GIF.

Tombol Cetak Foto (Print):

Memicu window.print() dengan aturan CSS @media print khusus yang menyembunyikan seluruh UI website dan hanya mencetak gambar Photo Strip dengan ukuran presisi (2×6 inci atau 4×6 inci).

Tombol Ambil Foto Lagi:

Mengosongkan sesi sementara dan mengarahkan pengguna kembali ke Tahap Kamera untuk sesi baru (otomatis menyimpan hasil sebelumnya ke Riwayat Foto jika pengguna sedang Login).

Checklist Verifikasi Antigravity

[ ] Seluruh 7 tahap alur dapat dilalui tanpa error dari awal hingga akhir.

[ ] Mode Tamu (tanpa login) berfungsi penuh, dan Mode Login menyimpan profil + riwayat foto di penyimpanan browser.

[ ] Slider filter manual (Brightness, Contrast, Saturation, Warmth) mengubah hasil <canvas> dan hasil unduhan PNG secara akurat.

[ ] Animasi GIF/Video dan kontrol kecepatannya berjalan mulus di pratinjau maupun saat diunduh.

[ ] QR Code ter-render jelas dan tampilan @media print hanya mencetak hasil foto.

[ ] Responsif di ukuran layar HP (portrait) dan desktop/laptop.
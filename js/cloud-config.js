/**
 * Konfigurasi Penyimpanan Cloud Publik untuk QR Code CuteBooth
 * Isi salah satu layanan gratis di bawah agar hasil foto & GIF otomatis terunggah
 * dan dapat dibuka/diunduh langsung saat QR Code di-scan dari HP lain.
 *
 * Opsi 1 (Direkomendasikan): Cloudinary Unsigned Upload
 * - Buat akun gratis di https://cloudinary.com
 * - Buka Settings -> Upload -> Upload presets -> Add upload preset (Signing Mode: Unsigned)
 * - Isi CLOUDINARY_CLOUD_NAME dan CLOUDINARY_UPLOAD_PRESET di bawah.
 *
 * Opsi 2: Supabase Storage (Bucket Publik)
 * - Buat project di https://supabase.com -> Storage -> New Bucket (centang Public bucket)
 * - Izinkan INSERT anon pada bucket tersebut, lalu isi SUPABASE_URL & SUPABASE_ANON_KEY.
 */
window.CUTEBOOTH_CLOUD_CONFIG = {
  // Opsi 1: Cloudinary
  CLOUDINARY_CLOUD_NAME: '',
  CLOUDINARY_UPLOAD_PRESET: '',

  // Opsi 2: Supabase Storage (opsional jika tidak memakai Cloudinary)
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  SUPABASE_BUCKET: 'cutebooth-photos',
};


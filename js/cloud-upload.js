/**
 * CuteBooth Cloud Uploader (Cloudinary Unsigned & Supabase Public Bucket)
 * Uploads PNG strip and optional GIF blob cleanly without throwing uncaught errors.
 */
window.CloudUpload = (() => {
  'use strict';

  function getConfig() {
    const cfg = window.CUTEBOOTH_CLOUD_CONFIG || {};
    return {
      cloudinaryName: String(cfg.CLOUDINARY_CLOUD_NAME || '').trim(),
      cloudinaryPreset: String(cfg.CLOUDINARY_UPLOAD_PRESET || '').trim(),
      supabaseUrl: String(cfg.SUPABASE_URL || '').trim().replace(/\/+$/, ''),
      supabaseKey: String(cfg.SUPABASE_ANON_KEY || '').trim(),
      supabaseBucket: String(cfg.SUPABASE_BUCKET || 'cutebooth-photos').trim(),
    };
  }

  function hasConfiguredProvider() {
    const c = getConfig();
    const hasCloudinary = Boolean(c.cloudinaryName && c.cloudinaryPreset);
    const hasSupabase = Boolean(c.supabaseUrl && c.supabaseKey && c.supabaseBucket);
    return hasCloudinary || hasSupabase;
  }

  async function dataUrlToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return res.blob();
  }

  async function uploadToCloudinary(blob, filename) {
    const { cloudinaryName, cloudinaryPreset } = getConfig();
    const form = new FormData();
    form.append('file', blob, filename);
    form.append('upload_preset', cloudinaryPreset);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryName)}/image/upload`;
    const res = await fetch(endpoint, { method: 'POST', body: form });
    if (!res.ok) {
      throw new Error(`Cloudinary HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!json.secure_url && !json.url) {
      throw new Error('Cloudinary response missing URL');
    }
    return json.secure_url || json.url;
  }

  async function uploadToSupabase(blob, filename, contentType) {
    const { supabaseUrl, supabaseKey, supabaseBucket } = getConfig();
    const objectPath = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${filename}`;
    const endpoint = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(supabaseBucket)}/${objectPath}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: blob,
    });
    if (!res.ok) {
      throw new Error(`Supabase HTTP ${res.status}`);
    }
    return `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(supabaseBucket)}/${objectPath}`;
  }

  async function uploadBlob(blob, filename, contentType) {
    const cfg = getConfig();
    if (cfg.cloudinaryName && cfg.cloudinaryPreset) {
      return uploadToCloudinary(blob, filename);
    }
    if (cfg.supabaseUrl && cfg.supabaseKey && cfg.supabaseBucket) {
      return uploadToSupabase(blob, filename, contentType);
    }
    throw new Error('Cloud storage not configured');
  }

  /**
   * Uploads PNG strip and optional GIF blob.
   * Never throws; returns structured status object.
   */
  async function uploadOutputs({ stripDataUrl, gifBlob, sessionId }) {
    if (!hasConfiguredProvider()) {
      return {
        configured: false,
        ok: false,
        pngUrl: null,
        gifUrl: null,
        message: 'Atur Cloudinary/Supabase agar QR bisa di-scan dari HP lain.',
      };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        configured: true,
        ok: false,
        pngUrl: null,
        gifUrl: null,
        message: 'Perangkat sedang offline. Atur koneksi internet atau cek konfigurasi Cloudinary/Supabase.',
      };
    }

    try {
      const id = sessionId || Date.now().toString(36);
      const pngBlob = await dataUrlToBlob(stripDataUrl);
      const tasks = [uploadBlob(pngBlob, `cutebooth-${id}.png`, 'image/png')];
      if (gifBlob) {
        tasks.push(
          uploadBlob(gifBlob, `cutebooth-${id}.gif`, 'image/gif').catch(() => null)
        );
      }

      const [pngUrl, gifUrl] = await Promise.all(tasks);
      return {
        configured: true,
        ok: true,
        pngUrl,
        gifUrl: gifUrl || null,
        message: 'Scan QR Code dari kamera HP untuk membuka halaman unduhan CuteBooth.',
      };
    } catch (_) {
      return {
        configured: true,
        ok: false,
        pngUrl: null,
        gifUrl: null,
        message: 'Upload cloud gagal atau offline. Atur Cloudinary/Supabase agar QR bisa di-scan dari HP lain.',
      };
    }
  }

  return {
    hasConfiguredProvider,
    uploadOutputs,
  };
})();


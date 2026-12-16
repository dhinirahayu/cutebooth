/**
 * Dini's Y2K Photobooth — Client-side WebRTC + HTML5 Canvas 2x6 Strip Studio
 */

(() => {
  'use strict';

  // --- Constants & Configuration ---
  const STRIP_WIDTH = 600;
  const STRIP_HEIGHT = 1800;

  // Uniform 4-slot coordinates matching all 600x1800 SVG frame cutouts
  const PHOTO_SLOTS = [
    { x: 42, y: 84, w: 516, h: 352 },
    { x: 42, y: 464, w: 516, h: 352 },
    { x: 42, y: 844, w: 516, h: 352 },
    { x: 42, y: 1224, w: 516, h: 352 },
  ];

  const FILTERS = {
    original: {
      label: 'Original',
      css: 'none',
    },
    'soft-glow': {
      label: 'Soft Glow',
      css: 'brightness(1.09) contrast(0.95) saturate(1.12) sepia(0.08)',
    },
    'bw-contrast': {
      label: 'B&W High Contrast',
      css: 'grayscale(1) contrast(1.38) brightness(1.04)',
    },
    'vintage-warm': {
      label: 'Vintage Warm',
      css: 'sepia(0.34) saturate(1.26) contrast(1.06) brightness(0.98) hue-rotate(-6deg)',
    },
  };

  const FRAMES = {
    coquette: {
      label: 'Coquette Ribbon',
      src: 'assets/frames/coquette-ribbon.svg',
      slotRadius: 14,
      placeholderBg: '#FFEBF1',
      dateColor: '#C93B6B',
      dateFont: 'italic 18px Georgia, "Times New Roman", serif',
      dateY: 1732,
    },
    y2k: {
      label: 'Y2K Pixel Kawaii',
      src: 'assets/frames/y2k-pixel-kawaii.svg',
      slotRadius: 12,
      placeholderBg: '#E6FAFC',
      dateColor: '#4D3B6B',
      dateFont: 'bold 16px "Courier New", monospace',
      dateY: 1742,
    },
    korean: {
      label: 'Korean Minimalist',
      src: 'assets/frames/korean-minimalist.svg',
      creamSrc: 'assets/frames/korean-minimalist-cream.svg',
      slotRadius: 4,
      placeholderBg: '#E8EEE4',
      dateColor: '#2E3A2C',
      creamDateColor: '#463E34',
      dateFont: '600 18px "Trebuchet MS", Arial, sans-serif',
      dateY: 1742,
    },
    film: {
      label: 'Vintage Film Roll',
      src: 'assets/frames/vintage-film-roll.svg',
      slotRadius: 4,
      placeholderBg: '#262626',
      dateColor: '#FF8C42',
      dateFont: 'bold 17px "Courier New", monospace',
      dateY: 1731,
    },
  };

  // --- Application State ---
  const state = {
    stream: null,
    cameraReady: false,
    demoMode: false,
    demoRafId: null,
    mirrored: true,
    timerSeconds: 3,
    filter: 'original',
    frame: 'coquette',
    koreanTone: 'sage',
    showDate: true,
    soundEnabled: true,
    isCapturing: false,
    photos: [null, null, null, null], // HTMLCanvasElement per slot
    frameImages: {}, // Preloaded SVG Image cache
  };

  // --- DOM Elements ---
  const dom = {
    flashOverlay: document.getElementById('flashOverlay'),
    topbarClock: document.getElementById('topbarClock'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    soundIcon: document.getElementById('soundIcon'),
    soundLabel: document.getElementById('soundLabel'),

    cameraVideo: document.getElementById('cameraVideo'),
    demoVideoCanvas: document.getElementById('demoVideoCanvas'),
    cameraPrompt: document.getElementById('cameraPrompt'),
    promptTitle: document.getElementById('promptTitle'),
    promptDesc: document.getElementById('promptDesc'),
    enableCameraBtn: document.getElementById('enableCameraBtn'),
    demoModeBtn: document.getElementById('demoModeBtn'),

    vfRec: document.getElementById('vfRec'),
    vfFilterTag: document.getElementById('vfFilterTag'),
    countdownOverlay: document.getElementById('countdownOverlay'),
    countdownNumber: document.getElementById('countdownNumber'),
    countdownSub: document.getElementById('countdownSub'),

    shotProgress: document.getElementById('shotProgress'),
    statusBadge: document.getElementById('statusBadge'),
    mirrorToggleBtn: document.getElementById('mirrorToggleBtn'),
    startBoothBtn: document.getElementById('startBoothBtn'),
    startBoothLabel: document.getElementById('startBoothLabel'),
    retakeAllBtn: document.getElementById('retakeAllBtn'),
    thumbsGrid: document.getElementById('thumbsGrid'),

    koreanToneWrap: document.getElementById('koreanToneWrap'),
    showDateCheckbox: document.getElementById('showDateCheckbox'),
    stripCanvas: document.getElementById('stripCanvas'),
    downloadBtn: document.getElementById('downloadBtn'),
    downloadHint: document.getElementById('downloadHint'),
  };

  const stripCtx = dom.stripCanvas.getContext('2d');
  let audioCtx = null;

  // --- Date & Clock Helpers ---
  function getFormattedDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
  }

  function updateClock() {
    if (dom.topbarClock) {
      dom.topbarClock.textContent = getFormattedDate();
    }
  }

  // --- Sound Effects (Web Audio API) ---
  function ensureAudioContext() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playBeep(freq = 880, duration = 0.09) {
    if (!state.soundEnabled) return;
    try {
      ensureAudioContext();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors when blocked by autoplay policy
    }
  }

  function playShutterSound() {
    if (!state.soundEnabled) return;
    try {
      ensureAudioContext();
      if (!audioCtx) return;
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.09);
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        const env = Math.pow(1 - i / bufferSize, 2.5);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;

      noise.connect(filter);
      filter.connect(audioCtx.destination);
      noise.start();
    } catch (_) {
      // Ignore audio errors
    }
  }

  // --- Screen Flash ---
  function triggerFlash() {
    dom.flashOverlay.classList.remove('active');
    // Force reflow so rapid shots retrigger the CSS animation
    void dom.flashOverlay.offsetWidth;
    dom.flashOverlay.classList.add('active');
  }

  // --- Preload Frame Assets ---
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  async function preloadFrames() {
    const entries = [
      ['coquette', FRAMES.coquette.src],
      ['y2k', FRAMES.y2k.src],
      ['korean-sage', FRAMES.korean.src],
      ['korean-cream', FRAMES.korean.creamSrc],
      ['film', FRAMES.film.src],
    ];
    await Promise.all(
      entries.map(async ([key, src]) => {
        try {
          state.frameImages[key] = await loadImage(src);
        } catch (err) {
          console.warn(`Gagal memuat aset frame ${key}:`, err);
        }
      })
    );
    renderStripCanvas();
  }

  // --- WebRTC Camera & Demo Fallback ---
  async function startCamera() {
    stopDemoCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError('Browser tidak mendukung akses kamera WebRTC. Gunakan Mode Demo atau browser modern (HTTPS/localhost).');
      return;
    }

    try {
      dom.enableCameraBtn.disabled = true;
      dom.enableCameraBtn.textContent = 'Menghubungkan kamera...';

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      state.stream = stream;
      state.cameraReady = true;
      state.demoMode = false;

      dom.cameraVideo.srcObject = stream;
      dom.cameraVideo.classList.remove('hidden');
      dom.demoVideoCanvas.classList.add('hidden');
      await dom.cameraVideo.play().catch(() => {});

      dom.cameraPrompt.classList.add('hidden');
      dom.vfRec.textContent = '● LIVE';
      updateStatusBadge('Kamera aktif! Pilih filter & klik Mulai Foto ✨');
    } catch (err) {
      const msg =
        err && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Izinkan akses kamera di browser atau gunakan Mode Demo.'
          : 'Kamera tidak ditemukan atau sedang dipakai aplikasi lain. Kamu tetap bisa mencoba Mode Demo!';
      showCameraError(msg);
    } finally {
      dom.enableCameraBtn.disabled = false;
      dom.enableCameraBtn.textContent = 'Aktifkan Kamera';
    }
  }

  function showCameraError(message) {
    state.cameraReady = false;
    dom.cameraPrompt.classList.remove('hidden');
    dom.promptTitle.textContent = 'Kamera Belum Tersedia';
    dom.promptDesc.textContent = message;
  }

  function startDemoCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    state.demoMode = true;
    state.cameraReady = true;

    dom.cameraVideo.classList.add('hidden');
    dom.demoVideoCanvas.classList.remove('hidden');
    dom.cameraPrompt.classList.add('hidden');
    dom.vfRec.textContent = '● DEMO';
    updateStatusBadge('Mode Demo aktif! Klik Mulai Foto untuk uji coba ✨');

    const ctx = dom.demoVideoCanvas.getContext('2d');
    const w = dom.demoVideoCanvas.width;
    const h = dom.demoVideoCanvas.height;

    function drawDemoFrame(ts) {
      if (!state.demoMode) return;
      const t = ts * 0.0015;

      // Pastel gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#ffd9ec');
      grad.addColorStop(0.5, '#e6dcff');
      grad.addColorStop(1, '#c7f2ff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft floating bokeh circles
      for (let i = 0; i < 6; i += 1) {
        const bx = (w * (i + 0.5)) / 6 + Math.sin(t + i) * 24;
        const by = h * 0.25 + Math.cos(t * 1.2 + i * 1.3) * 40 + (i % 2) * 180;
        ctx.beginPath();
        ctx.arc(bx, by, 26 + (i % 3) * 10, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.fill();
      }

      // Cute animated booth character
      const bobY = Math.sin(t * 2) * 8;
      const cx = w / 2;
      const cy = h / 2 + 12 + bobY;

      // Shoulders / pastel cardigan
      ctx.fillStyle = '#ff9ec4';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 135, 118, 86, 0, Math.PI, 0, false);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#5b4372';
      ctx.stroke();

      // Head
      ctx.fillStyle = '#ffe7d6';
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute blush
      ctx.fillStyle = 'rgba(255, 125, 168, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx - 42, cy + 6, 16, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 42, cy + 6, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes (blink periodically)
      const blinking = Math.sin(t * 1.4) > 0.96;
      ctx.strokeStyle = '#3c2a4d';
      ctx.fillStyle = '#3c2a4d';
      if (blinking) {
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 38, cy - 14);
        ctx.lineTo(cx - 18, cy - 14);
        ctx.moveTo(cx + 18, cy - 14);
        ctx.lineTo(cx + 38, cy - 14);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - 28, cy - 16, 7.5, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy - 16, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 30, cy - 19, 2.6, 0, Math.PI * 2);
        ctx.arc(cx + 26, cy - 19, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Happy smile
      ctx.strokeStyle = '#3c2a4d';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Cute bow on head
      ctx.fillStyle = '#ff6fa8';
      ctx.beginPath();
      ctx.ellipse(cx - 20, cy - 92, 20, 12, -0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 20, cy - 92, 20, 12, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - 90, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Demo label
      ctx.fillStyle = 'rgba(91, 67, 114, 0.72)';
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEMO POSE PREVIEW ✿', cx, h - 24);

      state.demoRafId = requestAnimationFrame(drawDemoFrame);
    }

    state.demoRafId = requestAnimationFrame(drawDemoFrame);
  }

  function stopDemoCamera() {
    state.demoMode = false;
    if (state.demoRafId) {
      cancelAnimationFrame(state.demoRafId);
      state.demoRafId = null;
    }
  }

  // --- Mirror & Live Filter ---
  function applyLivePreviewStyles() {
    const filterCss = FILTERS[state.filter].css;
    dom.cameraVideo.style.filter = filterCss;
    dom.demoVideoCanvas.style.filter = filterCss;
    dom.vfFilterTag.textContent = FILTERS[state.filter].label;

    dom.cameraVideo.classList.toggle('mirrored', state.mirrored);
    dom.demoVideoCanvas.classList.toggle('mirrored', state.mirrored);

    dom.mirrorToggleBtn.classList.toggle('active', state.mirrored);
    dom.mirrorToggleBtn.setAttribute('aria-pressed', String(state.mirrored));
    dom.mirrorToggleBtn.textContent = state.mirrored ? 'Mirror ON' : 'Mirror OFF';
  }

  // --- Capture Single Frame with Mirror + Filter Applied ---
  function supportsCanvasFilter() {
    const testCtx = document.createElement('canvas').getContext('2d');
    return typeof testCtx.filter !== 'undefined';
  }

  function applyPixelFilterFallback(ctx, width, height, filterName) {
    if (filterName === 'original') return;
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      if (filterName === 'bw-contrast') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const contrasted = (lum - 128) * 1.38 + 128 + 6;
        const v = Math.max(0, Math.min(255, contrasted));
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
      } else if (filterName === 'soft-glow') {
        r = Math.min(255, r * 1.09 + 10);
        g = Math.min(255, g * 1.07 + 6);
        b = Math.min(255, b * 1.05 + 4);
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
      } else if (filterName === 'vintage-warm') {
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        d[i] = Math.min(255, r * 0.66 + sr * 0.34 + 6);
        d[i + 1] = Math.min(255, g * 0.66 + sg * 0.34);
        d[i + 2] = Math.min(255, b * 0.66 + sb * 0.34 - 4);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function captureCurrentFrame() {
    const source = state.demoMode ? dom.demoVideoCanvas : dom.cameraVideo;
    const srcW = state.demoMode ? source.width : source.videoWidth || 640;
    const srcH = state.demoMode ? source.height : source.videoHeight || 480;

    const shotCanvas = document.createElement('canvas');
    shotCanvas.width = srcW;
    shotCanvas.height = srcH;
    const ctx = shotCanvas.getContext('2d');

    ctx.save();
    if (state.mirrored) {
      ctx.translate(srcW, 0);
      ctx.scale(-1, 1);
    }

    const canCssFilter = supportsCanvasFilter();
    if (canCssFilter) {
      ctx.filter = FILTERS[state.filter].css;
    }

    ctx.drawImage(source, 0, 0, srcW, srcH);
    ctx.restore();

    if (!canCssFilter) {
      applyPixelFilterFallback(ctx, srcW, srcH, state.filter);
    }

    // Subtle aesthetic post-processing for Soft Glow & Vintage Warm
    if (state.filter === 'soft-glow') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glow = ctx.createRadialGradient(
        srcW * 0.5,
        srcH * 0.45,
        srcW * 0.1,
        srcW * 0.5,
        srcH * 0.5,
        srcW * 0.7
      );
      glow.addColorStop(0, 'rgba(255, 224, 214, 0.18)');
      glow.addColorStop(1, 'rgba(255, 236, 220, 0.04)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, srcW, srcH);
      ctx.restore();
    } else if (state.filter === 'vintage-warm') {
      ctx.save();
      const vig = ctx.createRadialGradient(
        srcW * 0.5,
        srcH * 0.5,
        srcW * 0.3,
        srcW * 0.5,
        srcH * 0.5,
        srcW * 0.72
      );
      vig.addColorStop(0, 'rgba(255, 214, 153, 0.04)');
      vig.addColorStop(1, 'rgba(65, 36, 15, 0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, srcW, srcH);
      ctx.restore();
    }

    return shotCanvas;
  }

  // --- Countdown & Automated 4-Shot Session ---
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runCountdown(seconds, labelText) {
    dom.countdownOverlay.classList.remove('hidden');
    dom.countdownSub.textContent = labelText;

    for (let s = seconds; s >= 1; s -= 1) {
      dom.countdownNumber.textContent = String(s);
      // Retrigger pop animation
      dom.countdownNumber.style.animation = 'none';
      void dom.countdownNumber.offsetWidth;
      dom.countdownNumber.style.animation = '';

      playBeep(s === 1 ? 1046 : 784, 0.09);
      await sleep(1000);
    }

    dom.countdownOverlay.classList.add('hidden');
  }

  function updateStatusBadge(text) {
    dom.statusBadge.textContent = text;
  }

  function updateProgressUI(activeSlot = -1) {
    const dots = dom.shotProgress.querySelectorAll('.shot-dot');
    dots.forEach((dot, idx) => {
      dot.classList.toggle('done', Boolean(state.photos[idx]));
      dot.classList.toggle('active', idx === activeSlot);
    });

    const cards = dom.thumbsGrid.querySelectorAll('.thumb-card');
    cards.forEach((card, idx) => {
      const preview = card.querySelector('.thumb-preview');
      const retakeBtn = card.querySelector('.thumb-retake-btn');
      const photo = state.photos[idx];

      preview.innerHTML = '';
      if (photo) {
        const img = document.createElement('img');
        img.src = photo.toDataURL('image/png');
        img.alt = `Pose ${idx + 1}`;
        preview.appendChild(img);
      } else {
        const span = document.createElement('span');
        span.className = 'thumb-placeholder';
        span.textContent = `Pose ${idx + 1}`;
        preview.appendChild(span);
      }
      retakeBtn.disabled = state.isCapturing || !photo;
    });

    const capturedCount = state.photos.filter(Boolean).length;
    const allDone = capturedCount === 4;

    dom.retakeAllBtn.disabled = state.isCapturing || capturedCount === 0;
    dom.downloadBtn.disabled = !allDone || state.isCapturing;
    dom.startBoothBtn.disabled = state.isCapturing;

    if (allDone) {
      dom.downloadHint.textContent = '4 foto lengkap! Pilih tema frame favorit lalu klik Download PNG.';
      dom.startBoothLabel.textContent = 'Foto Ulang (4 Pose)';
    } else {
      dom.downloadHint.textContent = `Tersimpan ${capturedCount}/4 foto. Ambil semua 4 foto untuk Download PNG HD.`;
      dom.startBoothLabel.textContent = 'Mulai Foto (4 Pose)';
    }
  }

  async function ensureCameraReadyOrPrompt() {
    if (state.cameraReady) return true;
    await startCamera();
    return state.cameraReady;
  }

  async function captureSlot(slotIndex, labelText) {
    updateProgressUI(slotIndex);
    updateStatusBadge(`Bersiap untuk ${labelText}...`);

    await runCountdown(state.timerSeconds, labelText);

    triggerFlash();
    playShutterSound();

    state.photos[slotIndex] = captureCurrentFrame();
    updateProgressUI(-1);
    renderStripCanvas();
  }

  async function startFourShotSequence() {
    if (state.isCapturing) return;
    const ready = await ensureCameraReadyOrPrompt();
    if (!ready) return;

    ensureAudioContext();
    state.isCapturing = true;

    // Reset if all 4 already captured so user starts a fresh strip
    if (state.photos.every(Boolean)) {
      state.photos = [null, null, null, null];
      renderStripCanvas();
    }

    updateProgressUI();

    try {
      for (let i = 0; i < 4; i += 1) {
        if (state.photos[i]) continue;
        await captureSlot(i, `Pose ${i + 1} / 4`);
        if (i < 3) {
          updateStatusBadge(`Pose ${i + 1} oke! Lanjut ke Pose ${i + 2}...`);
          await sleep(800);
        }
      }
      updateStatusBadge('Yeay! 4 foto selesai — pilih frame & unduh strip kamu ✨');
    } finally {
      state.isCapturing = false;
      updateProgressUI(-1);
    }
  }

  async function retakeSingleSlot(slotIndex) {
    if (state.isCapturing) return;
    const ready = await ensureCameraReadyOrPrompt();
    if (!ready) return;

    ensureAudioContext();
    state.isCapturing = true;
    updateProgressUI(slotIndex);

    try {
      await captureSlot(slotIndex, `Retake Pose ${slotIndex + 1} / 4`);
      updateStatusBadge(`Pose ${slotIndex + 1} berhasil diulang! ✨`);
    } finally {
      state.isCapturing = false;
      updateProgressUI(-1);
    }
  }

  function retakeAll() {
    if (state.isCapturing) return;
    state.photos = [null, null, null, null];
    updateProgressUI(-1);
    renderStripCanvas();
    updateStatusBadge('Semua foto dikosongkan. Siap memotret 4 pose baru ✨');
  }

  // --- HTML5 Canvas 2x6 Strip Composition ---
  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    const srcW = img.width;
    const srcH = img.height;
    const targetRatio = w / h;
    const srcRatio = srcW / srcH;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcRatio > targetRatio) {
      sw = srcH * targetRatio;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / targetRatio;
      sy = (srcH - sh) / 2;
    }

    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function getActiveFrameImage() {
    if (state.frame === 'korean') {
      const key = state.koreanTone === 'cream' ? 'korean-cream' : 'korean-sage';
      return state.frameImages[key];
    }
    return state.frameImages[state.frame];
  }

  function renderStripCanvas() {
    const frameMeta = FRAMES[state.frame];
    stripCtx.clearRect(0, 0, STRIP_WIDTH, STRIP_HEIGHT);

    // Layer 1: Clean base + 4 center-cropped photos inside slot bounds
    stripCtx.fillStyle = state.frame === 'film' ? '#181818' : '#FFFFFF';
    stripCtx.fillRect(0, 0, STRIP_WIDTH, STRIP_HEIGHT);

    PHOTO_SLOTS.forEach((slot, idx) => {
      stripCtx.save();
      drawRoundedRectPath(stripCtx, slot.x, slot.y, slot.w, slot.h, frameMeta.slotRadius);
      stripCtx.clip();

      const photo = state.photos[idx];
      if (photo) {
        drawImageCover(stripCtx, photo, slot.x, slot.y, slot.w, slot.h);
      } else {
        stripCtx.fillStyle = frameMeta.placeholderBg;
        stripCtx.fillRect(slot.x, slot.y, slot.w, slot.h);

        stripCtx.fillStyle = state.frame === 'film' ? '#FF8C42' : '#8A739E';
        stripCtx.font = 'bold 26px "Trebuchet MS", sans-serif';
        stripCtx.textAlign = 'center';
        stripCtx.textBaseline = 'middle';
        stripCtx.fillText(`POSE ${idx + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
      }
      stripCtx.restore();
    });

    // Layer 2: Transparent SVG Frame Asset
    const frameImg = getActiveFrameImage();
    if (frameImg) {
      stripCtx.drawImage(frameImg, 0, 0, STRIP_WIDTH, STRIP_HEIGHT);
    }

    // Layer 3: Dynamic Timestamp Overlay
    if (state.showDate) {
      stripCtx.save();
      const color =
        state.frame === 'korean' && state.koreanTone === 'cream'
          ? frameMeta.creamDateColor
          : frameMeta.dateColor;
      stripCtx.fillStyle = color;
      stripCtx.font = frameMeta.dateFont;
      stripCtx.textAlign = 'center';
      stripCtx.textBaseline = 'middle';
      stripCtx.fillText(getFormattedDate(), STRIP_WIDTH / 2, frameMeta.dateY);
      stripCtx.restore();
    }
  }

  function downloadStripPng() {
    if (!state.photos.every(Boolean)) return;
    renderStripCanvas();
    const dataUrl = dom.stripCanvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    const stamp = getFormattedDate().replace(/\./g, '-');
    link.download = `photobooth-2x6-${state.frame}-${stamp}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    updateStatusBadge('Strip 2×6 HD berhasil diunduh! 💖');
  }

  // --- Event Binding ---
  function bindEvents() {
    dom.enableCameraBtn.addEventListener('click', startCamera);
    dom.demoModeBtn.addEventListener('click', startDemoCamera);

    dom.soundToggleBtn.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      dom.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
      dom.soundLabel.textContent = state.soundEnabled ? 'Sound ON' : 'Sound OFF';
    });

    // Timer selection (3s / 5s / 10s)
    document.querySelectorAll('.seg-btn[data-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isCapturing) return;
        state.timerSeconds = Number(btn.dataset.timer);
        document.querySelectorAll('.seg-btn[data-timer]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    // Mirror toggle
    dom.mirrorToggleBtn.addEventListener('click', () => {
      if (state.isCapturing) return;
      state.mirrored = !state.mirrored;
      applyLivePreviewStyles();
    });

    // Real-time filter buttons
    document.querySelectorAll('.filter-btn[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isCapturing) return;
        state.filter = btn.dataset.filter;
        document.querySelectorAll('.filter-btn[data-filter]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        applyLivePreviewStyles();
      });
    });

    // Primary capture & retake all
    dom.startBoothBtn.addEventListener('click', startFourShotSequence);
    dom.retakeAllBtn.addEventListener('click', retakeAll);

    // Individual slot retake buttons
    dom.thumbsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.thumb-retake-btn');
      if (!btn || btn.disabled) return;
      const slot = Number(btn.dataset.retakeSlot);
      if (!Number.isNaN(slot)) {
        retakeSingleSlot(slot);
      }
    });

    // Frame theme picker
    document.querySelectorAll('.frame-card[data-frame]').forEach((card) => {
      card.addEventListener('click', () => {
        state.frame = card.dataset.frame;
        document.querySelectorAll('.frame-card[data-frame]').forEach((c) => {
          c.classList.toggle('active', c === card);
        });
        dom.koreanToneWrap.classList.toggle('hidden', state.frame !== 'korean');
        renderStripCanvas();
      });
    });

    // Korean minimalist background tone
    document.querySelectorAll('.tone-dot[data-tone]').forEach((dot) => {
      dot.addEventListener('click', () => {
        state.koreanTone = dot.dataset.tone;
        document.querySelectorAll('.tone-dot[data-tone]').forEach((d) => {
          d.classList.toggle('active', d === dot);
        });
        renderStripCanvas();
      });
    });

    // Timestamp toggle
    dom.showDateCheckbox.addEventListener('change', () => {
      state.showDate = dom.showDateCheckbox.checked;
      renderStripCanvas();
    });

    // High-res PNG download
    dom.downloadBtn.addEventListener('click', downloadStripPng);
  }

  // --- Init ---
  function init() {
    updateClock();
    bindEvents();
    applyLivePreviewStyles();
    updateProgressUI(-1);
    preloadFrames();
    // Try connecting WebRTC camera automatically if available & permitted;
    // otherwise keep friendly prompt open with one-click Camera / Demo Mode.
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      startCamera();
    }
  }

  init();
})();


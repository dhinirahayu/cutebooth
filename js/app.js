/**
 * DiniBooth Interactive Photobooth — Complete 6-Stage Client-Side Application
 * Supports Guest & Local Auth, IndexedDB History, WebRTC Camera + Demo Mode,
 * 5 Built-in Frames (4 PNG + Korean Minimalist) + Custom PNG Upload,
 * Manual Filter Sliders, Drag-and-Drop Stickers, GIF89a + WebM Export, QR Code & Print.
 */
(() => {
  'use strict';

  // --- Geometry Constants ---
  const DIMENSIONS = {
    strip2x6: { w: 600, h: 1800 },
    grid4r: { w: 1200, h: 1800 },
  };

  // Exact cutout slots of the 4 PNG frames in assets/frames/ (after green-edge cleanup)
  const PNG_SLOTS_2X6 = [
    { x: 52, y: 181, w: 499, h: 338 },
    { x: 52, y: 561, w: 499, h: 338 },
    { x: 52, y: 941, w: 499, h: 338 },
    { x: 52, y: 1321, w: 499, h: 338 },
  ];

  // Exact cutout slots of the SVG frames in assets/frames/
  const SVG_SLOTS_2X6 = [
    { x: 42, y: 84, w: 516, h: 352 },
    { x: 42, y: 464, w: 516, h: 352 },
    { x: 42, y: 844, w: 516, h: 352 },
    { x: 42, y: 1224, w: 516, h: 352 },
  ];

  const KOREAN_SLOTS_2X6_4POSE = [
    { x: 46, y: 110, w: 508, h: 350 },
    { x: 46, y: 486, w: 508, h: 350 },
    { x: 46, y: 862, w: 508, h: 350 },
    { x: 46, y: 1238, w: 508, h: 350 },
  ];

  const KOREAN_SLOTS_2X6_3POSE = [
    { x: 46, y: 120, w: 508, h: 458 },
    { x: 46, y: 608, w: 508, h: 458 },
    { x: 46, y: 1096, w: 508, h: 458 },
  ];

  const SLOTS_4R_GRID = [
    { x: 74, y: 240, w: 506, h: 610 },
    { x: 620, y: 240, w: 506, h: 610 },
    { x: 74, y: 890, w: 506, h: 610 },
    { x: 620, y: 890, w: 506, h: 610 },
  ];

  const FRAME_ASSETS = {
    receipt: { label: 'Snap Receipt', src: 'assets/frames/Code_Generated_Image.png', slotType: 'png', chromaClean: true },
    coquette: { label: 'Coquette Ribbon', src: 'assets/frames/Code_Generated_Image (1).png', slotType: 'png', chromaClean: true },
    y2k: { label: 'Y2K Cyber Chrome', src: 'assets/frames/Code_Generated_Image (2).png', slotType: 'png', chromaClean: true },
    newspaper: { label: 'The Daily Snap', src: 'assets/frames/Code_Generated_Image (3).png', slotType: 'png', chromaClean: true },
    'coquette-svg': { label: 'Coquette Lace', src: 'assets/frames/coquette-ribbon.svg', slotType: 'svg', chromaClean: false },
    'y2k-svg': { label: 'Y2K Pixel Kawaii', src: 'assets/frames/y2k-pixel-kawaii.svg', slotType: 'svg', chromaClean: false },
    'film-svg': { label: 'Vintage Film Roll', src: 'assets/frames/vintage-film-roll.svg', slotType: 'svg', chromaClean: false },
    'korean-sage-svg': { label: 'Korean Sage', src: 'assets/frames/korean-minimalist.svg', slotType: 'svg', chromaClean: false },
    'korean-cream-svg': { label: 'Korean Cream', src: 'assets/frames/korean-minimalist-cream.svg', slotType: 'svg', chromaClean: false },
  };

  const FILTER_PRESETS = {
    original: { label: 'Original', brightness: 100, contrast: 100, saturation: 100, warmth: 0, blur: 0, hue: 0 },
    'soft-glow': { label: 'Soft Glow', brightness: 109, contrast: 95, saturation: 112, warmth: 12, blur: 0.5, hue: 0 },
    'bw-contrast': { label: 'B&W High Contrast', brightness: 104, contrast: 138, saturation: 0, warmth: 0, blur: 0, hue: 0 },
    'vintage-warm': { label: 'Vintage Warm 90s', brightness: 98, contrast: 106, saturation: 120, warmth: 36, blur: 0, hue: -6 },
    'cool-y2k': { label: 'Cool Y2K', brightness: 105, contrast: 112, saturation: 115, warmth: 0, blur: 0, hue: 12 },
  };

  const STEP_ORDER = ['home', 'flow', 'camera', 'frame', 'editor', 'gif', 'result'];

  // --- Application State ---
  const state = {
    step: 'home',
    user: null,
    avatarColorChoice: '#ff85b3',

    // Camera
    stream: null,
    facingMode: 'user',
    cameraReady: false,
    demoMode: false,
    demoRafId: null,
    poseCount: 4,
    timerSeconds: 3,
    mirrored: true,
    camFilter: 'original',
    isCapturing: false,
    soundEnabled: true,
    photos: [],

    // Frame & Layout
    layout: 'strip2x6',
    frame: 'receipt',
    koreanColor: '#C8D7C2',
    cleanedFrames: {}, // cached offscreen canvases for 4 PNG frames
    customFrameCanvas: null,
    customFrameSlots: null,

    // Manual Filter & Decorations
    editorPreset: 'original',
    filters: {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      blur: 0,
      hue: 0,
    },
    stickers: [], // { id, emoji, x, y, size }
    selectedStickerId: null,
    draggingStickerId: null,
    dragOffset: { x: 0, y: 0 },
    customNote: '',
    showDate: true,

    // GIF Studio
    gifSpeedMs: 450,
    gifMode: 'loop',
    gifPreset: 'original',
    gifBrightness: 100,
    gifContrast: 100,
    gifShowOverlay: true,
    gifTimerId: null,
    gifFrameIdx: 0,
    gifBlob: null,
    gifUrl: null,

    // Result & History
    sessionId: '',
    finalStripDataUrl: '',
    savedSessionFlag: false,
  };

  // --- DOM References ---
  const $ = (id) => document.getElementById(id);

  const dom = {
    flashOverlay: $('flashOverlay'),
    brandHomeBtn: $('brandHomeBtn'),
    stepNav: $('stepNav'),
    soundToggleBtn: $('soundToggleBtn'),
    soundIcon: $('soundIcon'),

    // Auth
    openLoginBtn: $('openLoginBtn'),
    authLoggedOut: $('authLoggedOut'),
    authLoggedIn: $('authLoggedIn'),
    userAvatar: $('userAvatar'),
    userNameLabel: $('userNameLabel'),
    historyCountBadge: $('historyCountBadge'),
    openHistoryBtn: $('openHistoryBtn'),
    logoutBtn: $('logoutBtn'),

    // Home & Alur
    goToFlowBtn: $('goToFlowBtn'),
    resetHomeStripsBtn: $('resetHomeStripsBtn'),
    homeInteractiveBoard: $('homeInteractiveBoard'),
    backToHomeFromFlowBtn: $('backToHomeFromFlowBtn'),
    startNowGuestBtn: $('startNowGuestBtn'),
    homeLoginBtn: $('homeLoginBtn'),

    // Camera
    shotProgress: $('shotProgress'),
    camStatusBadge: $('camStatusBadge'),
    cameraVideo: $('cameraVideo'),
    demoVideoCanvas: $('demoVideoCanvas'),
    vfRec: $('vfRec'),
    vfFilterTag: $('vfFilterTag'),
    countdownOverlay: $('countdownOverlay'),
    countdownNumber: $('countdownNumber'),
    countdownSub: $('countdownSub'),
    cameraPrompt: $('cameraPrompt'),
    promptTitle: $('promptTitle'),
    promptDesc: $('promptDesc'),
    enableCameraBtn: $('enableCameraBtn'),
    demoModeBtn: $('demoModeBtn'),
    mirrorToggleBtn: $('mirrorToggleBtn'),
    switchCameraBtn: $('switchCameraBtn'),
    startBoothBtn: $('startBoothBtn'),
    startBoothLabel: $('startBoothLabel'),
    retakeAllBtn: $('retakeAllBtn'),
    thumbsGrid: $('thumbsGrid'),
    toFrameStepBtn: $('toFrameStepBtn'),

    // Frame
    frameCatalogGrid: $('frameCatalogGrid'),
    koreanCustomThumbCanvas: $('koreanCustomThumbCanvas'),
    koreanOptionsPanel: $('koreanOptionsPanel'),
    koreanCustomColor: $('koreanCustomColor'),
    customFrameUpload: $('customFrameUpload'),
    customFrameName: $('customFrameName'),
    clearCustomFrameBtn: $('clearCustomFrameBtn'),
    framePreviewCanvas: $('framePreviewCanvas'),
    frameCanvasWrapper: $('frameCanvasWrapper'),
    backToCameraBtn: $('backToCameraBtn'),
    toEditorStepBtn: $('toEditorStepBtn'),

    // Editor
    editorFilterPills: $('editorFilterPills'),
    resetFiltersBtn: $('resetFiltersBtn'),
    sliderBrightness: $('sliderBrightness'),
    sliderContrast: $('sliderContrast'),
    sliderSaturation: $('sliderSaturation'),
    sliderWarmth: $('sliderWarmth'),
    sliderBlur: $('sliderBlur'),
    valBrightness: $('valBrightness'),
    valContrast: $('valContrast'),
    valSaturation: $('valSaturation'),
    valWarmth: $('valWarmth'),
    valBlur: $('valBlur'),
    stickerPalette: $('stickerPalette'),
    clearStickersBtn: $('clearStickersBtn'),
    selectedStickerTools: $('selectedStickerTools'),
    stickerSizeSlider: $('stickerSizeSlider'),
    deleteSelectedStickerBtn: $('deleteSelectedStickerBtn'),
    customNoteInput: $('customNoteInput'),
    showDateCheckbox: $('showDateCheckbox'),
    editorCanvas: $('editorCanvas'),
    editorCanvasWrapper: $('editorCanvasWrapper'),
    backToFrameBtn: $('backToFrameBtn'),
    toGifStepBtn: $('toGifStepBtn'),

    // GIF
    gifFilterPills: $('gifFilterPills'),
    gifBrightnessSlider: $('gifBrightnessSlider'),
    gifContrastSlider: $('gifContrastSlider'),
    valGifBrightness: $('valGifBrightness'),
    valGifContrast: $('valGifContrast'),
    gifFrameOverlayToggle: $('gifFrameOverlayToggle'),
    gifPreviewCanvas: $('gifPreviewCanvas'),
    backToEditorBtn: $('backToEditorBtn'),
    toResultStepBtn: $('toResultStepBtn'),

    // Result
    finalStripImg: $('finalStripImg'),
    finalGifImg: $('finalGifImg'),
    gifBuildStatus: $('gifBuildStatus'),
    downloadPngBtn: $('downloadPngBtn'),
    downloadGifBtn: $('downloadGifBtn'),
    downloadWebmBtn: $('downloadWebmBtn'),
    qrCanvas: $('qrCanvas'),
    qrInfoText: $('qrInfoText'),
    regenQrBtn: $('regenQrBtn'),
    copyShareLinkBtn: $('copyShareLinkBtn'),
    printPhotoBtn: $('printPhotoBtn'),
    retakeSessionBtn: $('retakeSessionBtn'),
    backToGifBtn: $('backToGifBtn'),
    saveToHistoryManualBtn: $('saveToHistoryManualBtn'),

    // Modals & Print
    loginModal: $('loginModal'),
    closeLoginModalBtn: $('closeLoginModalBtn'),
    loginForm: $('loginForm'),
    loginNameInput: $('loginNameInput'),
    loginEmailInput: $('loginEmailInput'),
    avatarColorPicker: $('avatarColorPicker'),
    historyModal: $('historyModal'),
    closeHistoryModalBtn: $('closeHistoryModalBtn'),
    historyList: $('historyList'),
    printStripImg: $('printStripImg'),
  };

  let audioCtx = null;

  // --- Utilities ---
  function getFormattedDate() {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }

  function makeSessionId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function buildFilterString(f) {
    const parts = [
      `brightness(${f.brightness}%)`,
      `contrast(${f.contrast}%)`,
      `saturate(${f.saturation}%)`,
      `sepia(${f.warmth}%)`,
    ];
    if (f.hue) parts.push(`hue-rotate(${f.hue}deg)`);
    if (f.blur > 0) parts.push(`blur(${f.blur}px)`);
    return parts.join(' ');
  }

  function supportsCanvasFilter() {
    const c = document.createElement('canvas').getContext('2d');
    return typeof c.filter !== 'undefined';
  }

  function isDarkHex(hex) {
    const clean = (hex || '#ffffff').replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum < 0.45;
  }

  // --- Audio & Flash ---
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playBeep(freq = 880, dur = 0.09) {
    if (!state.soundEnabled) return;
    try {
      ensureAudio();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {
      // Audio blocked by browser policy
    }
  }

  function playShutter() {
    if (!state.soundEnabled) return;
    try {
      ensureAudio();
      if (!audioCtx) return;
      const len = Math.floor(audioCtx.sampleRate * 0.09);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5) * 0.45;
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      src.connect(bp);
      bp.connect(audioCtx.destination);
      src.start();
    } catch (_) {
      // Ignore
    }
  }

  function triggerFlash() {
    dom.flashOverlay.classList.remove('active');
    void dom.flashOverlay.offsetWidth;
    dom.flashOverlay.classList.add('active');
  }

  // --- Frame PNG Loader & Chroma-Green Cleaner ---
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  function cleanChromaGreen(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      if (d[i + 3] > 0 && g > 140 && g - r > 70 && g - b > 70) {
        d[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  async function preloadPngFrames() {
    await Promise.all(
      Object.entries(FRAME_ASSETS).map(async ([key, meta]) => {
        try {
          const img = await loadImage(meta.src);
          state.cleanedFrames[key] = meta.chromaClean ? cleanChromaGreen(img) : img;
        } catch (err) {
          console.warn(`Gagal memuat frame ${key}:`, err);
        }
      })
    );
    renderKoreanCustomThumb();
    renderHomeInteractiveShowcase();
    renderCompositeCanvas(dom.framePreviewCanvas, false);
  }

  // --- Sample Model Poses + Interactive Draggable Strips on Home ---
  function createSampleModelPoses() {
    const configs = [
      { bg1: '#ffd4e5', bg2: '#fff0f6', hair: '#3b253f', top: '#ff80ab', skin: '#ffe0cc', pose: 'peace', label: 'POSE 1' },
      { bg1: '#d8f0ff', bg2: '#f3e8ff', hair: '#4a312c', top: '#80d8ff', skin: '#ffdec8', pose: 'heart', label: 'POSE 2' },
      { bg1: '#fff1c9', bg2: '#ffd9e8', hair: '#2e2236', top: '#b39ddb', skin: '#ffd8c2', pose: 'cool', label: 'POSE 3' },
      { bg1: '#d6f5e3', bg2: '#e8efff', hair: '#54382c', top: '#ffab91', skin: '#ffe2ce', pose: 'wink', label: 'POSE 4' },
    ];

    return configs.map((cfg) => {
      const c = document.createElement('canvas');
      c.width = 440;
      c.height = 300;
      const ctx = c.getContext('2d');

      // Studio backdrop
      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      grad.addColorStop(0, cfg.bg1);
      grad.addColorStop(1, cfg.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      // Soft studio circle spotlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(220, 140, 125, 0, Math.PI * 2);
      ctx.fill();

      // Hair back
      ctx.fillStyle = cfg.hair;
      ctx.beginPath();
      ctx.ellipse(220, 128, 72, 82, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outfit / shoulders
      ctx.fillStyle = cfg.top;
      ctx.strokeStyle = '#38254a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(220, 275, 96, 72, 0, Math.PI, 0, false);
      ctx.fill();
      ctx.stroke();

      // Neck & Head
      ctx.fillStyle = cfg.skin;
      ctx.fillRect(202, 180, 36, 35);
      ctx.beginPath();
      ctx.arc(220, 134, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bangs
      ctx.fillStyle = cfg.hair;
      ctx.beginPath();
      ctx.arc(220, 114, 58, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();

      // Cheeks
      ctx.fillStyle = 'rgba(255, 110, 155, 0.45)';
      ctx.beginPath();
      ctx.ellipse(190, 148, 11, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(250, 148, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes & expression per pose
      ctx.fillStyle = '#2d1c3a';
      ctx.strokeStyle = '#2d1c3a';
      ctx.lineWidth = 3.5;

      if (cfg.pose === 'cool') {
        // Sunglasses
        ctx.fillStyle = '#241830';
        ctx.fillRect(182, 120, 32, 20);
        ctx.fillRect(226, 120, 32, 20);
        ctx.fillRect(214, 126, 12, 4);
      } else if (cfg.pose === 'wink') {
        ctx.beginPath();
        ctx.arc(198, 132, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(234, 133);
        ctx.quadraticCurveTo(243, 125, 252, 133);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(198, 132, 5.5, 0, Math.PI * 2);
        ctx.arc(242, 132, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(196, 130, 2, 0, Math.PI * 2);
        ctx.arc(240, 130, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smile
      ctx.strokeStyle = '#2d1c3a';
      ctx.beginPath();
      ctx.arc(220, 150, 13, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Cute hand gesture / prop badge
      ctx.font = '42px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      const prop = cfg.pose === 'peace' ? '✌️' : cfg.pose === 'heart' ? '🫶' : cfg.pose === 'cool' ? '✨' : '🎀';
      ctx.fillText(prop, cfg.pose === 'peace' ? 142 : 298, 224);

      return c;
    });
  }

  let topSampleZ = 10;

  function layoutHomeStripsNeatly() {
    if (!dom.homeInteractiveBoard) return;
    const items = Array.from(dom.homeInteractiveBoard.querySelectorAll('.sample-strip-item'));
    const boardW = dom.homeInteractiveBoard.clientWidth || 900;
    const cardW = items[0] ? items[0].offsetWidth || 158 : 158;
    const count = items.length;
    const angles = [-6, 3, -3, 5, -4, 4];

    if (boardW < 640) {
      // Compact 2-row grid positions on narrow mobile
      const cols = 2;
      const gapX = Math.max(12, Math.floor((boardW - cols * cardW) / 3));
      items.forEach((el, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = gapX + col * (cardW + gapX);
        const y = 16 + row * 410;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.dataset.baseRot = String(angles[i % angles.length]);
        el.style.transform = `rotate(${angles[i % angles.length]}deg)`;
      });
      dom.homeInteractiveBoard.style.minHeight = `${Math.ceil(count / 2) * 425 + 24}px`;
    } else {
      const usableW = Math.max(300, boardW - cardW - 36);
      const stepX = count > 1 ? usableW / (count - 1) : 0;
      items.forEach((el, i) => {
        const x = Math.round(18 + i * stepX);
        const y = i % 2 === 0 ? 26 : 56;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.dataset.baseRot = String(angles[i % angles.length]);
        el.style.transform = `rotate(${angles[i % angles.length]}deg)`;
      });
      dom.homeInteractiveBoard.style.minHeight = '520px';
    }
  }

  function renderHomeInteractiveShowcase() {
    if (!dom.homeInteractiveBoard) return;
    const poses = createSampleModelPoses();
    const showcaseFrames = ['receipt', 'coquette', 'y2k', 'newspaper', 'film-svg', 'y2k-svg'];
    dom.homeInteractiveBoard.innerHTML = '';

    showcaseFrames.forEach((frameKey) => {
      const meta = FRAME_ASSETS[frameKey];
      const item = document.createElement('div');
      item.className = 'sample-strip-item';

      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      ctx.scale(240 / 600, 720 / 1800);

      const slots = meta.slotType === 'svg' ? SVG_SLOTS_2X6 : PNG_SLOTS_2X6;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 600, 1800);

      slots.forEach((slot, idx) => {
        ctx.save();
        drawRoundedRect(ctx, slot.x, slot.y, slot.w, slot.h, 4);
        ctx.clip();
        drawImageCover(ctx, poses[idx % poses.length], slot.x, slot.y, slot.w, slot.h);
        ctx.restore();
      });

      if (state.cleanedFrames[frameKey]) {
        ctx.drawImage(state.cleanedFrames[frameKey], 0, 0, 600, 1800);
      }

      const metaBar = document.createElement('div');
      metaBar.className = 'sample-strip-meta';
      const label = document.createElement('span');
      label.className = 'sample-strip-label';
      label.textContent = meta.label;

      const tryBtn = document.createElement('button');
      tryBtn.type = 'button';
      tryBtn.className = 'sample-try-btn';
      tryBtn.textContent = 'Pakai';
      tryBtn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      tryBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectFrameOption(frameKey);
        goToStep('flow');
      });

      metaBar.append(label, tryBtn);
      item.append(canvas, metaBar);

      // 3D tilt on hover + free drag on touch/mouse
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;

      item.addEventListener('pointermove', (e) => {
        if (dragging) {
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          const maxLeft = Math.max(0, dom.homeInteractiveBoard.clientWidth - item.offsetWidth);
          const maxTop = Math.max(0, dom.homeInteractiveBoard.clientHeight - item.offsetHeight);
          item.style.left = `${Math.max(0, Math.min(maxLeft, origLeft + dx))}px`;
          item.style.top = `${Math.max(0, Math.min(maxTop, origTop + dy))}px`;
          return;
        }
        const rect = item.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        item.style.transform = `perspective(700px) rotateX(${(-ny * 14).toFixed(1)}deg) rotateY(${(nx * 16).toFixed(1)}deg) scale(1.05)`;
      });

      item.addEventListener('pointerleave', () => {
        if (!dragging) {
          item.style.transform = `rotate(${item.dataset.baseRot || 0}deg)`;
        }
      });

      item.addEventListener('pointerdown', (e) => {
        dragging = true;
        topSampleZ += 1;
        item.style.zIndex = String(topSampleZ);
        item.classList.add('is-dragging');
        startX = e.clientX;
        startY = e.clientY;
        origLeft = parseFloat(item.style.left) || 0;
        origTop = parseFloat(item.style.top) || 0;
        item.style.transform = 'scale(1.06) rotate(0deg)';
        item.setPointerCapture(e.pointerId);
      });

      const stopDrag = () => {
        if (!dragging) return;
        dragging = false;
        item.classList.remove('is-dragging');
        item.style.transform = `rotate(${item.dataset.baseRot || 0}deg)`;
      };
      item.addEventListener('pointerup', stopDrag);
      item.addEventListener('pointercancel', stopDrag);

      dom.homeInteractiveBoard.appendChild(item);
    });

    layoutHomeStripsNeatly();
  }

  function renderKoreanCustomThumb() {
    const c = dom.koreanCustomThumbCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    const bg = state.koreanColor || '#C8D7C2';
    const darkBg = isDarkHex(bg);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.45)' : 'rgba(56,37,74,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, c.width - 10, c.height - 10);

    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = darkBg ? '#2f2f35' : '#ffffff';
      ctx.fillRect(10, 22 + i * 74, c.width - 20, 66);
      ctx.strokeRect(10, 22 + i * 74, c.width - 20, 66);
    }

    ctx.fillStyle = darkBg ? '#ffffff' : '#2c2a29';
    ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CUSTOM', c.width / 2, c.height - 20);
  }

  function selectFrameOption(frameKey) {
    state.frame = frameKey;
    state.customFrameCanvas = null;
    state.customFrameSlots = null;
    dom.customFrameName.textContent = 'Belum ada frame custom';
    dom.clearCustomFrameBtn.classList.add('hidden');
    dom.frameCatalogGrid.querySelectorAll('.frame-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.frame === frameKey);
    });
    dom.koreanOptionsPanel.classList.toggle('hidden', state.frame !== 'korean');
    renderCompositeCanvas(dom.framePreviewCanvas, false);
  }

  // Auto-detect transparent slots on user-uploaded custom PNG
  function detectTransparentSlots(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, w, h).data;
    const midX = Math.floor(w / 2);
    const slots = [];
    let inSlot = false;
    let startY = 0;

    for (let y = 0; y < h; y += 1) {
      const a = data[(y * w + midX) * 4 + 3];
      const isTrans = a < 25;
      if (isTrans && !inSlot) {
        inSlot = true;
        startY = y;
      } else if ((!isTrans || y === h - 1) && inSlot) {
        const endY = isTrans ? y : y - 1;
        if (endY - startY > 60) {
          const midY = Math.floor((startY + endY) / 2);
          let leftX = 0;
          while (leftX < w && data[(midY * w + leftX) * 4 + 3] >= 25) leftX += 1;
          let rightX = w - 1;
          while (rightX > 0 && data[(midY * w + rightX) * 4 + 3] >= 25) rightX -= 1;
          if (rightX - leftX > 80) {
            slots.push({
              x: Math.max(0, leftX - 2),
              y: Math.max(0, startY - 2),
              w: Math.min(w, rightX - leftX + 5),
              h: Math.min(h, endY - startY + 5),
            });
          }
        }
        inSlot = false;
      }
    }
    return slots.length >= 2 ? slots : null;
  }

  // --- Navigation & Step Management ---
  function allPosesCaptured() {
    return (
      state.photos.length === state.poseCount &&
      state.photos.slice(0, state.poseCount).every(Boolean)
    );
  }

  function goToStep(stepName) {
    if (!STEP_ORDER.includes(stepName)) return;

    // Require photos before steps 4..7 (frame, editor, gif, result)
    if (STEP_ORDER.indexOf(stepName) >= 3 && !allPosesCaptured()) {
      stepName = 'camera';
    }

    state.step = stepName;
    document.querySelectorAll('.stage-view').forEach((el) => {
      el.classList.toggle('active', el.id === `stage-${stepName}`);
    });

    const curIdx = STEP_ORDER.indexOf(stepName);
    dom.stepNav.querySelectorAll('.step-pill').forEach((pill) => {
      const idx = STEP_ORDER.indexOf(pill.dataset.step);
      pill.classList.toggle('active', pill.dataset.step === stepName);
      pill.classList.toggle('completed', idx < curIdx);
      pill.disabled = idx >= 3 && !allPosesCaptured();
    });

    if (stepName === 'home') {
      requestAnimationFrame(() => layoutHomeStripsNeatly());
    }

    // Stop GIF loop when leaving GIF step
    if (stepName !== 'gif') {
      stopGifPreviewLoop();
    }

    if (stepName === 'camera') {
      if (!state.cameraReady) {
        startCamera();
      }
      renderPoseSlotsUI();
    } else if (stepName === 'frame') {
      renderCompositeCanvas(dom.framePreviewCanvas, false);
    } else if (stepName === 'editor') {
      renderCompositeCanvas(dom.editorCanvas, true);
    } else if (stepName === 'gif') {
      startGifPreviewLoop();
    } else if (stepName === 'result') {
      buildFinalOutputs();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Auth & History ---
  async function refreshAuthUI() {
    state.user = window.BoothStorage.getUser();
    if (state.user) {
      dom.authLoggedOut.classList.add('hidden');
      dom.authLoggedIn.classList.remove('hidden');
      dom.userAvatar.textContent = (state.user.name[0] || 'U').toUpperCase();
      dom.userAvatar.style.background = state.user.avatarColor || '#ff85b3';
      dom.userNameLabel.textContent = state.user.name;
      const items = await window.BoothStorage.listSessions(state.user.email);
      dom.historyCountBadge.textContent = String(items.length);
      dom.saveToHistoryManualBtn.classList.add('hidden');
    } else {
      dom.authLoggedOut.classList.remove('hidden');
      dom.authLoggedIn.classList.add('hidden');
    }
  }

  async function renderHistoryModal() {
    if (!state.user) return;
    const items = await window.BoothStorage.listSessions(state.user.email);
    dom.historyCountBadge.textContent = String(items.length);
    dom.historyList.innerHTML = '';

    if (items.length === 0) {
      dom.historyList.innerHTML = '<p class="helper-text">Belum ada foto tersimpan. Selesaikan satu sesi foto dan foto strip akan otomatis tersimpan di sini!</p>';
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'history-item';

      const img = document.createElement('img');
      img.src = item.stripDataUrl;
      img.alt = item.frameName || 'Photo Strip';

      const meta = document.createElement('div');
      meta.className = 'history-meta';
      const dt = new Date(item.createdAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      meta.textContent = `${item.frameName} • ${dt}`;

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const dlPng = document.createElement('button');
      dlPng.type = 'button';
      dlPng.className = 'icon-chip';
      dlPng.textContent = '⬇ PNG';
      dlPng.addEventListener('click', () => triggerDownload(item.stripDataUrl, `dinibooth-${item.id}.png`));

      actions.appendChild(dlPng);

      if (item.gifDataUrl) {
        const dlGif = document.createElement('button');
        dlGif.type = 'button';
        dlGif.className = 'icon-chip';
        dlGif.textContent = '⬇ GIF';
        dlGif.addEventListener('click', () => triggerDownload(item.gifDataUrl, `dinibooth-${item.id}.gif`));
        actions.appendChild(dlGif);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-chip';
      delBtn.textContent = '🗑️';
      delBtn.title = 'Hapus dari riwayat';
      delBtn.addEventListener('click', async () => {
        await window.BoothStorage.deleteSession(item.id);
        renderHistoryModal();
      });
      actions.appendChild(delBtn);

      card.append(img, meta, actions);
      dom.historyList.appendChild(card);
    });
  }

  // --- Camera Engine ---
  async function startCamera() {
    stopDemoCamera();
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraPrompt('Browser tidak mendukung WebRTC getUserMedia (memerlukan HTTPS atau localhost). Gunakan Mode Demo untuk mencoba semua fitur!');
      return;
    }

    try {
      dom.enableCameraBtn.disabled = true;
      dom.enableCameraBtn.textContent = 'Menghubungkan...';

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.facingMode,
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
      dom.vfRec.textContent = state.facingMode === 'user' ? '● LIVE (FRONT)' : '● LIVE (REAR)';
      dom.camStatusBadge.textContent = `Kamera aktif! Siap ambil ${state.poseCount} pose ✨`;
    } catch (err) {
      const msg =
        err && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Beri izin kamera di browser atau coba Mode Demo.'
          : 'Kamera tidak ditemukan / sedang dipakai aplikasi lain. Silakan klik Mode Demo untuk uji coba penuh!';
      showCameraPrompt(msg);
    } finally {
      dom.enableCameraBtn.disabled = false;
      dom.enableCameraBtn.textContent = 'Aktifkan Kamera';
    }
  }

  function showCameraPrompt(msg) {
    state.cameraReady = false;
    dom.cameraPrompt.classList.remove('hidden');
    dom.promptTitle.textContent = 'Kamera Belum Terhubung';
    dom.promptDesc.textContent = msg;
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
    dom.camStatusBadge.textContent = 'Mode Demo aktif! Klik Mulai Foto ✨';

    const ctx = dom.demoVideoCanvas.getContext('2d');
    const w = dom.demoVideoCanvas.width;
    const h = dom.demoVideoCanvas.height;

    function loop(ts) {
      if (!state.demoMode) return;
      const t = ts * 0.0016;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#ffd8eb');
      grad.addColorStop(0.5, '#e6dcff');
      grad.addColorStop(1, '#c7f3ff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 6; i += 1) {
        const bx = ((i + 0.5) / 6) * w + Math.sin(t + i) * 20;
        const by = 110 + Math.cos(t * 1.1 + i) * 45 + (i % 2) * 190;
        ctx.beginPath();
        ctx.arc(bx, by, 24 + (i % 3) * 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fill();
      }

      const cx = w / 2;
      const cy = h / 2 + 12 + Math.sin(t * 2) * 8;
      ctx.strokeStyle = '#523b69';
      ctx.lineWidth = 5;

      // Shoulders
      ctx.fillStyle = '#ff99c4';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 130, 114, 82, 0, Math.PI, 0, false);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#ffe7d6';
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blush & eyes
      ctx.fillStyle = 'rgba(255,122,168,0.5)';
      ctx.beginPath();
      ctx.ellipse(cx - 40, cy + 6, 15, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38254a';
      ctx.beginPath();
      ctx.arc(cx - 26, cy - 16, 7.5, 0, Math.PI * 2);
      ctx.arc(cx + 26, cy - 16, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy + 4, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Bow
      ctx.fillStyle = '#ff6da8';
      ctx.beginPath();
      ctx.ellipse(cx - 20, cy - 90, 18, 11, -0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 20, cy - 90, 18, 11, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(82,59,105,0.72)';
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEMO POSE PREVIEW ✿', cx, h - 22);

      state.demoRafId = requestAnimationFrame(loop);
    }

    state.demoRafId = requestAnimationFrame(loop);
  }

  function stopDemoCamera() {
    state.demoMode = false;
    if (state.demoRafId) {
      cancelAnimationFrame(state.demoRafId);
      state.demoRafId = null;
    }
  }

  function applyCameraPreviewStyles() {
    const preset = FILTER_PRESETS[state.camFilter] || FILTER_PRESETS.original;
    const css = buildFilterString(preset);
    dom.cameraVideo.style.filter = css;
    dom.demoVideoCanvas.style.filter = css;
    dom.vfFilterTag.textContent = preset.label;

    dom.cameraVideo.classList.toggle('mirrored', state.mirrored);
    dom.demoVideoCanvas.classList.toggle('mirrored', state.mirrored);
    dom.mirrorToggleBtn.classList.toggle('active', state.mirrored);
    dom.mirrorToggleBtn.setAttribute('aria-pressed', String(state.mirrored));
    dom.mirrorToggleBtn.textContent = state.mirrored ? '🪞 Mirror ON' : '🪞 Mirror OFF';
  }

  function captureRawPoseCanvas() {
    const src = state.demoMode ? dom.demoVideoCanvas : dom.cameraVideo;
    const w = state.demoMode ? src.width : src.videoWidth || 640;
    const h = state.demoMode ? src.height : src.videoHeight || 480;

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.save();
    if (state.mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(src, 0, 0, w, h);
    ctx.restore();
    return c;
  }

  // --- Camera Slots & Countdown ---
  function renderPoseSlotsUI(activeSlot = -1) {
    // Progress dots
    dom.shotProgress.innerHTML = '';
    dom.thumbsGrid.innerHTML = '';

    for (let i = 0; i < state.poseCount; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'shot-dot';
      if (state.photos[i]) dot.classList.add('done');
      if (i === activeSlot) dot.classList.add('active');
      dot.textContent = String(i + 1);
      dom.shotProgress.appendChild(dot);

      const card = document.createElement('div');
      card.className = 'thumb-card';

      const prev = document.createElement('div');
      prev.className = 'thumb-preview';
      if (state.photos[i]) {
        const img = document.createElement('img');
        img.src = state.photos[i].toDataURL('image/png');
        img.alt = `Pose ${i + 1}`;
        prev.appendChild(img);
      } else {
        const span = document.createElement('span');
        span.className = 'thumb-placeholder';
        span.textContent = `Pose ${i + 1}`;
        prev.appendChild(span);
      }

      const retakeBtn = document.createElement('button');
      retakeBtn.type = 'button';
      retakeBtn.className = 'thumb-retake-btn';
      retakeBtn.dataset.retakeSlot = String(i);
      retakeBtn.textContent = '↻ Retake';
      retakeBtn.disabled = state.isCapturing || !state.photos[i];

      card.append(prev, retakeBtn);
      dom.thumbsGrid.appendChild(card);
    }

    const doneCount = state.photos.slice(0, state.poseCount).filter(Boolean).length;
    const complete = doneCount === state.poseCount;

    dom.startBoothBtn.disabled = state.isCapturing;
    dom.retakeAllBtn.disabled = state.isCapturing || doneCount === 0;
    dom.toFrameStepBtn.disabled = state.isCapturing || !complete;
    dom.startBoothLabel.textContent = complete
      ? `Foto Ulang (${state.poseCount} Pose)`
      : `Mulai Foto (${state.poseCount} Pose)`;

    // Update step nav accessibility
    dom.stepNav.querySelectorAll('.step-pill').forEach((pill) => {
      const idx = STEP_ORDER.indexOf(pill.dataset.step);
      pill.disabled = idx >= 3 && !complete;
    });
  }

  async function runCountdown(seconds, subText) {
    dom.countdownOverlay.classList.remove('hidden');
    dom.countdownSub.textContent = subText;
    for (let s = seconds; s >= 1; s -= 1) {
      dom.countdownNumber.textContent = String(s);
      dom.countdownNumber.style.animation = 'none';
      void dom.countdownNumber.offsetWidth;
      dom.countdownNumber.style.animation = '';
      playBeep(s === 1 ? 1046 : 784, 0.09);
      await sleep(1000);
    }
    dom.countdownOverlay.classList.add('hidden');
  }

  async function shootSingleSlot(slotIdx, label) {
    renderPoseSlotsUI(slotIdx);
    dom.camStatusBadge.textContent = `Bersiap untuk ${label}...`;
    await runCountdown(state.timerSeconds, label);
    triggerFlash();
    playShutter();
    state.photos[slotIdx] = captureRawPoseCanvas();
    renderPoseSlotsUI(-1);
  }

  async function startCaptureSequence() {
    if (state.isCapturing) return;
    if (!state.cameraReady) {
      await startCamera();
      if (!state.cameraReady) return;
    }
    ensureAudio();
    state.isCapturing = true;

    if (allPosesCaptured()) {
      state.photos = new Array(state.poseCount).fill(null);
    } else {
      state.photos = state.photos.slice(0, state.poseCount);
    }
    renderPoseSlotsUI(-1);

    try {
      for (let i = 0; i < state.poseCount; i += 1) {
        if (state.photos[i]) continue;
        await shootSingleSlot(i, `Pose ${i + 1} / ${state.poseCount}`);
        if (i < state.poseCount - 1) {
          dom.camStatusBadge.textContent = `Pose ${i + 1} tersimpan! Pose berikutnya...`;
          await sleep(750);
        }
      }
      dom.camStatusBadge.textContent = 'Semua pose selesai! Klik "Lanjut Pilih Frame →" ✨';
    } finally {
      state.isCapturing = false;
      renderPoseSlotsUI(-1);
    }
  }

  async function retakeOneSlot(slotIdx) {
    if (state.isCapturing) return;
    if (!state.cameraReady) {
      await startCamera();
      if (!state.cameraReady) return;
    }
    ensureAudio();
    state.isCapturing = true;
    try {
      await shootSingleSlot(slotIdx, `Retake Pose ${slotIdx + 1} / ${state.poseCount}`);
      dom.camStatusBadge.textContent = `Pose ${slotIdx + 1} berhasil diulang! ✨`;
    } finally {
      state.isCapturing = false;
      renderPoseSlotsUI(-1);
    }
  }

  function resetAllPhotos() {
    if (state.isCapturing) return;
    state.photos = new Array(state.poseCount).fill(null);
    renderPoseSlotsUI(-1);
    dom.camStatusBadge.textContent = 'Foto dikosongkan. Siap memotret ulang ✨';
  }

  // --- Photo Filtering & Cover Cropping ---
  function applyPixelFilterFallback(ctx, w, h, f) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const bFactor = f.brightness / 100;
    const cFactor = f.contrast / 100;
    const sFactor = f.saturation / 100;
    const wRatio = f.warmth / 100;

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i] * bFactor;
      let g = d[i + 1] * bFactor;
      let b = d[i + 2] * bFactor;

      r = (r - 128) * cFactor + 128;
      g = (g - 128) * cFactor + 128;
      b = (b - 128) * cFactor + 128;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * sFactor;
      g = lum + (g - lum) * sFactor;
      b = lum + (b - lum) * sFactor;

      if (wRatio > 0) {
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = r * (1 - wRatio) + sr * wRatio;
        g = g * (1 - wRatio) + sg * wRatio;
        b = b * (1 - wRatio) + sb * wRatio;
      }

      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function renderFilteredPhotoBuffer(rawCanvas, filterObj) {
    const out = document.createElement('canvas');
    out.width = rawCanvas.width;
    out.height = rawCanvas.height;
    const ctx = out.getContext('2d');
    const canCss = supportsCanvasFilter();

    if (canCss) {
      ctx.filter = buildFilterString(filterObj);
      ctx.drawImage(rawCanvas, 0, 0);
      ctx.filter = 'none';
    } else {
      ctx.drawImage(rawCanvas, 0, 0);
      applyPixelFilterFallback(ctx, out.width, out.height, filterObj);
    }
    return out;
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    const targetRatio = w / h;
    const srcRatio = img.width / img.height;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (srcRatio > targetRatio) {
      sw = img.height * targetRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // --- Dynamic Frame Renderers (Korean Minimalist & 4R Grid Styles) ---
  function drawKoreanMinimalistFrame(ctx, w, h, slots) {
    const bg = state.koreanColor || '#C8D7C2';
    const darkBg = isDarkHex(bg);
    const ink = darkBg ? '#F7F5F0' : '#2C2A29';
    const subInk = darkBg ? 'rgba(247,245,240,0.72)' : 'rgba(44,42,41,0.68)';

    // Draw background with cutout holes using evenodd path
    ctx.save();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    slots.forEach((s) => {
      ctx.rect(s.x, s.y, s.w, s.h);
    });
    ctx.fill('evenodd');

    // Minimal studio border & header
    ctx.strokeStyle = subInk;
    ctx.lineWidth = w === 1200 ? 3 : 1.8;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    if (w === 1200) {
      ctx.font = 'bold 46px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('SEOUL STUDIO • 4R', w / 2, 120);
      ctx.font = '24px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = subInk;
      ctx.fillText('MINIMALIST EDITION', w / 2, 165);
    } else {
      ctx.font = '600 18px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('SEOUL STUDIO 4CUT', w / 2, 74);
      ctx.font = 'bold 28px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('PHOTOMATIC', w / 2, h - 135);
      ctx.font = '15px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = subInk;
      ctx.fillText('MINIMALIST EDITION', w / 2, h - 104);
    }
    ctx.restore();
  }

  function drawThemed4RFrame(ctx, slots) {
    const w = 1200;
    const h = 1800;
    const palettes = {
      receipt: { bg: '#F5F3EE', ink: '#1E1E1E', accent: '#1E1E1E', title: '★ SNAP RECEIPT ★', sub: 'SELF-PHOTO STUDIO • 4R COPY' },
      coquette: { bg: '#FFE8F0', ink: '#A83862', accent: '#FF7DA8', title: '🎀 Sweet Memories 🎀', sub: 'COQUETTE EDITION • 4R' },
      y2k: { bg: '#D6ECFF', ink: '#3B2B5E', accent: '#FF7EC4', title: '★ KAWAII_BOOTH.EXE ★', sub: 'Y2K CYBER CHROME • 4R' },
      newspaper: { bg: '#EAE4D7', ink: '#1D1C1A', accent: '#C42828', title: 'THE DAILY SNAP', sub: 'SPECIAL 4R EDITION • VOL. 2026' },
      'coquette-svg': { bg: '#FFD6E0', ink: '#C93B6B', accent: '#FF85B0', title: '♡ sweet memories ♡', sub: 'COQUETTE LACE • 4R' },
      'y2k-svg': { bg: '#A0E7E5', ink: '#4D3B6B', accent: '#FF7EB6', title: '★ Y2K PIXEL KAWAII ★', sub: 'SUPER CUTE 4R EDITION' },
      'film-svg': { bg: '#181818', ink: '#FF8C42', accent: '#FF8C42', title: '35mm PHOTO ROLL', sub: 'KODAK 400 • 4R PRINT' },
      'korean-sage-svg': { bg: '#C8D7C2', ink: '#2E3A2C', accent: '#4D5E4A', title: 'PHOTOMATIC', sub: 'SEOUL SAGE • 4R EDITION' },
      'korean-cream-svg': { bg: '#FAF5EB', ink: '#463E34', accent: '#8C7E6A', title: 'PHOTOMATIC', sub: 'SEOUL CREAM • 4R EDITION' },
    };
    const p = palettes[state.frame] || palettes.receipt;

    ctx.save();
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    slots.forEach((s) => ctx.rect(s.x, s.y, s.w, s.h));
    ctx.fill('evenodd');

    // Outer double border
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Slot borders
    ctx.lineWidth = 4;
    ctx.strokeStyle = p.ink;
    slots.forEach((s) => ctx.strokeRect(s.x, s.y, s.w, s.h));

    // Masthead
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.font = state.frame === 'coquette' ? 'italic bold 56px Georgia, serif' : 'bold 54px "Courier New", monospace';
    ctx.fillText(p.title, w / 2, 128);
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = p.accent;
    ctx.fillText(p.sub, w / 2, 178);

    // Footer bar
    ctx.fillStyle = p.ink;
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.fillText('THANK YOU FOR THE MEMORIES ♡', w / 2, h - 140);
    ctx.restore();
  }

  // --- Master Canvas Compositor ---
  function getActiveSlots() {
    if (state.customFrameCanvas && state.customFrameSlots) {
      return state.customFrameSlots;
    }
    if (state.layout === 'grid4r') {
      return SLOTS_4R_GRID;
    }
    if (state.frame === 'korean') {
      return state.poseCount === 3 ? KOREAN_SLOTS_2X6_3POSE : KOREAN_SLOTS_2X6_4POSE;
    }
    const assetMeta = FRAME_ASSETS[state.frame];
    if (assetMeta && assetMeta.slotType === 'svg') {
      return SVG_SLOTS_2X6;
    }
    return PNG_SLOTS_2X6;
  }

  function renderCompositeCanvas(canvas, showSelectionRing) {
    const dim = DIMENSIONS[state.layout];
    canvas.width = dim.w;
    canvas.height = dim.h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, dim.w, dim.h);

    // Update wrapper aspect visual class
    [dom.frameCanvasWrapper, dom.editorCanvasWrapper].forEach((wrap) => {
      if (wrap) wrap.classList.toggle('is-4r', state.layout === 'grid4r');
    });

    const slots = getActiveSlots();
    const activePhotos = state.photos.slice(0, state.poseCount);

    // Layer 1: Background + Filtered Photos inside Slot Bounds
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dim.w, dim.h);

    slots.forEach((slot, idx) => {
      ctx.save();
      drawRoundedRect(ctx, slot.x, slot.y, slot.w, slot.h, 4);
      ctx.clip();

      const photo = activePhotos[idx];
      if (photo) {
        const filtered = renderFilteredPhotoBuffer(photo, state.filters);
        drawImageCover(ctx, filtered, slot.x, slot.y, slot.w, slot.h);
      } else if (state.poseCount === 3 && idx === 3) {
        // Aesthetic 4th-slot card when user picks 3 poses on a 4-slot frame
        ctx.fillStyle = state.frame === 'coquette' ? '#FFE1EC' : '#F4EFFA';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
        ctx.fillStyle = '#523b69';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
        ctx.fillText('3-POSE SPECIAL ♡', slot.x + slot.w / 2, slot.y + slot.h / 2 - 16);
        ctx.font = '20px "Courier New", monospace';
        ctx.fillText(getFormattedDate(), slot.x + slot.w / 2, slot.y + slot.h / 2 + 24);
      } else {
        ctx.fillStyle = '#F2ECFA';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
      }
      ctx.restore();
    });

    // Layer 2: Frame Overlay (Custom PNG -> Built-in PNG/SVG -> Korean Minimalist / 4R Vector)
    if (state.customFrameCanvas) {
      ctx.drawImage(state.customFrameCanvas, 0, 0, dim.w, dim.h);
    } else if (state.layout === 'strip2x6' && FRAME_ASSETS[state.frame] && state.cleanedFrames[state.frame]) {
      ctx.drawImage(state.cleanedFrames[state.frame], 0, 0, dim.w, dim.h);
    } else if (state.frame === 'korean') {
      drawKoreanMinimalistFrame(ctx, dim.w, dim.h, slots);
    } else {
      drawThemed4RFrame(ctx, slots);
    }

    // Layer 3: Timestamp & Custom Note
    const isDarkKorean = state.frame === 'korean' && isDarkHex(state.koreanColor) && !state.customFrameCanvas;
    const textColor = isDarkKorean ? '#F7F5F0' : '#38254A';

    if (state.showDate || state.customNote.trim()) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = textColor;
      const scale = dim.w / 600;

      if (state.customNote.trim()) {
        ctx.font = `italic bold ${Math.round(20 * scale)}px Georgia, serif`;
        const noteY = state.layout === 'grid4r' ? dim.h - 92 : dim.h - 54;
        ctx.fillText(state.customNote.trim(), dim.w / 2, noteY);
      }

      if (state.showDate) {
        const showOnPng = state.frame === 'korean' || state.layout === 'grid4r' || Boolean(state.customNote.trim());
        const dateY = state.layout === 'grid4r' ? dim.h - 52 : state.frame === 'korean' ? dim.h - 70 : dim.h - 24;
        if (state.frame === 'korean' || state.layout === 'grid4r' || showOnPng) {
          ctx.font = `bold ${Math.round(15 * scale)}px "Courier New", monospace`;
          ctx.fillText(getFormattedDate(), dim.w / 2, dateY);
        }
      }
      ctx.restore();
    }

    // Layer 4: Draggable Stickers
    state.stickers.forEach((st) => {
      ctx.save();
      ctx.font = `${st.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.emoji, st.x, st.y);

      if (showSelectionRing && st.id === state.selectedStickerId) {
        ctx.strokeStyle = '#ff6da8';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        const r = st.size * 0.65;
        ctx.strokeRect(st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.restore();
    });
  }

  // --- Interactive Sticker Drag & Drop ---
  function getCanvasCoords(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function addSticker(emoji) {
    const dim = DIMENSIONS[state.layout];
    const jitter = (Math.random() - 0.5) * 90;
    const sticker = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      emoji,
      x: dim.w / 2 + jitter,
      y: dim.h * 0.48 + jitter,
      size: dim.w === 1200 ? 110 : 68,
    };
    state.stickers.push(sticker);
    selectSticker(sticker.id);
    renderCompositeCanvas(dom.editorCanvas, true);
  }

  function selectSticker(id) {
    state.selectedStickerId = id;
    const found = state.stickers.find((s) => s.id === id);
    if (found) {
      dom.selectedStickerTools.classList.remove('hidden');
      dom.stickerSizeSlider.value = String(found.size);
    } else {
      dom.selectedStickerTools.classList.add('hidden');
    }
  }

  function bindStickerPointerEvents() {
    dom.editorCanvas.addEventListener('pointerdown', (e) => {
      const pt = getCanvasCoords(dom.editorCanvas, e.clientX, e.clientY);
      let hit = null;
      for (let i = state.stickers.length - 1; i >= 0; i -= 1) {
        const st = state.stickers[i];
        const half = st.size * 0.65;
        if (Math.abs(pt.x - st.x) <= half && Math.abs(pt.y - st.y) <= half) {
          hit = st;
          break;
        }
      }
      if (hit) {
        state.draggingStickerId = hit.id;
        state.dragOffset = { x: pt.x - hit.x, y: pt.y - hit.y };
        selectSticker(hit.id);
        dom.editorCanvas.setPointerCapture(e.pointerId);
      } else {
        selectSticker(null);
      }
      renderCompositeCanvas(dom.editorCanvas, true);
    });

    dom.editorCanvas.addEventListener('pointermove', (e) => {
      if (!state.draggingStickerId) return;
      const st = state.stickers.find((s) => s.id === state.draggingStickerId);
      if (!st) return;
      const pt = getCanvasCoords(dom.editorCanvas, e.clientX, e.clientY);
      st.x = Math.max(20, Math.min(dom.editorCanvas.width - 20, pt.x - state.dragOffset.x));
      st.y = Math.max(20, Math.min(dom.editorCanvas.height - 20, pt.y - state.dragOffset.y));
      renderCompositeCanvas(dom.editorCanvas, true);
    });

    const endDrag = () => {
      state.draggingStickerId = null;
    };
    dom.editorCanvas.addEventListener('pointerup', endDrag);
    dom.editorCanvas.addEventListener('pointercancel', endDrag);
  }

  // --- GIF / Video Stage ---
  function getGifSequenceIndices() {
    const base = [];
    for (let i = 0; i < state.poseCount; i += 1) base.push(i);
    if (state.gifMode === 'boomerang' && state.poseCount >= 3) {
      for (let i = state.poseCount - 2; i >= 1; i -= 1) base.push(i);
    }
    return base;
  }

  function getGifFilterConfig() {
    const preset = FILTER_PRESETS[state.gifPreset] || FILTER_PRESETS.original;
    return {
      brightness: Math.round((preset.brightness * state.gifBrightness) / 100),
      contrast: Math.round((preset.contrast * state.gifContrast) / 100),
      saturation: preset.saturation,
      warmth: preset.warmth,
      blur: preset.blur,
      hue: preset.hue,
    };
  }

  function drawGifFrameOntoCanvas(targetCanvas, photoIdx) {
    const ctx = targetCanvas.getContext('2d');
    const w = targetCanvas.width;
    const h = targetCanvas.height;
    const photo = state.photos[photoIdx];

    ctx.clearRect(0, 0, w, h);
    if (photo) {
      const filtered = renderFilteredPhotoBuffer(photo, getGifFilterConfig());
      drawImageCover(ctx, filtered, 0, 0, w, h);
    }

    if (state.gifShowOverlay) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      // Cute corner badge & date
      ctx.fillStyle = 'rgba(56, 37, 74, 0.72)';
      ctx.fillRect(20, h - 46, 210, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`DINIBOOTH • ${getFormattedDate()}`, 28, h - 32);

      ctx.fillStyle = 'rgba(255, 109, 168, 0.88)';
      ctx.fillRect(w - 92, 20, 72, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(`POSE ${photoIdx + 1}`, w - 56, 33);
      ctx.restore();
    }
  }

  function startGifPreviewLoop() {
    stopGifPreviewLoop();
    const seq = getGifSequenceIndices();
    if (seq.length === 0) return;

    function tick() {
      const idx = seq[state.gifFrameIdx % seq.length];
      drawGifFrameOntoCanvas(dom.gifPreviewCanvas, idx);
      state.gifFrameIdx = (state.gifFrameIdx + 1) % seq.length;
      state.gifTimerId = setTimeout(tick, state.gifSpeedMs);
    }
    tick();
  }

  function stopGifPreviewLoop() {
    if (state.gifTimerId) {
      clearTimeout(state.gifTimerId);
      state.gifTimerId = null;
    }
  }

  function generateAnimatedGifBlob() {
    const seq = getGifSequenceIndices();
    const w = 400;
    const h = 300;
    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const ctx = offscreen.getContext('2d');

    const frames = seq.map((photoIdx) => {
      drawGifFrameOntoCanvas(offscreen, photoIdx);
      return {
        imageData: ctx.getImageData(0, 0, w, h),
        delayMs: state.gifSpeedMs,
      };
    });

    return window.GifEncoder.encode(frames, w, h);
  }

  async function recordWebmVideo() {
    if (!dom.gifPreviewCanvas.captureStream || typeof MediaRecorder === 'undefined') {
      alert('Browser ini tidak mendukung perekaman video MediaRecorder. Gunakan Download GIF Animasi (.gif)!');
      return;
    }

    dom.downloadWebmBtn.disabled = true;
    dom.downloadWebmBtn.textContent = 'Merekam video (.webm)...';

    const seq = getGifSequenceIndices();
    const stream = dom.gifPreviewCanvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    });

    recorder.start();
    // Play 2 full cycles for a nice shareable loop clip
    for (let cycle = 0; cycle < 2; cycle += 1) {
      for (let i = 0; i < seq.length; i += 1) {
        drawGifFrameOntoCanvas(dom.gifPreviewCanvas, seq[i]);
        await sleep(state.gifSpeedMs);
      }
    }
    recorder.stop();

    const blob = await done;
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `dinibooth-loop-${state.sessionId}.webm`);
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    dom.downloadWebmBtn.disabled = false;
    dom.downloadWebmBtn.textContent = '🎬 Rekam & Unduh Video (.webm)';
  }

  // --- Final Output, QR Code, Print & Save ---
  function blobToDataUrl(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }

  function renderSessionQrCode() {
    if (!state.sessionId) state.sessionId = makeSessionId();
    const base = window.location.origin && window.location.origin !== 'null'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://dinibooth.local/';
    const shareUrl = `${base}#session=${state.sessionId}&frame=${state.frame}&date=${getFormattedDate()}`;

    window.QrGenerator.renderToCanvas(dom.qrCanvas, shareUrl, {
      pixelSize: 220,
      darkColor: '#38254a',
      lightColor: '#ffffff',
    });

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    dom.qrInfoText.textContent = isLocal
      ? `Mode Lokal Aktif (${shareUrl}). Di server cloud/publik, QR mengarah langsung ke halaman unduh sesi ini.`
      : `Scan QR untuk membuka tautan sesi: ${shareUrl}`;
    return shareUrl;
  }

  async function buildFinalOutputs() {
    state.sessionId = makeSessionId();
    state.savedSessionFlag = false;

    // 1. Render Final High-Res PNG Strip (no sticker selection box)
    const exportCanvas = document.createElement('canvas');
    renderCompositeCanvas(exportCanvas, false);
    state.finalStripDataUrl = exportCanvas.toDataURL('image/png', 1.0);
    dom.finalStripImg.src = state.finalStripDataUrl;
    dom.printStripImg.src = state.finalStripDataUrl;

    // 2. Render QR Code
    renderSessionQrCode();

    // 3. Encode GIF89a
    dom.downloadGifBtn.disabled = true;
    dom.gifBuildStatus.textContent = 'Mengompilasi GIF animasi...';
    dom.gifBuildStatus.classList.remove('hidden');

    await sleep(30); // Yield frame so UI paints smoothly
    try {
      if (state.gifUrl) URL.revokeObjectURL(state.gifUrl);
      state.gifBlob = generateAnimatedGifBlob();
      state.gifUrl = URL.createObjectURL(state.gifBlob);
      dom.finalGifImg.src = state.gifUrl;
      dom.gifBuildStatus.classList.add('hidden');
      dom.downloadGifBtn.disabled = false;
    } catch (err) {
      console.error('GIF encode failed:', err);
      dom.gifBuildStatus.textContent = 'Gagal memproses GIF.';
    }

    // 4. Auto-save to IndexedDB if user is logged in
    if (state.user) {
      await saveCurrentSessionToHistory();
    } else {
      dom.saveToHistoryManualBtn.classList.remove('hidden');
    }
  }

  async function saveCurrentSessionToHistory() {
    if (!state.user || state.savedSessionFlag || !state.finalStripDataUrl) return;
    const gifDataUrl = state.gifBlob ? await blobToDataUrl(state.gifBlob) : '';
    const frameLabel = state.customFrameCanvas
      ? 'Custom PNG'
      : state.frame === 'korean'
        ? 'Korean Minimalist'
        : (FRAME_ASSETS[state.frame] ? FRAME_ASSETS[state.frame].label : 'Photo Strip');

    await window.BoothStorage.saveSession({
      id: state.sessionId || makeSessionId(),
      userEmail: state.user.email,
      createdAt: new Date().toISOString(),
      frameName: frameLabel,
      layoutType: state.layout,
      stripDataUrl: state.finalStripDataUrl,
      gifDataUrl,
    });
    state.savedSessionFlag = true;
    await refreshAuthUI();
  }

  function triggerDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function startNewPhotoSession() {
    state.photos = new Array(state.poseCount).fill(null);
    state.stickers = [];
    state.selectedStickerId = null;
    state.customNote = '';
    dom.customNoteInput.value = '';
    state.savedSessionFlag = false;
    goToStep('camera');
  }

  // --- Slider Synchronization ---
  function syncFilterSlidersUI() {
    dom.sliderBrightness.value = String(state.filters.brightness);
    dom.sliderContrast.value = String(state.filters.contrast);
    dom.sliderSaturation.value = String(state.filters.saturation);
    dom.sliderWarmth.value = String(state.filters.warmth);
    dom.sliderBlur.value = String(state.filters.blur);

    dom.valBrightness.textContent = `${state.filters.brightness}%`;
    dom.valContrast.textContent = `${state.filters.contrast}%`;
    dom.valSaturation.textContent = `${state.filters.saturation}%`;
    dom.valWarmth.textContent = `${state.filters.warmth}%`;
    dom.valBlur.textContent = `${state.filters.blur}px`;
  }

  function applyEditorPreset(presetKey) {
    const p = FILTER_PRESETS[presetKey] || FILTER_PRESETS.original;
    state.editorPreset = presetKey;
    state.filters = {
      brightness: p.brightness,
      contrast: p.contrast,
      saturation: p.saturation,
      warmth: p.warmth,
      blur: p.blur,
      hue: p.hue,
    };
    dom.editorFilterPills.querySelectorAll('.filter-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.editorPreset === presetKey);
    });
    syncFilterSlidersUI();
    renderCompositeCanvas(dom.editorCanvas, true);
  }

  // --- Event Bindings ---
  function bindEvents() {
    dom.brandHomeBtn.addEventListener('click', () => goToStep('home'));
    dom.goToFlowBtn.addEventListener('click', () => goToStep('flow'));
    dom.backToHomeFromFlowBtn.addEventListener('click', () => goToStep('home'));
    dom.resetHomeStripsBtn.addEventListener('click', layoutHomeStripsNeatly);
    window.addEventListener('resize', () => {
      if (state.step === 'home') layoutHomeStripsNeatly();
    });

    dom.startNowGuestBtn.addEventListener('click', () => goToStep('camera'));
    dom.homeLoginBtn.addEventListener('click', () => dom.loginModal.classList.remove('hidden'));

    dom.stepNav.querySelectorAll('.step-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        if (!pill.disabled) goToStep(pill.dataset.step);
      });
    });

    dom.soundToggleBtn.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      dom.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
    });

    // Auth & History Modals
    dom.openLoginBtn.addEventListener('click', () => dom.loginModal.classList.remove('hidden'));
    dom.closeLoginModalBtn.addEventListener('click', () => dom.loginModal.classList.add('hidden'));
    dom.avatarColorPicker.querySelectorAll('.color-swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.avatarColorChoice = btn.dataset.avatar;
        dom.avatarColorPicker.querySelectorAll('.color-swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    dom.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      window.BoothStorage.loginUser({
        name: dom.loginNameInput.value,
        email: dom.loginEmailInput.value,
        avatarColor: state.avatarColorChoice,
      });
      dom.loginModal.classList.add('hidden');
      await refreshAuthUI();
      if (state.step === 'result' && !state.savedSessionFlag) {
        await saveCurrentSessionToHistory();
      }
    });

    dom.logoutBtn.addEventListener('click', async () => {
      window.BoothStorage.logoutUser();
      await refreshAuthUI();
    });

    dom.openHistoryBtn.addEventListener('click', async () => {
      await renderHistoryModal();
      dom.historyModal.classList.remove('hidden');
    });
    dom.closeHistoryModalBtn.addEventListener('click', () => dom.historyModal.classList.add('hidden'));

    // Camera Controls
    dom.enableCameraBtn.addEventListener('click', startCamera);
    dom.demoModeBtn.addEventListener('click', startDemoCamera);

    document.querySelectorAll('[data-pose-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isCapturing) return;
        state.poseCount = Number(btn.dataset.poseCount);
        state.photos = state.photos.slice(0, state.poseCount);
        document.querySelectorAll('[data-pose-count]').forEach((b) => b.classList.toggle('active', b === btn));
        renderPoseSlotsUI(-1);
      });
    });

    document.querySelectorAll('[data-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isCapturing) return;
        state.timerSeconds = Number(btn.dataset.timer);
        document.querySelectorAll('[data-timer]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    dom.mirrorToggleBtn.addEventListener('click', () => {
      if (state.isCapturing) return;
      state.mirrored = !state.mirrored;
      applyCameraPreviewStyles();
    });

    dom.switchCameraBtn.addEventListener('click', () => {
      if (state.isCapturing) return;
      state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
      state.mirrored = state.facingMode === 'user';
      applyCameraPreviewStyles();
      if (!state.demoMode) startCamera();
    });

    document.querySelectorAll('[data-cam-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.camFilter = btn.dataset.camFilter;
        document.querySelectorAll('[data-cam-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        applyCameraPreviewStyles();
        // Sync initial editor preset to match chosen camera vibe
        applyEditorPreset(state.camFilter);
      });
    });

    dom.startBoothBtn.addEventListener('click', startCaptureSequence);
    dom.retakeAllBtn.addEventListener('click', resetAllPhotos);
    dom.thumbsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.thumb-retake-btn');
      if (!btn || btn.disabled) return;
      retakeOneSlot(Number(btn.dataset.retakeSlot));
    });
    dom.toFrameStepBtn.addEventListener('click', () => goToStep('frame'));

    // Frame Step Controls
    document.querySelectorAll('[data-layout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.layout = btn.dataset.layout;
        document.querySelectorAll('[data-layout]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCompositeCanvas(dom.framePreviewCanvas, false);
      });
    });

    dom.frameCatalogGrid.querySelectorAll('.frame-card').forEach((card) => {
      card.addEventListener('click', () => selectFrameOption(card.dataset.frame));
    });

    dom.koreanOptionsPanel.querySelectorAll('.color-swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.koreanColor = btn.dataset.kcolor;
        dom.koreanCustomColor.value = state.koreanColor;
        dom.koreanOptionsPanel.querySelectorAll('.color-swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderKoreanCustomThumb();
        renderCompositeCanvas(dom.framePreviewCanvas, false);
      });
    });

    dom.koreanCustomColor.addEventListener('input', (e) => {
      state.koreanColor = e.target.value;
      dom.koreanOptionsPanel.querySelectorAll('.color-swatch-btn').forEach((b) => b.classList.remove('active'));
      renderKoreanCustomThumb();
      renderCompositeCanvas(dom.framePreviewCanvas, false);
    });

    dom.customFrameUpload.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const img = await loadImage(ev.target.result);
          const c = document.createElement('canvas');
          c.width = img.naturalWidth || img.width;
          c.height = img.naturalHeight || img.height;
          c.getContext('2d').drawImage(img, 0, 0);
          state.customFrameCanvas = c;
          state.customFrameSlots = detectTransparentSlots(c);
          state.layout = c.width > c.height * 0.5 ? 'grid4r' : 'strip2x6';
          document.querySelectorAll('[data-layout]').forEach((b) => b.classList.toggle('active', b.dataset.layout === state.layout));
          dom.customFrameName.textContent = file.name;
          dom.clearCustomFrameBtn.classList.remove('hidden');
          renderCompositeCanvas(dom.framePreviewCanvas, false);
        } catch (err) {
          console.warn('Gagal memuat PNG custom:', err);
        }
      };
      reader.readAsDataURL(file);
    });

    dom.clearCustomFrameBtn.addEventListener('click', () => {
      state.customFrameCanvas = null;
      state.customFrameSlots = null;
      dom.customFrameUpload.value = '';
      dom.customFrameName.textContent = 'Belum ada frame custom';
      dom.clearCustomFrameBtn.classList.add('hidden');
      renderCompositeCanvas(dom.framePreviewCanvas, false);
    });

    dom.backToCameraBtn.addEventListener('click', () => goToStep('camera'));
    dom.toEditorStepBtn.addEventListener('click', () => goToStep('editor'));

    // Editor Step Controls
    dom.editorFilterPills.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyEditorPreset(btn.dataset.editorPreset));
    });

    const sliderBindings = [
      [dom.sliderBrightness, 'brightness', dom.valBrightness, '%'],
      [dom.sliderContrast, 'contrast', dom.valContrast, '%'],
      [dom.sliderSaturation, 'saturation', dom.valSaturation, '%'],
      [dom.sliderWarmth, 'warmth', dom.valWarmth, '%'],
      [dom.sliderBlur, 'blur', dom.valBlur, 'px'],
    ];

    sliderBindings.forEach(([input, key, labelEl, unit]) => {
      input.addEventListener('input', () => {
        state.filters[key] = Number(input.value);
        labelEl.textContent = `${state.filters[key]}${unit}`;
        renderCompositeCanvas(dom.editorCanvas, true);
      });
    });

    dom.resetFiltersBtn.addEventListener('click', () => applyEditorPreset('original'));

    dom.stickerPalette.querySelectorAll('.sticker-chip').forEach((btn) => {
      btn.addEventListener('click', () => addSticker(btn.dataset.sticker));
    });

    dom.stickerSizeSlider.addEventListener('input', () => {
      const found = state.stickers.find((s) => s.id === state.selectedStickerId);
      if (found) {
        found.size = Number(dom.stickerSizeSlider.value);
        renderCompositeCanvas(dom.editorCanvas, true);
      }
    });

    dom.deleteSelectedStickerBtn.addEventListener('click', () => {
      if (!state.selectedStickerId) return;
      state.stickers = state.stickers.filter((s) => s.id !== state.selectedStickerId);
      selectSticker(null);
      renderCompositeCanvas(dom.editorCanvas, true);
    });

    dom.clearStickersBtn.addEventListener('click', () => {
      state.stickers = [];
      selectSticker(null);
      renderCompositeCanvas(dom.editorCanvas, true);
    });

    dom.customNoteInput.addEventListener('input', () => {
      state.customNote = dom.customNoteInput.value;
      renderCompositeCanvas(dom.editorCanvas, true);
    });

    dom.showDateCheckbox.addEventListener('change', () => {
      state.showDate = dom.showDateCheckbox.checked;
      renderCompositeCanvas(dom.editorCanvas, true);
    });

    bindStickerPointerEvents();
    dom.backToFrameBtn.addEventListener('click', () => goToStep('frame'));
    dom.toGifStepBtn.addEventListener('click', () => goToStep('gif'));

    // GIF Step Controls
    document.querySelectorAll('[data-gif-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gifSpeedMs = Number(btn.dataset.gifSpeed);
        document.querySelectorAll('[data-gif-speed]').forEach((b) => b.classList.toggle('active', b === btn));
        startGifPreviewLoop();
      });
    });

    document.querySelectorAll('[data-gif-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gifMode = btn.dataset.gifMode;
        document.querySelectorAll('[data-gif-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        startGifPreviewLoop();
      });
    });

    dom.gifFilterPills.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gifPreset = btn.dataset.gifFilter;
        dom.gifFilterPills.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    dom.gifBrightnessSlider.addEventListener('input', () => {
      state.gifBrightness = Number(dom.gifBrightnessSlider.value);
      dom.valGifBrightness.textContent = `${state.gifBrightness}%`;
    });

    dom.gifContrastSlider.addEventListener('input', () => {
      state.gifContrast = Number(dom.gifContrastSlider.value);
      dom.valGifContrast.textContent = `${state.gifContrast}%`;
    });

    dom.gifFrameOverlayToggle.addEventListener('change', () => {
      state.gifShowOverlay = dom.gifFrameOverlayToggle.checked;
    });

    dom.backToEditorBtn.addEventListener('click', () => goToStep('editor'));
    dom.toResultStepBtn.addEventListener('click', () => goToStep('result'));

    // Result Step Controls
    dom.downloadPngBtn.addEventListener('click', () => {
      if (!state.finalStripDataUrl) return;
      triggerDownload(state.finalStripDataUrl, `dinibooth-${state.layout}-${state.frame}-${getFormattedDate().replace(/\./g, '-')}.png`);
    });

    dom.downloadGifBtn.addEventListener('click', () => {
      if (!state.gifUrl) return;
      triggerDownload(state.gifUrl, `dinibooth-anim-${getFormattedDate().replace(/\./g, '-')}.gif`);
    });

    dom.downloadWebmBtn.addEventListener('click', recordWebmVideo);

    dom.regenQrBtn.addEventListener('click', () => {
      state.sessionId = makeSessionId();
      renderSessionQrCode();
    });

    dom.copyShareLinkBtn.addEventListener('click', async () => {
      const link = renderSessionQrCode();
      try {
        await navigator.clipboard.writeText(link);
        dom.copyShareLinkBtn.textContent = '✓ Tersalin!';
        setTimeout(() => { dom.copyShareLinkBtn.textContent = '📋 Salin Link'; }, 1800);
      } catch (_) {
        dom.qrInfoText.textContent = `Salin manual link: ${link}`;
      }
    });

    dom.printPhotoBtn.addEventListener('click', () => {
      document.body.classList.toggle('print-layout-4r', state.layout === 'grid4r');
      dom.printStripImg.src = state.finalStripDataUrl;
      window.print();
    });

    dom.saveToHistoryManualBtn.addEventListener('click', () => {
      dom.loginModal.classList.remove('hidden');
    });

    dom.retakeSessionBtn.addEventListener('click', startNewPhotoSession);
    dom.backToGifBtn.addEventListener('click', () => goToStep('gif'));
  }

  // --- Init ---
  async function init() {
    bindEvents();
    applyCameraPreviewStyles();
    syncFilterSlidersUI();
    renderPoseSlotsUI(-1);
    await refreshAuthUI();
    await preloadPngFrames();
  }

  init();
})();


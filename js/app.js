/**
 * CuteBooth Editorial Photobooth — Complete Client-Side Studio
 * Flow: 1) Login Email (Required) -> 2) Alur -> 3) Ukuran & Frame -> 4) Kamera (Live Filter Saved)
 *       -> 5) Edit Filter Manual & Stiker -> 6) Video/GIF -> 7) Hasil (QR, Print, Profil & Riwayat).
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
    'choco-bear': {
      label: 'Choco Bear',
      src: 'assets/frames/frame-choco-bear.png',
      slotType: 'custom',
      chromaClean: false,
      poseCount: 4,
      fixedPoseCount: true,
      nativeDim: { w: 548, h: 1071 },
      slots: [
        { x: 133, y: 38, w: 319, h: 221 },
        { x: 133, y: 287, w: 317, h: 221 },
        { x: 133, y: 534, w: 317, h: 222 },
        { x: 138, y: 788, w: 315, h: 217 },
      ],
    },
    'airmail-memories': {
      label: 'Airmail Memories',
      src: 'assets/frames/frame-airmail-memories.png',
      slotType: 'custom',
      chromaClean: false,
      poseCount: 3,
      fixedPoseCount: true,
      nativeDim: { w: 493, h: 1268 },
      slots: [
        { x: 49, y: 55, w: 398, h: 276 },
        { x: 49, y: 373, w: 399, h: 263 },
        { x: 50, y: 677, w: 399, h: 254 },
      ],
    },
    'burgundy-ticket': {
      label: 'Burgundy Ticket',
      src: 'assets/frames/frame-burgundy-ticket.png',
      slotType: 'custom',
      chromaClean: false,
      poseCount: 3,
      fixedPoseCount: true,
      nativeDim: { w: 379, h: 1104 },
      slots: [
        { x: 45, y: 288, w: 293, h: 174, shape: 'ellipse' },
        { x: 48, y: 482, w: 290, h: 173, shape: 'ellipse' },
        { x: 52, y: 677, w: 286, h: 170, shape: 'ellipse' },
      ],
    },
    'hollywood-film': {
      label: 'Hollywood Film',
      src: 'assets/frames/frame-hollywood-film.png',
      slotType: 'custom',
      chromaClean: false,
      poseCount: 3,
      fixedPoseCount: true,
      nativeDim: { w: 620, h: 1261 },
      slots: [
        { x: 134, y: 97, w: 325, h: 339 },
        { x: 134, y: 462, w: 325, h: 318 },
        { x: 134, y: 807, w: 325, h: 320 },
      ],
    },
    receipt: { label: 'Snap Receipt', src: 'assets/frames/Code_Generated_Image.png', slotType: 'png', chromaClean: true, poseCount: 4 },
    coquette: { label: 'Coquette Ribbon', src: 'assets/frames/Code_Generated_Image (1).png', slotType: 'png', chromaClean: true, poseCount: 4 },
    y2k: { label: 'Y2K Cyber Chrome', src: 'assets/frames/Code_Generated_Image (2).png', slotType: 'png', chromaClean: true, poseCount: 4 },
    newspaper: { label: 'The Daily Snap', src: 'assets/frames/Code_Generated_Image (3).png', slotType: 'png', chromaClean: true, poseCount: 4 },
    'coquette-svg': { label: 'Coquette Lace', src: 'assets/frames/coquette-ribbon.svg', slotType: 'svg', chromaClean: false, poseCount: 4 },
    'y2k-svg': { label: 'Y2K Pixel Kawaii', src: 'assets/frames/y2k-pixel-kawaii.svg', slotType: 'svg', chromaClean: false, poseCount: 4 },
    'film-svg': { label: 'Vintage Film Roll', src: 'assets/frames/vintage-film-roll.svg', slotType: 'svg', chromaClean: false, poseCount: 4 },
    'korean-sage-svg': { label: 'Korean Sage', src: 'assets/frames/korean-minimalist.svg', slotType: 'svg', chromaClean: false, poseCount: 4 },
    'korean-cream-svg': { label: 'Korean Cream', src: 'assets/frames/korean-minimalist-cream.svg', slotType: 'svg', chromaClean: false, poseCount: 4 },
  };

  const FILTER_PRESETS = {
    original: { label: 'Original', brightness: 100, contrast: 100, saturation: 100, warmth: 0, blur: 0, hue: 0 },
    'soft-glow': { label: 'Soft Glow', brightness: 109, contrast: 95, saturation: 112, warmth: 12, blur: 0.5, hue: 0 },
    'bw-contrast': { label: 'B&W High Contrast', brightness: 104, contrast: 138, saturation: 0, warmth: 0, blur: 0, hue: 0 },
    'vintage-warm': { label: 'Vintage Warm 90s', brightness: 98, contrast: 106, saturation: 120, warmth: 36, blur: 0, hue: -6 },
    'cool-y2k': { label: 'Cool Y2K', brightness: 105, contrast: 112, saturation: 115, warmth: 0, blur: 0, hue: 12 },
  };

  // Updated sequential flow: Frame selection comes BEFORE Camera!
  const STEP_ORDER = ['home', 'flow', 'frame', 'camera', 'editor', 'gif', 'result'];
  const ALL_VIEWS = [...STEP_ORDER, 'profile'];

  // --- Application State ---
  const state = {
    step: 'home',
    user: null,
    avatarColorChoice: '#ff85b3',
    avatarColorPicked: false,
    pendingStepAfterLogin: null,

    // Frame & Layout (selected first before Camera)
    layout: 'strip2x6',
    frame: 'choco-bear',
    koreanColor: '#C8D7C2',
    cleanedFrames: {},
    customFrameCanvas: null,
    customFrameSlots: null,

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

    // Manual Filter & Decorations (Editor Stage)
    editorPreset: 'original',
    filters: {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      blur: 0,
      hue: 0,
    },
    stickers: [],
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

    // Result & Lightbox
    sessionId: '',
    finalStripDataUrl: '',
    shareDownloadUrl: '',
    savedSessionFlag: false,
    lightboxItem: null,
  };

  // --- DOM References ---
  const $ = (id) => document.getElementById(id);

  const dom = {
    flashOverlay: $('flashOverlay'),
    brandHomeBtn: $('brandHomeBtn'),
    stepNav: $('stepNav'),
    soundToggleBtn: $('soundToggleBtn'),
    soundIcon: $('soundIcon'),

    // Navbar & Auth
    navFlowLink: $('navFlowLink'),
    navFrameLink: $('navFrameLink'),
    navHistoryLink: $('navHistoryLink'),
    openLoginBtn: $('openLoginBtn'),
    authLoggedOut: $('authLoggedOut'),
    authLoggedIn: $('authLoggedIn'),
    userAvatar: $('userAvatar'),
    userNameLabel: $('userNameLabel'),
    historyCountBadge: $('historyCountBadge'),
    openProfilePageBtn: $('openProfilePageBtn'),
    logoutBtn: $('logoutBtn'),

    // Home & Alur
    homeStartPhotoBtn: $('homeStartPhotoBtn'),
    quickEmailForm: $('quickEmailForm'),
    quickEmailInput: $('quickEmailInput'),
    quickEmailFeedback: $('quickEmailFeedback'),
    flowStartPhotoBtn: $('flowStartPhotoBtn'),
    flowLoginBtn: $('flowLoginBtn'),
    backToHomeFromFlowBtn: $('backToHomeFromFlowBtn'),

    // Frame (Step 3 - Before Camera)
    frameCatalogGrid: $('frameCatalogGrid'),
    koreanCustomThumbCanvas: $('koreanCustomThumbCanvas'),
    koreanOptionsPanel: $('koreanOptionsPanel'),
    koreanCustomColor: $('koreanCustomColor'),
    customFrameUpload: $('customFrameUpload'),
    customFrameName: $('customFrameName'),
    clearCustomFrameBtn: $('clearCustomFrameBtn'),
    framePreviewCanvas: $('framePreviewCanvas'),
    frameCanvasWrapper: $('frameCanvasWrapper'),
    backToFlowBtn: $('backToFlowBtn'),
    toCameraStepBtn: $('toCameraStepBtn'),

    // Camera (Step 4 - After Frame)
    shotProgress: $('shotProgress'),
    activeFrameInfoBadge: $('activeFrameInfoBadge'),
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
    backToFrameFromCamBtn: $('backToFrameFromCamBtn'),
    toEditorStepBtn: $('toEditorStepBtn'),

    // Editor (Step 5)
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
    backToCameraBtn: $('backToCameraBtn'),
    toGifStepBtn: $('toGifStepBtn'),

    // GIF (Step 6)
    gifFilterPills: $('gifFilterPills'),
    gifBrightnessSlider: $('gifBrightnessSlider'),
    gifContrastSlider: $('gifContrastSlider'),
    valGifBrightness: $('valGifBrightness'),
    valGifContrast: $('valGifContrast'),
    gifFrameOverlayToggle: $('gifFrameOverlayToggle'),
    gifPreviewCanvas: $('gifPreviewCanvas'),
    backToEditorBtn: $('backToEditorBtn'),
    toResultStepBtn: $('toResultStepBtn'),

    // Result (Step 7)
    finalStripImg: $('finalStripImg'),
    finalGifImg: $('finalGifImg'),
    gifBuildStatus: $('gifBuildStatus'),
    downloadPngBtn: $('downloadPngBtn'),
    downloadGifBtn: $('downloadGifBtn'),
    downloadWebmBtn: $('downloadWebmBtn'),
    qrCanvas: $('qrCanvas'),
    qrLoadingBox: $('qrLoadingBox'),
    qrInfoText: $('qrInfoText'),
    downloadQrBtn: $('downloadQrBtn'),
    copyShareLinkBtn: $('copyShareLinkBtn'),
    toastBanner: $('toastBanner'),
    printPhotoBtn: $('printPhotoBtn'),
    retakeSessionBtn: $('retakeSessionBtn'),
    backToGifBtn: $('backToGifBtn'),
    viewProfileHistoryBtn: $('viewProfileHistoryBtn'),

    // Profile & History Dedicated Page
    profileBackHomeBtn: $('profileBackHomeBtn'),
    profilePageAvatar: $('profilePageAvatar'),
    profilePageName: $('profilePageName'),
    profilePageEmail: $('profilePageEmail'),
    profilePageStats: $('profilePageStats'),
    profileStartNewBtn: $('profileStartNewBtn'),
    profileLogoutBtn: $('profileLogoutBtn'),
    profileHistoryGrid: $('profileHistoryGrid'),

    // Modals & Print
    loginModal: $('loginModal'),
    closeLoginModalBtn: $('closeLoginModalBtn'),
    loginSubtitleText: $('loginSubtitleText'),
    loginForm: $('loginForm'),
    loginErrorMsg: $('loginErrorMsg'),
    loginNameInput: $('loginNameInput'),
    loginEmailInput: $('loginEmailInput'),
    avatarColorPicker: $('avatarColorPicker'),
    lightboxModal: $('lightboxModal'),
    closeLightboxBtn: $('closeLightboxBtn'),
    lightboxStripImg: $('lightboxStripImg'),
    lightboxGifBox: $('lightboxGifBox'),
    lightboxGifImg: $('lightboxGifImg'),
    lightboxDownloadPngBtn: $('lightboxDownloadPngBtn'),
    lightboxDownloadGifBtn: $('lightboxDownloadGifBtn'),
    lightboxPrintBtn: $('lightboxPrintBtn'),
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
    if (!f) return 'none';
    const isDefault =
      f.brightness === 100 &&
      f.contrast === 100 &&
      f.saturation === 100 &&
      f.warmth === 0 &&
      f.blur === 0 &&
      !f.hue;
    if (isDefault) return 'none';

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
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
  }

  function getActiveFrameLabel() {
    if (state.customFrameCanvas) return 'Custom PNG';
    if (state.frame === 'korean') return 'Korean Custom';
    return FRAME_ASSETS[state.frame] ? FRAME_ASSETS[state.frame].label : 'Photo Strip';
  }

  function updateActiveFrameBadge() {
    if (!dom.activeFrameInfoBadge) return;
    const layoutLabel = state.layout === 'grid4r' ? 'Kartu 4R' : 'Strip';
    dom.activeFrameInfoBadge.textContent = `Frame: ${getActiveFrameLabel()} • ${state.poseCount} Foto (${layoutLabel})`;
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
      // Audio blocked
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

  // --- Frame PNG/SVG Loader & Chroma-Green Cleaner ---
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

  async function preloadFrameAssets() {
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
    renderCompositeCanvas(dom.framePreviewCanvas, false);
  }

  function renderKoreanCustomThumb() {
    const c = dom.koreanCustomThumbCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    const bg = state.koreanColor || '#C8D7C2';
    const darkBg = isDarkHex(bg);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.45)' : 'rgba(122,22,36,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, c.width - 10, c.height - 10);

    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = darkBg ? '#2f2f35' : '#ffffff';
      ctx.fillRect(10, 22 + i * 74, c.width - 20, 66);
      ctx.strokeRect(10, 22 + i * 74, c.width - 20, 66);
    }

    ctx.fillStyle = darkBg ? '#ffffff' : '#7A1624';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CUSTOM', c.width / 2, c.height - 20);
  }

  function syncPoseCountButtons(count) {
    state.poseCount = count;
    state.photos = state.photos.slice(0, state.poseCount);
    document.querySelectorAll('[data-pose-count]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.poseCount) === state.poseCount);
    });
    renderPoseSlotsUI(-1);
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

    const assetMeta = FRAME_ASSETS[frameKey];
    if (assetMeta && assetMeta.poseCount && state.layout === 'strip2x6') {
      syncPoseCountButtons(assetMeta.poseCount);
    }

    updateActiveFrameBadge();
    renderCompositeCanvas(dom.framePreviewCanvas, false);
  }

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

  // --- Navigation & Step Management (Strict Login Gate — No Guest Mode) ---
  function allPosesCaptured() {
    return (
      state.photos.length === state.poseCount &&
      state.photos.slice(0, state.poseCount).every(Boolean)
    );
  }

  function updateStepNavAccessibility() {
    const curIdx = STEP_ORDER.indexOf(state.step);
    const loggedIn = Boolean(state.user);
    const hasPhotos = allPosesCaptured();

    dom.stepNav.querySelectorAll('.step-pill').forEach((pill) => {
      const target = pill.dataset.step;
      const idx = STEP_ORDER.indexOf(target);
      pill.classList.toggle('active', target === state.step);
      pill.classList.toggle('completed', curIdx >= 0 && idx < curIdx);

      // Step 3 (frame) and Step 4 (camera) require login; Steps 5-7 also require all poses captured
      const needsLogin = idx >= 2 && !loggedIn;
      const needsPhotos = idx >= 4 && !hasPhotos;
      pill.disabled = needsLogin || needsPhotos;
    });
  }

  function goToStep(stepName) {
    if (!ALL_VIEWS.includes(stepName)) return;

    // Require email login for frame, camera, editor, gif, result, and profile
    if (stepName !== 'home' && stepName !== 'flow' && !state.user) {
      state.pendingStepAfterLogin = stepName === 'profile' ? 'profile' : 'frame';
      openLoginModal('Silakan masuk dengan email terlebih dahulu untuk memulai sesi foto.');
      return;
    }

    // Require captured poses before editor, gif, result
    if (['editor', 'gif', 'result'].includes(stepName) && !allPosesCaptured()) {
      stepName = 'camera';
    }

    state.step = stepName;
    document.querySelectorAll('.stage-view').forEach((el) => {
      el.classList.toggle('active', el.id === `stage-${stepName}`);
    });

    updateStepNavAccessibility();

    if (stepName !== 'gif') {
      stopGifPreviewLoop();
    }

    if (stepName === 'frame') {
      renderCompositeCanvas(dom.framePreviewCanvas, false);
    } else if (stepName === 'camera') {
      updateActiveFrameBadge();
      if (!state.cameraReady) {
        startCamera();
      }
      renderPoseSlotsUI();
    } else if (stepName === 'editor') {
      renderCompositeCanvas(dom.editorCanvas, true);
    } else if (stepName === 'gif') {
      startGifPreviewLoop();
    } else if (stepName === 'result') {
      buildFinalOutputs();
    } else if (stepName === 'profile') {
      renderProfilePage();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Auth & Dedicated Profile + History Page ---
  async function refreshAuthUI() {
    state.user = window.BoothStorage.getUser();
    if (state.user) {
      dom.authLoggedOut.classList.add('hidden');
      dom.authLoggedIn.classList.remove('hidden');
      dom.userAvatar.textContent = (state.user.name[0] || 'C').toUpperCase();
      dom.userAvatar.style.background = state.user.avatarColor || '#ff85b3';
      dom.userNameLabel.textContent = state.user.name;
      if (dom.flowLoginBtn) dom.flowLoginBtn.classList.add('hidden');

      const items = await window.BoothStorage.listSessions(state.user.email);
      dom.historyCountBadge.textContent = String(items.length);
    } else {
      dom.authLoggedOut.classList.remove('hidden');
      dom.authLoggedIn.classList.add('hidden');
      if (dom.flowLoginBtn) dom.flowLoginBtn.classList.remove('hidden');
    }
    updateStepNavAccessibility();
  }

  async function renderProfilePage() {
    if (!state.user) {
      goToStep('home');
      openLoginModal('Silakan masuk dengan email untuk membuka halaman Profil & Riwayat Foto.');
      return;
    }

    const items = await window.BoothStorage.listSessions(state.user.email);
    dom.historyCountBadge.textContent = String(items.length);

    dom.profilePageAvatar.textContent = (state.user.name[0] || 'C').toUpperCase();
    dom.profilePageAvatar.style.background = state.user.avatarColor || '#ff85b3';
    dom.profilePageName.textContent = state.user.name;
    dom.profilePageEmail.textContent = state.user.email;
    dom.profilePageStats.textContent = `${items.length} foto tersimpan`;

    dom.profileHistoryGrid.innerHTML = '';
    if (items.length === 0) {
      dom.profileHistoryGrid.innerHTML =
        '<p class="helper-text">Belum ada foto tersimpan untuk akun email ini. Selesaikan satu sesi foto dan hasilmu akan tersimpan otomatis di sini!</p>';
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'history-item';

      const img = document.createElement('img');
      img.src = item.stripDataUrl;
      img.alt = item.frameName || 'Photo Strip CuteBooth';

      const meta = document.createElement('div');
      meta.className = 'history-meta';
      const dt = new Date(item.createdAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      meta.textContent = `${item.frameName} • ${dt}`;

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'icon-chip';
      viewBtn.textContent = '👁 Lihat';
      viewBtn.addEventListener('click', () => openLightbox(item));

      const dlPng = document.createElement('button');
      dlPng.type = 'button';
      dlPng.className = 'icon-chip';
      dlPng.textContent = '⬇ PNG';
      dlPng.addEventListener('click', () => triggerDownload(item.stripDataUrl, `cutebooth-${item.id}.png`));

      actions.append(viewBtn, dlPng);

      if (item.gifDataUrl) {
        const dlGif = document.createElement('button');
        dlGif.type = 'button';
        dlGif.className = 'icon-chip';
        dlGif.textContent = '⬇ GIF';
        dlGif.addEventListener('click', () => triggerDownload(item.gifDataUrl, `cutebooth-${item.id}.gif`));
        actions.appendChild(dlGif);
      }

      const printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.className = 'icon-chip';
      printBtn.textContent = '🖨 Cetak';
      printBtn.addEventListener('click', () => printStripDataUrl(item.stripDataUrl, item.layoutType));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-chip';
      delBtn.textContent = '🗑️ Hapus';
      delBtn.addEventListener('click', async () => {
        await window.BoothStorage.deleteSession(item.id, state.user.email);
        await renderProfilePage();
      });

      actions.append(printBtn, delBtn);
      card.append(img, meta, actions);
      dom.profileHistoryGrid.appendChild(card);
    });
  }

  function openLightbox(item) {
    state.lightboxItem = item;
    dom.lightboxStripImg.src = item.stripDataUrl;
    if (item.gifDataUrl) {
      dom.lightboxGifImg.src = item.gifDataUrl;
      dom.lightboxGifBox.classList.remove('hidden');
      dom.lightboxDownloadGifBtn.classList.remove('hidden');
    } else {
      dom.lightboxGifBox.classList.add('hidden');
      dom.lightboxDownloadGifBtn.classList.add('hidden');
    }
    dom.lightboxModal.classList.remove('hidden');
  }

  function closeLightbox() {
    dom.lightboxModal.classList.add('hidden');
    state.lightboxItem = null;
  }

  function printStripDataUrl(dataUrl, layoutType) {
    if (!dataUrl) return;
    document.body.classList.toggle('print-layout-4r', layoutType === 'grid4r');
    dom.printStripImg.src = dataUrl;
    window.print();
  }

  // --- Camera Engine (with Simulation fallback if hardware webcam absent) ---
  async function startCamera() {
    stopDemoCamera();
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraPrompt('Browser tidak mendukung WebRTC getUserMedia (memerlukan HTTPS atau localhost). Gunakan kamera simulasi jika perangkat tanpa webcam.');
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
          ? 'Izin kamera ditolak. Beri izin kamera di browser atau gunakan kamera simulasi.'
          : 'Webcam tidak ditemukan / sedang dipakai aplikasi lain. Silakan pakai kamera simulasi untuk lanjut memotret!';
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
    dom.vfRec.textContent = '● SIMULASI';
    dom.camStatusBadge.textContent = 'Kamera simulasi aktif! Klik Mulai Foto ✨';

    const ctx = dom.demoVideoCanvas.getContext('2d');
    const w = dom.demoVideoCanvas.width;
    const h = dom.demoVideoCanvas.height;

    function loop(ts) {
      if (!state.demoMode) return;
      const t = ts * 0.0016;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#ffd6e3');
      grad.addColorStop(0.5, '#fff9f5');
      grad.addColorStop(1, '#c5cbff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 6; i += 1) {
        const bx = ((i + 0.5) / 6) * w + Math.sin(t + i) * 20;
        const by = 110 + Math.cos(t * 1.1 + i) * 45 + (i % 2) * 190;
        ctx.beginPath();
        ctx.arc(bx, by, 24 + (i % 3) * 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.fill();
      }

      const cx = w / 2;
      const cy = h / 2 + 12 + Math.sin(t * 2) * 8;
      ctx.strokeStyle = '#7A1624';
      ctx.lineWidth = 5;

      // Shoulders
      ctx.fillStyle = '#fbb69b';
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
      ctx.fillStyle = 'rgba(214, 40, 40, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx - 40, cy + 6, 15, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7A1624';
      ctx.beginPath();
      ctx.arc(cx - 26, cy - 16, 7.5, 0, Math.PI * 2);
      ctx.arc(cx + 26, cy - 16, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy + 4, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Bow
      ctx.fillStyle = '#d62828';
      ctx.beginPath();
      ctx.ellipse(cx - 20, cy - 90, 18, 11, -0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 20, cy - 90, 18, 11, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(122,22,36,0.72)';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CUTEBOOTH SIMULASI ✿', cx, h - 22);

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

  /**
   * CRITICAL FIX: Apply BOTH mirror transform AND the active live camera filter
   * (`ctx.filter`) directly before `ctx.drawImage(...)` so the captured photo
   * permanently retains the chosen live filter!
   */
  function captureRawPoseCanvas() {
    const src = state.demoMode ? dom.demoVideoCanvas : dom.cameraVideo;
    const w = state.demoMode ? src.width : src.videoWidth || 640;
    const h = state.demoMode ? src.height : src.videoHeight || 480;
    const preset = FILTER_PRESETS[state.camFilter] || FILTER_PRESETS.original;
    const filterCss = buildFilterString(preset);

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const canCss = supportsCanvasFilter();

    ctx.save();
    if (state.mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    if (canCss) {
      ctx.filter = filterCss;
    }
    ctx.drawImage(src, 0, 0, w, h);
    ctx.restore();

    if (!canCss && state.camFilter !== 'original') {
      applyPixelFilterFallback(ctx, w, h, preset);
    }
    return c;
  }

  // --- Camera Slots & Countdown ---
  function renderPoseSlotsUI(activeSlot = -1) {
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
    dom.toEditorStepBtn.disabled = state.isCapturing || !complete;
    dom.startBoothLabel.textContent = complete
      ? `Foto Ulang (${state.poseCount} Pose)`
      : `Mulai Foto (${state.poseCount} Pose)`;

    updateStepNavAccessibility();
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
      dom.camStatusBadge.textContent = 'Semua pose selesai! Klik "Lanjut Edit Foto →" ✨';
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
    const filterStr = buildFilterString(filterObj);
    if (filterStr === 'none') return rawCanvas;

    const out = document.createElement('canvas');
    out.width = rawCanvas.width;
    out.height = rawCanvas.height;
    const ctx = out.getContext('2d');
    const canCss = supportsCanvasFilter();

    if (canCss) {
      ctx.filter = filterStr;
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

    ctx.save();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    slots.forEach((s) => ctx.rect(s.x, s.y, s.w, s.h));
    ctx.fill('evenodd');

    ctx.strokeStyle = subInk;
    ctx.lineWidth = w === 1200 ? 3 : 1.8;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    if (w === 1200) {
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText('CUTEBOOTH • 4R', w / 2, 120);
      ctx.font = '24px sans-serif';
      ctx.fillStyle = subInk;
      ctx.fillText('MINIMALIST EDITION', w / 2, 165);
    } else {
      ctx.font = '600 18px sans-serif';
      ctx.fillText('CUTEBOOTH 4CUT', w / 2, 74);
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('PHOTOMATIC', w / 2, h - 135);
      ctx.font = '15px sans-serif';
      ctx.fillStyle = subInk;
      ctx.fillText('MINIMALIST EDITION', w / 2, h - 104);
    }
    ctx.restore();
  }

  function drawThemed4RFrame(ctx, slots) {
    const w = 1200;
    const h = 1800;
    const palettes = {
      'choco-bear': { bg: '#4E342E', ink: '#FFF8F0', accent: '#D7CCC8', title: '🧸 CHOCO BEAR 🧸', sub: 'CUTEBOOTH • 4R EDITION' },
      'airmail-memories': { bg: '#F4EFE6', ink: '#1D3557', accent: '#D62828', title: '✈ AIRMAIL MEMORIES', sub: 'A DAY TO REMEMBER • 4R' },
      'burgundy-ticket': { bg: '#6B0F1A', ink: '#FFF8F0', accent: '#F3C6C6', title: 'CAPTURING MOMENTS', sub: 'ADMIT ONE • 4R EDITION' },
      'hollywood-film': { bg: '#8B0000', ink: '#FFF8F0', accent: '#FFD166', title: '★ HOLLYWOOD FILM ★', sub: 'ADMIT ONE • 4R EDITION' },
      receipt: { bg: '#F5F3EE', ink: '#1E1E1E', accent: '#1E1E1E', title: '★ SNAP RECEIPT ★', sub: 'CUTEBOOTH STUDIO • 4R COPY' },
      coquette: { bg: '#FFE8F0', ink: '#A83862', accent: '#FF7DA8', title: '🎀 Sweet Memories 🎀', sub: 'COQUETTE EDITION • 4R' },
      y2k: { bg: '#D6ECFF', ink: '#3B2B5E', accent: '#FF7EC4', title: '★ CUTE_BOOTH.EXE ★', sub: 'Y2K CYBER CHROME • 4R' },
      newspaper: { bg: '#EAE4D7', ink: '#1D1C1A', accent: '#C42828', title: 'THE DAILY SNAP', sub: 'SPECIAL 4R EDITION • VOL. 2026' },
      'coquette-svg': { bg: '#FFD6E0', ink: '#C93B6B', accent: '#FF85B0', title: '♡ sweet memories ♡', sub: 'COQUETTE LACE • 4R' },
      'y2k-svg': { bg: '#A0E7E5', ink: '#4D3B6B', accent: '#FF7EB6', title: '★ Y2K PIXEL KAWAII ★', sub: 'CUTEBOOTH 4R EDITION' },
      'film-svg': { bg: '#181818', ink: '#FF8C42', accent: '#FF8C42', title: '35mm PHOTO ROLL', sub: 'KODAK 400 • 4R PRINT' },
      'korean-sage-svg': { bg: '#C8D7C2', ink: '#2E3A2C', accent: '#4D5E4A', title: 'CUTEBOOTH', sub: 'SAGE MINIMAL • 4R' },
      'korean-cream-svg': { bg: '#FAF5EB', ink: '#463E34', accent: '#8C7E6A', title: 'CUTEBOOTH', sub: 'CREAM MINIMAL • 4R' },
    };
    const p = palettes[state.frame] || palettes.receipt;

    ctx.save();
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    slots.forEach((s) => ctx.rect(s.x, s.y, s.w, s.h));
    ctx.fill('evenodd');

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    ctx.lineWidth = 4;
    ctx.strokeStyle = p.ink;
    slots.forEach((s) => ctx.strokeRect(s.x, s.y, s.w, s.h));

    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.font = state.frame === 'coquette' ? 'italic bold 56px Georgia, serif' : 'bold 54px "Courier New", monospace';
    ctx.fillText(p.title, w / 2, 128);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = p.accent;
    ctx.fillText(p.sub, w / 2, 178);

    ctx.fillStyle = p.ink;
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.fillText('CUTEBOOTH MEMORIES ♡', w / 2, h - 140);
    ctx.restore();
  }

  // --- Master Canvas Compositor ---
  function getActiveDimensions() {
    if (state.customFrameCanvas) {
      return { w: state.customFrameCanvas.width, h: state.customFrameCanvas.height };
    }
    if (state.layout === 'grid4r') {
      return DIMENSIONS.grid4r;
    }
    const assetMeta = FRAME_ASSETS[state.frame];
    if (assetMeta && assetMeta.nativeDim) {
      return assetMeta.nativeDim;
    }
    return DIMENSIONS.strip2x6;
  }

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
    if (assetMeta && assetMeta.slots) {
      return assetMeta.slots;
    }
    if (assetMeta && assetMeta.slotType === 'svg') {
      return SVG_SLOTS_2X6;
    }
    return PNG_SLOTS_2X6;
  }

  function renderCompositeCanvas(canvas, showSelectionRing) {
    if (!canvas) return;
    const dim = getActiveDimensions();
    canvas.width = dim.w;
    canvas.height = dim.h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, dim.w, dim.h);

    [dom.frameCanvasWrapper, dom.editorCanvasWrapper].forEach((wrap) => {
      if (wrap) wrap.classList.toggle('is-4r', state.layout === 'grid4r');
    });

    const slots = getActiveSlots();
    const activePhotos = state.photos.slice(0, state.poseCount);
    const assetMeta = FRAME_ASSETS[state.frame];
    const hasDieCutOuter = Boolean(!state.customFrameCanvas && state.layout === 'strip2x6' && assetMeta && assetMeta.nativeDim);

    if (!hasDieCutOuter) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, dim.w, dim.h);
    }

    slots.forEach((slot, idx) => {
      ctx.save();
      if (slot.shape === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(
          slot.x + slot.w / 2,
          slot.y + slot.h / 2,
          slot.w / 2,
          slot.h / 2,
          0,
          0,
          Math.PI * 2
        );
        ctx.closePath();
      } else {
        drawRoundedRect(ctx, slot.x, slot.y, slot.w, slot.h, 4);
      }
      ctx.clip();

      const photo = activePhotos[idx];
      if (photo) {
        const filtered = renderFilteredPhotoBuffer(photo, state.filters);
        drawImageCover(ctx, filtered, slot.x, slot.y, slot.w, slot.h);
      } else if (state.poseCount === 3 && idx === 3) {
        ctx.fillStyle = state.frame === 'coquette' ? '#FFE1EC' : '#FFF3EC';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
        ctx.fillStyle = '#7A1624';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText('3-POSE SPECIAL ♡', slot.x + slot.w / 2, slot.y + slot.h / 2 - 14);
        ctx.font = '18px "Courier New", monospace';
        ctx.fillText(getFormattedDate(), slot.x + slot.w / 2, slot.y + slot.h / 2 + 22);
      } else {
        ctx.fillStyle = '#FFF3EC';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
        ctx.fillStyle = '#8E515B';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `bold ${dim.w >= 1000 ? 36 : Math.round(dim.w * 0.044)}px sans-serif`;
        ctx.fillText(`POSE ${idx + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
      }
      ctx.restore();
    });

    if (state.customFrameCanvas) {
      ctx.drawImage(state.customFrameCanvas, 0, 0, dim.w, dim.h);
    } else if (state.layout === 'strip2x6' && FRAME_ASSETS[state.frame] && state.cleanedFrames[state.frame]) {
      ctx.drawImage(state.cleanedFrames[state.frame], 0, 0, dim.w, dim.h);
    } else if (state.frame === 'korean') {
      drawKoreanMinimalistFrame(ctx, dim.w, dim.h, slots);
    } else {
      drawThemed4RFrame(ctx, slots);
    }

    const isDarkKorean = state.frame === 'korean' && isDarkHex(state.koreanColor) && !state.customFrameCanvas;
    const textColor = isDarkKorean ? '#F7F5F0' : '#7A1624';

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

    state.stickers.forEach((st) => {
      ctx.save();
      ctx.font = `${st.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.emoji, st.x, st.y);

      if (showSelectionRing && st.id === state.selectedStickerId) {
        ctx.strokeStyle = '#d62828';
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
    const dim = getActiveDimensions();
    const jitter = (Math.random() - 0.5) * 90;
    const sticker = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      emoji,
      x: dim.w / 2 + jitter,
      y: dim.h * 0.48 + jitter,
      size: Math.round(dim.w * 0.11),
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

  // --- GIF / Video Studio ---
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
      ctx.strokeStyle = 'rgba(255, 249, 245, 0.88)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      ctx.fillStyle = 'rgba(122, 22, 36, 0.8)';
      ctx.fillRect(20, h - 46, 220, 28);
      ctx.fillStyle = '#FFF9F5';
      ctx.font = 'bold 14px "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CUTEBOOTH • ${getFormattedDate()}`, 28, h - 32);

      ctx.fillStyle = 'rgba(214, 40, 40, 0.9)';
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
    for (let cycle = 0; cycle < 2; cycle += 1) {
      for (let i = 0; i < seq.length; i += 1) {
        drawGifFrameOntoCanvas(dom.gifPreviewCanvas, seq[i]);
        await sleep(state.gifSpeedMs);
      }
    }
    recorder.stop();

    const blob = await done;
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `cutebooth-loop-${state.sessionId}.webm`);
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

  let toastTimerId = null;

  function showToast(message) {
    if (!dom.toastBanner) return;
    dom.toastBanner.textContent = message;
    dom.toastBanner.classList.remove('hidden');
    if (toastTimerId) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      dom.toastBanner.classList.add('hidden');
    }, 2400);
  }

  function getOriginBase() {
    if (window.location.origin && window.location.origin !== 'null') {
      const dir = window.location.pathname.replace(/\/[^/]*$/, '');
      return `${window.location.origin}${dir}`;
    }
    return 'https://cutebooth.local';
  }

  function buildDownloadPageUrl({ pngUrl, gifUrl, frameName }) {
    const base = `${getOriginBase()}/download.html`;
    const params = new URLSearchParams();
    if (pngUrl) params.set('img', pngUrl);
    if (gifUrl) params.set('gif', gifUrl);
    params.set('name', frameName || 'CuteBooth Strip');
    return `${base}?${params.toString()}`;
  }

  function renderQrFromUrl(url) {
    state.shareDownloadUrl = url;
    window.QrGenerator.renderToCanvas(dom.qrCanvas, url, {
      pixelSize: 320,
      darkColor: '#2E1117',
      lightColor: '#FFFFFF',
    });
    dom.downloadQrBtn.disabled = false;
    dom.copyShareLinkBtn.disabled = false;
  }

  async function prepareCloudQrCode() {
    const frameName = getActiveFrameLabel();
    dom.qrLoadingBox.classList.remove('hidden');
    dom.qrCanvas.classList.add('hidden');
    dom.downloadQrBtn.disabled = true;
    dom.copyShareLinkBtn.disabled = true;
    dom.qrInfoText.textContent = 'Menyiapkan QR Code...';

    const result = await window.CloudUpload.uploadOutputs({
      stripDataUrl: state.finalStripDataUrl,
      gifBlob: state.gifBlob,
      sessionId: state.sessionId,
    });

    const targetUrl = buildDownloadPageUrl({
      pngUrl: result.ok ? result.pngUrl : null,
      gifUrl: result.ok ? result.gifUrl : null,
      frameName,
    });

    renderQrFromUrl(targetUrl);
    dom.qrLoadingBox.classList.add('hidden');
    dom.qrCanvas.classList.remove('hidden');
    dom.qrInfoText.textContent = result.message;
  }

  async function buildFinalOutputs() {
    state.sessionId = makeSessionId();
    state.savedSessionFlag = false;

    const exportCanvas = document.createElement('canvas');
    renderCompositeCanvas(exportCanvas, false);
    state.finalStripDataUrl = exportCanvas.toDataURL('image/png', 1.0);
    dom.finalStripImg.src = state.finalStripDataUrl;
    dom.printStripImg.src = state.finalStripDataUrl;

    dom.downloadGifBtn.disabled = true;
    dom.gifBuildStatus.textContent = 'Mengompilasi GIF animasi...';
    dom.gifBuildStatus.classList.remove('hidden');

    await sleep(30);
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

    await prepareCloudQrCode();

    if (state.user) {
      await saveCurrentSessionToHistory();
    }
  }

  async function saveCurrentSessionToHistory() {
    if (!state.user || state.savedSessionFlag || !state.finalStripDataUrl) return;
    const gifDataUrl = state.gifBlob ? await blobToDataUrl(state.gifBlob) : '';

    await window.BoothStorage.saveSession({
      id: state.sessionId || makeSessionId(),
      userEmail: state.user.email,
      createdAt: new Date().toISOString(),
      frameName: getActiveFrameLabel(),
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
    applyEditorPreset('original');
    goToStep('frame');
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

  // --- Bidirectional Scroll Animations (Up & Down) ---
  function initScrollAnimations() {
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealEls = Array.from(document.querySelectorAll('[data-scroll-reveal]'));

    if (reduced) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    // IntersectionObserver WITHOUT `once` so elements animate cleanly scrolling down AND back up
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
            } else {
              entry.target.classList.remove('is-revealed');
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    }

    // Smooth rAF-throttled scroll parallax reacting to both downward & upward scroll
    const parallaxEls = Array.from(document.querySelectorAll('[data-parallax-speed]'));
    let ticking = false;

    function updateParallax() {
      ticking = false;
      const vh = window.innerHeight || 800;
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.parallaxSpeed) || 0;
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shiftY = Math.max(-42, Math.min(42, centerOffset * speed));
        const rot = Math.max(-4, Math.min(4, centerOffset * speed * 0.06));
        el.style.setProperty('--px-y', `${shiftY.toFixed(1)}px`);
        el.style.setProperty('--px-r', `${rot.toFixed(2)}deg`);
      });
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateParallax);
        }
      },
      { passive: true }
    );

    updateParallax();
  }

  // --- Modal Helpers ---
  function openLoginModal(customSubtitle) {
    state.avatarColorPicked = false;
    dom.loginErrorMsg.classList.add('hidden');
    dom.loginErrorMsg.textContent = '';
    if (dom.loginSubtitleText) {
      dom.loginSubtitleText.textContent =
        customSubtitle ||
        'Masuk dengan email untuk mulai memotret serta menyimpan profil & riwayat fotomu.';
    }
    dom.loginModal.classList.remove('hidden');
    requestAnimationFrame(() => dom.loginEmailInput.focus());
  }

  function closeLoginModal() {
    dom.loginModal.classList.add('hidden');
    dom.loginErrorMsg.classList.add('hidden');
  }

  function showLoginError(msg) {
    dom.loginErrorMsg.textContent = msg;
    dom.loginErrorMsg.classList.remove('hidden');
  }

  // --- Event Bindings ---
  function bindEvents() {
    dom.brandHomeBtn.addEventListener('click', () => goToStep('home'));
    dom.navFlowLink.addEventListener('click', () => goToStep('flow'));
    dom.navFrameLink.addEventListener('click', () => goToStep('frame'));
    dom.navHistoryLink.addEventListener('click', () => goToStep('profile'));

    // Start Photo button lives in Alur Penggunaan (both Home red block and dedicated Alur page)
    function handleStartPhotoAction() {
      if (!state.user) {
        state.pendingStepAfterLogin = 'frame';
        openLoginModal('Masuk dengan email terlebih dahulu sebelum memilih ukuran & frame.');
      } else {
        goToStep('frame');
      }
    }

    dom.homeStartPhotoBtn.addEventListener('click', handleStartPhotoAction);
    dom.flowStartPhotoBtn.addEventListener('click', handleStartPhotoAction);
    dom.flowLoginBtn.addEventListener('click', () => {
      state.pendingStepAfterLogin = 'frame';
      openLoginModal();
    });
    dom.backToHomeFromFlowBtn.addEventListener('click', () => goToStep('home'));

    // Ticket step hover/click highlight
    document.querySelectorAll('.ticket-step-item').forEach((item) => {
      item.addEventListener('mouseenter', () => {
        document.querySelectorAll('.ticket-step-item').forEach((el) => el.classList.toggle('is-active', el === item));
      });
      item.addEventListener('click', () => {
        document.querySelectorAll('.ticket-step-item').forEach((el) => el.classList.toggle('is-active', el === item));
      });
    });

    // Quick Email Login Bar inside Red Alur Section
    dom.quickEmailForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawEmail = dom.quickEmailInput.value.trim();
      if (!rawEmail || !window.BoothStorage.isValidEmail(rawEmail)) {
        dom.quickEmailFeedback.textContent = 'Masukkan email yang valid (contoh: kamu@example.com).';
        dom.quickEmailFeedback.classList.remove('hidden');
        dom.quickEmailInput.focus();
        return;
      }
      const user = window.BoothStorage.loginUser({ name: '', email: rawEmail });
      dom.quickEmailInput.value = '';
      dom.quickEmailFeedback.textContent = `✓ Masuk sebagai ${user.name} (${user.email})`;
      dom.quickEmailFeedback.classList.remove('hidden');
      await refreshAuthUI();
      if (state.pendingStepAfterLogin) {
        const next = state.pendingStepAfterLogin;
        state.pendingStepAfterLogin = null;
        goToStep(next);
      }
    });

    // Step Nav
    dom.stepNav.querySelectorAll('.step-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        if (!pill.disabled) goToStep(pill.dataset.step);
      });
    });

    dom.soundToggleBtn.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      dom.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
    });

    // Auth & Login Modal
    dom.openLoginBtn.addEventListener('click', () => openLoginModal());
    dom.closeLoginModalBtn.addEventListener('click', () => {
      state.pendingStepAfterLogin = null;
      closeLoginModal();
    });
    dom.loginModal.addEventListener('click', (e) => {
      if (e.target === dom.loginModal) {
        state.pendingStepAfterLogin = null;
        closeLoginModal();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.loginModal.classList.contains('hidden')) {
          state.pendingStepAfterLogin = null;
          closeLoginModal();
        }
        if (!dom.lightboxModal.classList.contains('hidden')) {
          closeLightbox();
        }
      }
    });

    dom.loginEmailInput.addEventListener('input', () => {
      dom.loginErrorMsg.classList.add('hidden');
    });

    dom.avatarColorPicker.querySelectorAll('.color-swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.avatarColorChoice = btn.dataset.avatar;
        state.avatarColorPicked = true;
        dom.avatarColorPicker.querySelectorAll('.color-swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    dom.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawEmail = dom.loginEmailInput.value.trim();
      if (!rawEmail) {
        showLoginError('Email wajib diisi.');
        dom.loginEmailInput.focus();
        return;
      }
      if (!window.BoothStorage.isValidEmail(rawEmail)) {
        showLoginError('Format email tidak valid (contoh: kamu@example.com).');
        dom.loginEmailInput.focus();
        return;
      }

      try {
        window.BoothStorage.loginUser({
          name: dom.loginNameInput.value,
          email: rawEmail,
          avatarColor: state.avatarColorPicked ? state.avatarColorChoice : undefined,
        });
        dom.loginForm.reset();
        closeLoginModal();
        await refreshAuthUI();

        if (state.pendingStepAfterLogin) {
          const target = state.pendingStepAfterLogin;
          state.pendingStepAfterLogin = null;
          goToStep(target);
        }
      } catch (err) {
        showLoginError(err.message || 'Gagal masuk dengan email tersebut.');
      }
    });

    async function handleLogout() {
      window.BoothStorage.logoutUser();
      state.pendingStepAfterLogin = null;
      await refreshAuthUI();
      if (!['home', 'flow'].includes(state.step)) {
        goToStep('home');
      }
    }

    dom.logoutBtn.addEventListener('click', handleLogout);
    dom.profileLogoutBtn.addEventListener('click', handleLogout);

    // Profile & Gallery Page Navigation
    dom.openProfilePageBtn.addEventListener('click', () => goToStep('profile'));
    dom.profileBackHomeBtn.addEventListener('click', () => goToStep('home'));
    dom.profileStartNewBtn.addEventListener('click', startNewPhotoSession);
    dom.viewProfileHistoryBtn.addEventListener('click', () => goToStep('profile'));

    // Lightbox Events
    dom.closeLightboxBtn.addEventListener('click', closeLightbox);
    dom.lightboxModal.addEventListener('click', (e) => {
      if (e.target === dom.lightboxModal) closeLightbox();
    });
    dom.lightboxDownloadPngBtn.addEventListener('click', () => {
      if (state.lightboxItem) {
        triggerDownload(state.lightboxItem.stripDataUrl, `cutebooth-${state.lightboxItem.id}.png`);
      }
    });
    dom.lightboxDownloadGifBtn.addEventListener('click', () => {
      if (state.lightboxItem && state.lightboxItem.gifDataUrl) {
        triggerDownload(state.lightboxItem.gifDataUrl, `cutebooth-${state.lightboxItem.id}.gif`);
      }
    });
    dom.lightboxPrintBtn.addEventListener('click', () => {
      if (state.lightboxItem) {
        printStripDataUrl(state.lightboxItem.stripDataUrl, state.lightboxItem.layoutType);
      }
    });

    // Step 3: Frame Controls (Before Camera)
    document.querySelectorAll('[data-layout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.layout = btn.dataset.layout;
        document.querySelectorAll('[data-layout]').forEach((b) => b.classList.toggle('active', b === btn));
        const assetMeta = FRAME_ASSETS[state.frame];
        if (!state.customFrameCanvas && state.layout === 'strip2x6' && assetMeta && assetMeta.poseCount) {
          syncPoseCountButtons(assetMeta.poseCount);
        }
        updateActiveFrameBadge();
        renderCompositeCanvas(dom.framePreviewCanvas, false);
      });
    });

    document.querySelectorAll('[data-pose-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isCapturing) return;
        const requested = Number(btn.dataset.poseCount);
        const assetMeta = FRAME_ASSETS[state.frame];
        // Enforce frame slot count on native fixed-slot PNG frames in Strip mode
        if (!state.customFrameCanvas && state.layout === 'strip2x6' && assetMeta && assetMeta.fixedPoseCount) {
          syncPoseCountButtons(assetMeta.poseCount);
          return;
        }
        syncPoseCountButtons(requested);
        updateActiveFrameBadge();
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
          updateActiveFrameBadge();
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
      updateActiveFrameBadge();
      renderCompositeCanvas(dom.framePreviewCanvas, false);
    });

    dom.backToFlowBtn.addEventListener('click', () => goToStep('flow'));
    dom.toCameraStepBtn.addEventListener('click', () => goToStep('camera'));

    // Step 4: Camera Controls (Opened AFTER Frame Selection)
    dom.enableCameraBtn.addEventListener('click', startCamera);
    dom.demoModeBtn.addEventListener('click', startDemoCamera);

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
      });
    });

    dom.startBoothBtn.addEventListener('click', startCaptureSequence);
    dom.retakeAllBtn.addEventListener('click', resetAllPhotos);
    dom.thumbsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.thumb-retake-btn');
      if (!btn || btn.disabled) return;
      retakeOneSlot(Number(btn.dataset.retakeSlot));
    });
    dom.backToFrameFromCamBtn.addEventListener('click', () => goToStep('frame'));
    dom.toEditorStepBtn.addEventListener('click', () => goToStep('editor'));

    // Step 5: Editor Controls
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
    dom.backToCameraBtn.addEventListener('click', () => goToStep('camera'));
    dom.toGifStepBtn.addEventListener('click', () => goToStep('gif'));

    // Step 6: GIF Studio Controls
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

    // Step 7: Result Controls
    dom.downloadPngBtn.addEventListener('click', () => {
      if (!state.finalStripDataUrl) return;
      triggerDownload(state.finalStripDataUrl, `cutebooth-${state.layout}-${state.frame}-${getFormattedDate().replace(/\./g, '-')}.png`);
    });

    dom.downloadGifBtn.addEventListener('click', () => {
      if (!state.gifUrl) return;
      triggerDownload(state.gifUrl, `cutebooth-anim-${getFormattedDate().replace(/\./g, '-')}.gif`);
    });

    dom.downloadWebmBtn.addEventListener('click', recordWebmVideo);

    dom.downloadQrBtn.addEventListener('click', () => {
      if (!state.shareDownloadUrl) return;
      const qrDataUrl = dom.qrCanvas.toDataURL('image/png', 1.0);
      triggerDownload(qrDataUrl, `cutebooth-qr-${getFormattedDate().replace(/\./g, '-')}.png`);
      showToast('QR Code (PNG) berhasil diunduh!');
    });

    dom.copyShareLinkBtn.addEventListener('click', async () => {
      const link = state.shareDownloadUrl || buildDownloadPageUrl({ frameName: getActiveFrameLabel() });
      try {
        await navigator.clipboard.writeText(link);
        showToast('Link download berhasil disalin ke clipboard!');
      } catch (_) {
        showToast(`Salin link: ${link}`);
      }
    });

    dom.printPhotoBtn.addEventListener('click', () => {
      printStripDataUrl(state.finalStripDataUrl, state.layout);
    });

    dom.retakeSessionBtn.addEventListener('click', startNewPhotoSession);
    dom.backToGifBtn.addEventListener('click', () => goToStep('gif'));
  }

  // --- Init ---
  async function init() {
    bindEvents();
    applyCameraPreviewStyles();
    syncFilterSlidersUI();
    updateActiveFrameBadge();
    renderPoseSlotsUI(-1);
    initScrollAnimations();
    await refreshAuthUI();
    await preloadFrameAssets();
  }

  init();
})();

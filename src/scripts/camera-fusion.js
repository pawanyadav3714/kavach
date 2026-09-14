/**
 * KAVACH - Thermal-Optical Fusion Camera & Video Playback Engine
 * 
 * Features:
 * 1. Ultra-Smooth Continuous Subterranean Mine Video Stream (Live 60fps feed).
 * 2. Zero-Stutter Playback: Eliminates seek loops, frame drops, and rapid play/pause thrashing.
 * 3. Split-Screen Curtain Wipe: Hardware-accelerated clip-path between Optical and Thermal FLIR.
 * 4. 1-Click Modes: Split Wipe, Optical HD, Thermal IR, Alpha Blend.
 * 5. 2400-Lumen Subterranean Rover Floodlight.
 * 6. Clean Feed / HUD Toggle.
 * 7. Fullscreen High-Resolution Inspector Modal with 1x, 1.5x, 2x zoom.
 */

let opticalVideo = null;
let thermalVideo = null;
let opticalImg = null;
let thermalImg = null;
let isVideoAvailable = false;
let currentMode = 'split';
let lastSyncTime = 0;

export function initCameraFusion() {
  const viewport = document.getElementById('fusionViewport');
  opticalVideo = document.getElementById('opticalVideoFeed');
  thermalVideo = document.getElementById('thermalVideoFeed');
  opticalImg = document.getElementById('opticalLayerImg');
  thermalImg = document.getElementById('thermalLayerImg');
  const splitDivider = document.getElementById('splitDivider');
  const slider = document.getElementById('fusionBlendSlider');
  const blendPct = document.getElementById('fusionBlendPct');
  const sliderLabel = document.getElementById('sliderLabelText');

  // Mode Buttons
  const btnSplit = document.getElementById('btnSplitMode');
  const btnOptical = document.getElementById('btnOpticalMode');
  const btnThermal = document.getElementById('btnThermalMode');
  const btnBlend = document.getElementById('btnFusionBlendMode');

  // Toolbar Action Buttons
  const btnHeadlight = document.getElementById('btnToggleHeadlight');
  const btnHud = document.getElementById('btnToggleHud');
  const btnExpandFusion = document.getElementById('btnExpandFusion');
  const btnExpandYolo = document.getElementById('btnExpandYolo');
  const btnSnapshot = document.getElementById('btnSnapshotThermal');

  // Video Inspection Modal Elements
  const videoModal = document.getElementById('videoModal');
  const videoModalImg = document.getElementById('videoModalImg');
  const videoModalVideo = document.getElementById('videoModalVideo');
  const videoModalTitle = document.getElementById('videoModalTitle');
  const btnCloseModal = document.getElementById('btnCloseVideoModal');
  const btnZoom1x = document.getElementById('btnModalZoom1x');
  const btnZoom15x = document.getElementById('btnModalZoom15x');
  const btnZoom2x = document.getElementById('btnModalZoom2x');

  let splitPercent = 50;
  let isHeadlightOn = true;
  let isHudVisible = true;

  // Prepare and kick off continuous video playback
  function configureAndPlayVideos() {
    [opticalVideo, thermalVideo].forEach(video => {
      if (!video) return;
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.loop = true;
      video.autoplay = true;
      video.playbackRate = 1.0;
    });

    // Start playback immediately
    const startPlay = () => {
      if (opticalVideo && opticalVideo.paused) {
        opticalVideo.play().catch(() => {});
      }
      if (thermalVideo && thermalVideo.paused && currentMode !== 'optical') {
        thermalVideo.play().catch(() => {});
      }
    };

    startPlay();

    // Also listen to loadedmetadata / canplay
    opticalVideo?.addEventListener('canplay', () => {
      isVideoAvailable = true;
      startPlay();
    }, { once: true });

    // User gesture fallback to satisfy any strict browser autoplay policy
    const userGestureStart = () => {
      startPlay();
      window.removeEventListener('click', userGestureStart);
      window.removeEventListener('touchstart', userGestureStart);
      window.removeEventListener('keydown', userGestureStart);
    };
    window.addEventListener('click', userGestureStart, { once: true });
    window.addEventListener('touchstart', userGestureStart, { once: true });
    window.addEventListener('keydown', userGestureStart, { once: true });

    // Smooth background synchronization between optical and thermal streams
    // Note: Do NOT seek aggressively! Only sync if drift exceeds 0.6s and throttled to once every 4 seconds.
    if (opticalVideo && thermalVideo) {
      opticalVideo.addEventListener('timeupdate', () => {
        const now = performance.now();
        if (now - lastSyncTime < 4000) return; // Throttle to every 4 seconds

        if (currentMode === 'split' || currentMode === 'blend') {
          const diff = Math.abs(opticalVideo.currentTime - thermalVideo.currentTime);
          // If videos drifted significantly (e.g. after tab suspend or long playback)
          if (diff > 0.6) {
            lastSyncTime = now;
            thermalVideo.currentTime = opticalVideo.currentTime;
          }
        }
      });

      // When optical video loops back to start, keep thermal video aligned
      opticalVideo.addEventListener('seeked', () => {
        if (opticalVideo.currentTime < 0.3 && Math.abs(thermalVideo.currentTime - opticalVideo.currentTime) > 0.4) {
          thermalVideo.currentTime = opticalVideo.currentTime;
        }
      });
    }
  }

  configureAndPlayVideos();

  // Initialize Default High-Clarity State (Floodlight ON, Split Screen 50%)
  document.body.classList.add('headlight-on');
  setSplitPosition(50);
  applyMode('split');

  function applyMode(mode) {
    currentMode = mode;

    // Reset button states
    [btnSplit, btnOptical, btnThermal, btnBlend].forEach(btn => btn?.classList.remove('active'));

    if (mode === 'split') {
      btnSplit?.classList.add('active');
      if (sliderLabel) sliderLabel.textContent = 'Split Pos';
      if (splitDivider) splitDivider.style.display = 'flex';
      
      if (opticalVideo) {
        opticalVideo.style.display = 'block';
        if (opticalVideo.paused) opticalVideo.play().catch(() => {});
      }
      if (thermalVideo) {
        thermalVideo.style.display = 'block';
        thermalVideo.classList.add('split-view');
        thermalVideo.style.opacity = '1';
        if (thermalVideo.paused) thermalVideo.play().catch(() => {});
      }
      if (thermalImg) {
        thermalImg.classList.add('split-view');
        thermalImg.style.opacity = '1';
      }
      setSplitPosition(splitPercent);
    } else if (mode === 'optical') {
      btnOptical?.classList.add('active');
      if (sliderLabel) sliderLabel.textContent = 'Optical HD';
      if (splitDivider) splitDivider.style.display = 'none';

      if (opticalVideo) {
        opticalVideo.style.display = 'block';
        opticalVideo.style.opacity = '1';
        if (opticalVideo.paused) opticalVideo.play().catch(() => {});
      }
      if (thermalVideo) {
        thermalVideo.style.display = 'none';
        thermalVideo.classList.remove('split-view');
        thermalVideo.style.opacity = '0';
      }
      if (thermalImg) {
        thermalImg.classList.remove('split-view');
        thermalImg.style.opacity = '0';
      }
    } else if (mode === 'thermal') {
      btnThermal?.classList.add('active');
      if (sliderLabel) sliderLabel.textContent = 'Thermal IR';
      if (splitDivider) splitDivider.style.display = 'none';

      if (opticalVideo) {
        opticalVideo.style.display = 'none';
      }
      if (thermalVideo) {
        thermalVideo.style.display = 'block';
        thermalVideo.classList.remove('split-view');
        thermalVideo.style.opacity = '1';
        if (thermalVideo.paused) thermalVideo.play().catch(() => {});
      }
      if (thermalImg) {
        thermalImg.classList.remove('split-view');
        thermalImg.style.opacity = '1';
      }
    } else if (mode === 'blend') {
      btnBlend?.classList.add('active');
      if (sliderLabel) sliderLabel.textContent = 'Alpha Blend';
      if (splitDivider) splitDivider.style.display = 'none';

      const alpha = (splitPercent / 100).toFixed(2);
      if (opticalVideo) {
        opticalVideo.style.display = 'block';
        opticalVideo.style.opacity = '1';
        if (opticalVideo.paused) opticalVideo.play().catch(() => {});
      }
      if (thermalVideo) {
        thermalVideo.style.display = 'block';
        thermalVideo.classList.remove('split-view');
        thermalVideo.style.opacity = alpha;
        if (thermalVideo.paused) thermalVideo.play().catch(() => {});
      }
      if (thermalImg) {
        thermalImg.classList.remove('split-view');
        thermalImg.style.opacity = alpha;
      }
    }
  }

  function setSplitPosition(pct) {
    splitPercent = Math.max(0, Math.min(100, pct));
    if (slider) slider.value = splitPercent;
    if (blendPct) blendPct.textContent = `${splitPercent}%`;

    if (currentMode === 'split') {
      if (thermalVideo) {
        thermalVideo.style.setProperty('--split-x', `${splitPercent}%`);
      }
      if (thermalImg) {
        thermalImg.style.setProperty('--split-x', `${splitPercent}%`);
      }
      if (splitDivider) {
        splitDivider.style.left = `${splitPercent}%`;
      }
    } else if (currentMode === 'blend') {
      const alpha = (splitPercent / 100).toFixed(2);
      if (thermalVideo) thermalVideo.style.opacity = alpha;
      if (thermalImg) thermalImg.style.opacity = alpha;
    }
  }

  // Slider change
  slider?.addEventListener('input', (e) => {
    setSplitPosition(parseInt(e.target.value, 10));
  });

  // Mode button clicks
  btnSplit?.addEventListener('click', () => applyMode('split'));
  btnOptical?.addEventListener('click', () => applyMode('optical'));
  btnThermal?.addEventListener('click', () => applyMode('thermal'));
  btnBlend?.addEventListener('click', () => applyMode('blend'));

  // Interactive Drag on Split Curtain Handle
  if (splitDivider && viewport) {
    let isDraggingDivider = false;

    splitDivider.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      isDraggingDivider = true;
      document.body.style.cursor = 'ew-resize';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDraggingDivider) return;
      const rect = viewport.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPosition(Math.round(pct));
    });

    window.addEventListener('mouseup', () => {
      if (isDraggingDivider) {
        isDraggingDivider = false;
        document.body.style.cursor = '';
      }
    });
  }

  // 1. Toggle Floodlight / Headlight (Illuminates dark mine tunnel)
  btnHeadlight?.addEventListener('click', () => {
    isHeadlightOn = !isHeadlightOn;
    btnHeadlight.classList.toggle('active', isHeadlightOn);
    document.body.classList.toggle('headlight-on', isHeadlightOn);

    const fBeam = document.getElementById('fusionHeadlightBeam');
    const yBeam = document.getElementById('yoloHeadlightBeam');
    fBeam?.classList.toggle('active', isHeadlightOn);
    yBeam?.classList.toggle('active', isHeadlightOn);
  });

  // 2. Toggle Clean Feed HUD
  btnHud?.addEventListener('click', () => {
    isHudVisible = !isHudVisible;
    btnHud.classList.toggle('active', !isHudVisible);
    viewport?.classList.toggle('hud-hidden', !isHudVisible);
    document.getElementById('yoloViewport')?.classList.toggle('hud-hidden', !isHudVisible);
  });

  // 3. Snapshot Flash Effect
  btnSnapshot?.addEventListener('click', () => {
    if (!viewport) return;
    const flash = document.createElement('div');
    flash.style.cssText = `
      position: absolute;
      inset: 0;
      background: #ffffff;
      opacity: 0.95;
      z-index: 50;
      transition: opacity 0.35s ease-out;
      pointer-events: none;
    `;
    viewport.appendChild(flash);
    requestAnimationFrame(() => {
      flash.style.opacity = '0';
      setTimeout(() => flash.remove(), 350);
    });
  });

  // 4. High-Resolution Expanded Video / Inspector Modal
  function openVideoModal(type, title) {
    if (!videoModal) return;
    if (videoModalTitle) videoModalTitle.textContent = title;
    videoModal.style.display = 'flex';

    if (type === 'video' && videoModalVideo) {
      videoModalVideo.style.display = 'block';
      if (videoModalImg) videoModalImg.style.display = 'none';
      videoModalVideo.currentTime = opticalVideo?.currentTime || 0;
      videoModalVideo.muted = true;
      videoModalVideo.loop = true;
      videoModalVideo.play().catch(() => {});
      videoModalVideo.style.transform = 'scale(1)';
    } else {
      if (videoModalVideo) {
        videoModalVideo.pause();
        videoModalVideo.style.display = 'none';
      }
      if (videoModalImg) {
        videoModalImg.style.display = 'block';
        videoModalImg.src = type === 'miner' ? '/assets/trapped_miner.jpg' : '/assets/optical_tunnel.jpg';
        videoModalImg.style.transform = 'scale(1)';
      }
    }

    // Reset zoom buttons
    [btnZoom1x, btnZoom15x, btnZoom2x].forEach(b => b?.classList.remove('active'));
    btnZoom1x?.classList.add('active');
  }

  function closeVideoModal() {
    if (videoModal) {
      videoModal.style.display = 'none';
      videoModalVideo?.pause();
    }
  }

  btnExpandFusion?.addEventListener('click', () => {
    openVideoModal('video', `FUSION CAMERA [${currentMode.toUpperCase()}] - REAL-TIME TUNNEL STREAM (4K)`);
  });

  btnExpandYolo?.addEventListener('click', () => {
    openVideoModal('miner', 'YOLOV8 AI VISION - TRAPPED MINER TARGET LOCK (4K)');
  });

  btnCloseModal?.addEventListener('click', closeVideoModal);

  videoModal?.addEventListener('click', (e) => {
    if (e.target === videoModal) closeVideoModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeVideoModal();
  });

  // Zoom controls inside modal
  function setModalZoom(scale) {
    if (videoModalVideo && videoModalVideo.style.display !== 'none') {
      videoModalVideo.style.transform = `scale(${scale})`;
    }
    if (videoModalImg && videoModalImg.style.display !== 'none') {
      videoModalImg.style.transform = `scale(${scale})`;
    }
  }

  btnZoom1x?.addEventListener('click', () => {
    setModalZoom(1);
    [btnZoom1x, btnZoom15x, btnZoom2x].forEach(b => b?.classList.remove('active'));
    btnZoom1x.classList.add('active');
  });

  btnZoom15x?.addEventListener('click', () => {
    setModalZoom(1.5);
    [btnZoom1x, btnZoom15x, btnZoom2x].forEach(b => b?.classList.remove('active'));
    btnZoom15x.classList.add('active');
  });

  btnZoom2x?.addEventListener('click', () => {
    setModalZoom(2);
    [btnZoom1x, btnZoom15x, btnZoom2x].forEach(b => b?.classList.remove('active'));
    btnZoom2x.classList.add('active');
  });
}

/**
 * Ensures the live video feeds are running continuously and smoothly.
 * Safe to call whenever rover motion or teleoperation occurs.
 */
export function playRoverVideos() {
  if (!opticalVideo) opticalVideo = document.getElementById('opticalVideoFeed');
  if (!thermalVideo) thermalVideo = document.getElementById('thermalVideoFeed');

  if (opticalVideo && opticalVideo.paused) {
    opticalVideo.play().catch(() => {});
  }
  if (thermalVideo && thermalVideo.paused && currentMode !== 'optical') {
    thermalVideo.play().catch(() => {});
  }
}

/**
 * Rover stop notification.
 * Does not freeze or disrupt the live continuous stream, keeping playback silky smooth.
 */
export function pauseRoverVideos() {
  // Live surveillance stream remains continuous to prevent stuttering/jitter
}

/**
 * KAVACH - 360° PTZ Gimbal & Autonomous Motion Camera Engine
 * 
 * Features:
 * 1. Ultra-smooth continuous video streaming with zero lag or frame drops.
 * 2. Hardware-accelerated 360° cursor pan & tilt gimbal control.
 * 3. Dynamic 2400-lumen floodlight beam tracking.
 * 4. High-performance cached DOM rendering loop (60+ FPS).
 * 5. Real-time telemetry HUD: speed (m/s), video stream state, and compass bearing.
 */

import { playRoverVideos } from './camera-fusion.js';

let fusionViewport = null;
let yoloViewport = null;

// Rover Motion Tracking State
let prevRoverX = 265;
let prevRoverY = 325;
let roverVelocityX = 0;
let roverVelocityY = 0;
let roverSpeed = 0; // m/s
let isRoverMoving = false;
let roverHeading = 180; // Degrees

// Camera Pan & Tilt angles (Cursor Controlled)
let fusionPanDeg = 180;
let fusionTiltDeg = 0;
let yoloPanDeg = 180;
let yoloTiltDeg = 0;

// Cached DOM Elements for 60fps Loop
let cachedOpticalVid = null;
let cachedThermalVid = null;
let cachedOpticalImg = null;
let cachedThermalImg = null;
let cachedFusionBearing = null;
let cachedFusionPanEl = null;
let cachedFusionTiltEl = null;
let cachedMotionDot = null;
let cachedMotionState = null;
let cachedMotionSpeed = null;

let cachedYoloImg = null;
let cachedYoloBbox = null;
let cachedYoloBearing = null;
let cachedYoloPanEl = null;
let cachedYoloTiltEl = null;

export function init360CameraGimbal() {
  fusionViewport = document.getElementById('fusionViewport');
  yoloViewport = document.getElementById('yoloViewport');

  setupViewportControls(fusionViewport, 'fusion');
  setupViewportControls(yoloViewport, 'yolo');

  // Cache element references to eliminate 60fps querySelector overhead
  if (fusionViewport) {
    cachedOpticalVid = fusionViewport.querySelector('.optical-video');
    cachedThermalVid = fusionViewport.querySelector('.thermal-video');
    cachedOpticalImg = fusionViewport.querySelector('.optical-layer');
    cachedThermalImg = fusionViewport.querySelector('.thermal-layer');
    cachedFusionBearing = fusionViewport.querySelector('.bearing-tape');
    cachedFusionPanEl = fusionViewport.querySelector('.fusion-pan-val');
    cachedFusionTiltEl = fusionViewport.querySelector('.fusion-tilt-val');
    cachedMotionDot = document.getElementById('camMotionDot');
    cachedMotionState = document.getElementById('camMotionState');
    cachedMotionSpeed = document.getElementById('camMotionSpeed');
  }

  if (yoloViewport) {
    cachedYoloImg = yoloViewport.querySelector('.yolo-img-base');
    cachedYoloBbox = yoloViewport.querySelector('.yolo-bounding-box');
    cachedYoloBearing = yoloViewport.querySelector('.bearing-tape');
    cachedYoloPanEl = yoloViewport.querySelector('.yolo-pan-val');
    cachedYoloTiltEl = yoloViewport.querySelector('.yolo-tilt-val');
  }

  // Start the continuous motion rendering loop
  requestAnimationFrame(cameraMotionRenderLoop);
}

function setupViewportControls(viewport, type) {
  if (!viewport) return;

  let isMouseDown = false;
  let startX = 0;
  let startY = 0;
  let startPan = 180;
  let startTilt = 0;

  // Create 360 Gimbal & Motion HUD Elements inside viewport
  let gimbalHud = viewport.querySelector('.gimbal-hud-overlay');
  if (!gimbalHud) {
    gimbalHud = document.createElement('div');
    gimbalHud.className = 'gimbal-hud-overlay';
    gimbalHud.innerHTML = `
      <div class="gimbal-top-strip">
        <div class="gimbal-badge">
          <span class="tiny-dot cyan"></span>
          <span>360° PTZ GIMBAL</span>
        </div>
        <div class="gimbal-bearing-strip font-mono" id="${type}Bearing">
          <span class="bearing-tape">-- W (270°) -- NW (315°) -- N (000°) -- NE (045°) -- E (090°) -- SE (135°) -- S (180°) -- SW (225°) -- W (270°) --</span>
        </div>
        <div class="gimbal-readout font-mono">
          PAN: <span class="${type}-pan-val neon-cyan-text">180°</span> | TILT: <span class="${type}-tilt-val neon-amber-text">00°</span>
        </div>
      </div>

      <!-- Real-Time Rover Motion HUD (Only on Fusion Camera) -->
      ${type === 'fusion' ? `
        <div class="camera-motion-hud" id="fusionMotionHud">
          <span class="motion-pulse-dot active" id="camMotionDot"></span>
          <span class="motion-state-text font-mono" id="camMotionState">ROVER STANDBY (TUNNEL FEED LIVE)</span>
          <span class="motion-speed font-mono" id="camMotionSpeed">0.00 m/s</span>
        </div>
      ` : ''}

      <div class="gimbal-center-indicator">
        <span class="gimbal-crosshair"></span>
      </div>
    `;
    viewport.appendChild(gimbalHud);
  }

  // 1. FREE-LOOK CURSOR HOVER TRACKING:
  viewport.addEventListener('mousemove', (e) => {
    if (isMouseDown) return;

    const rect = viewport.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const normY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    if (type === 'fusion') {
      fusionPanDeg = 180 + normX * 45;
      fusionTiltDeg = -normY * 20;
    } else {
      yoloPanDeg = 180 + normX * 45;
      yoloTiltDeg = -normY * 20;
    }
  });

  // 2. 360° DRAG TO ROTATE FULL 360 DEGREES:
  viewport.addEventListener('mousedown', (e) => {
    isMouseDown = true;
    startX = e.clientX;
    startY = e.clientY;
    startPan = type === 'fusion' ? fusionPanDeg : yoloPanDeg;
    startTilt = type === 'fusion' ? fusionTiltDeg : yoloTiltDeg;
    viewport.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isMouseDown) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (type === 'fusion') {
      fusionPanDeg = startPan - (dx / 350) * 360;
      fusionTiltDeg = Math.max(-25, Math.min(25, startTilt + (dy / 250) * 40));
    } else {
      yoloPanDeg = startPan - (dx / 350) * 360;
      yoloTiltDeg = Math.max(-25, Math.min(25, startTilt + (dy / 250) * 40));
    }
  });

  window.addEventListener('mouseup', () => {
    if (isMouseDown) {
      isMouseDown = false;
      viewport.style.cursor = 'crosshair';
    }
  });

  // Reset to center on double click
  viewport.addEventListener('dblclick', () => {
    if (type === 'fusion') {
      fusionPanDeg = 180;
      fusionTiltDeg = 0;
    } else {
      yoloPanDeg = 180;
      yoloTiltDeg = 0;
    }
  });
}

/**
 * Called whenever the Rover moves (from autonomous simulation, map drag, or joystick).
 * Keeps the subterranean mine video streaming smoothly and synchronously.
 */
export function onRoverPositionChanged(x, y) {
  const dx = x - prevRoverX;
  const dy = y - prevRoverY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > 0.05) {
    isRoverMoving = true;
    roverVelocityX = dx;
    roverVelocityY = dy;
    roverSpeed = Math.min(1.5, dist * 0.18);

    let angleDeg = (Math.atan2(dy, dx) * 180 / Math.PI) + 90;
    if (angleDeg < 0) angleDeg += 360;
    roverHeading = angleDeg;

    // Keep live video running cleanly
    playRoverVideos();
  } else {
    isRoverMoving = false;
    roverSpeed = 0;
    roverVelocityX = 0;
    roverVelocityY = 0;
  }

  prevRoverX = x;
  prevRoverY = y;
}

/**
 * Continuous animation loop:
 * High-performance, GPU-accelerated gimbal look & floodlight tracking without DOM thrashing.
 */
function cameraMotionRenderLoop() {
  // 1. Render Fusion Camera Viewport Visuals
  if (fusionViewport) {
    const normPan = ((fusionPanDeg % 360) + 360) % 360;
    const panOffsetPx = ((normPan - 180) / 180) * 28;
    const tiltOffsetPx = (fusionTiltDeg / 25) * 14;

    // Dynamic Headlight Beam Position (Illuminates direction of view)
    const beamX = 50 - ((panOffsetPx / 28) * 20);
    const beamY = 50 + ((tiltOffsetPx / 14) * 20);
    fusionViewport.style.setProperty('--beam-x', `${beamX.toFixed(1)}%`);
    fusionViewport.style.setProperty('--beam-y', `${beamY.toFixed(1)}%`);

    // Clean, stable 2D gimbal pan/tilt (Hardware-accelerated translate3d)
    const transformStyle = `scale(1.03) translate3d(${(-panOffsetPx).toFixed(1)}px, ${(tiltOffsetPx).toFixed(1)}px, 0px)`;

    if (cachedOpticalVid) cachedOpticalVid.style.transform = transformStyle;
    if (cachedThermalVid) cachedThermalVid.style.transform = transformStyle;
    if (cachedOpticalImg) cachedOpticalImg.style.transform = transformStyle;
    if (cachedThermalImg) cachedThermalImg.style.transform = transformStyle;

    // Update Bearing Tape
    if (cachedFusionBearing) {
      const tapeShift = -((normPan / 360) * 120);
      cachedFusionBearing.style.transform = `translateX(${tapeShift}px)`;
    }

    // Update Telemetry Text
    if (cachedFusionPanEl) cachedFusionPanEl.textContent = `${String(Math.round(normPan)).padStart(3, '0')}°`;
    if (cachedFusionTiltEl) {
      const sign = fusionTiltDeg >= 0 ? '+' : '';
      cachedFusionTiltEl.textContent = `${sign}${Math.round(fusionTiltDeg)}°`;
    }

    // Update Camera Motion HUD Badge
    if (cachedMotionDot && cachedMotionState && cachedMotionSpeed) {
      if (isRoverMoving && roverSpeed > 0.02) {
        cachedMotionDot.className = 'motion-pulse-dot active';
        cachedMotionState.textContent = 'ROVER ADVANCING (TUNNEL FEED LIVE)';
        cachedMotionState.style.color = 'var(--neon-green)';
        cachedMotionSpeed.textContent = `${roverSpeed.toFixed(2)} m/s`;
      } else {
        cachedMotionDot.className = 'motion-pulse-dot active';
        cachedMotionState.textContent = 'ROVER STANDBY (TUNNEL FEED LIVE)';
        cachedMotionState.style.color = 'var(--neon-cyan)';
        cachedMotionSpeed.textContent = '0.00 m/s';
      }
    }
  }

  // 2. Render YOLOv8 Camera Viewport Visuals
  if (yoloViewport) {
    const normPan = ((yoloPanDeg % 360) + 360) % 360;
    const panOffsetPx = ((normPan - 180) / 180) * 28;
    const tiltOffsetPx = (yoloTiltDeg / 25) * 14;

    // Sync Headlight on YOLO
    const yoloBeamX = 50 - ((panOffsetPx / 28) * 20);
    const yoloBeamY = 50 + ((tiltOffsetPx / 14) * 20);
    yoloViewport.style.setProperty('--beam-x', `${yoloBeamX.toFixed(1)}%`);
    yoloViewport.style.setProperty('--beam-y', `${yoloBeamY.toFixed(1)}%`);

    const yoloTransform = `scale(1.03) translate3d(${(-panOffsetPx).toFixed(1)}px, ${(tiltOffsetPx).toFixed(1)}px, 0px)`;

    if (cachedYoloImg) cachedYoloImg.style.transform = yoloTransform;

    // Bounding Box Sync
    if (cachedYoloBbox) {
      cachedYoloBbox.style.transform = `translate3d(${-(panOffsetPx * 0.9).toFixed(1)}px, ${(tiltOffsetPx * 0.9).toFixed(1)}px, 0px)`;

      // Check if panned away from miner
      const angleDiff = Math.abs(normPan - 180);
      if (angleDiff > 35) {
        cachedYoloBbox.style.opacity = '0.3';
        showOffscreenTargetIndicator(yoloViewport, normPan < 180 ? 'right' : 'left');
      } else {
        cachedYoloBbox.style.opacity = '1';
        hideOffscreenTargetIndicator(yoloViewport);
      }
    }

    if (cachedYoloBearing) {
      const tapeShift = -((normPan / 360) * 120);
      cachedYoloBearing.style.transform = `translateX(${tapeShift}px)`;
    }

    if (cachedYoloPanEl) cachedYoloPanEl.textContent = `${String(Math.round(normPan)).padStart(3, '0')}°`;
    if (cachedYoloTiltEl) {
      const sign = yoloTiltDeg >= 0 ? '+' : '';
      cachedYoloTiltEl.textContent = `${sign}${Math.round(yoloTiltDeg)}°`;
    }
  }

  requestAnimationFrame(cameraMotionRenderLoop);
}

function showOffscreenTargetIndicator(viewport, direction) {
  let ind = viewport.querySelector('.offscreen-target-alert');
  if (!ind) {
    ind = document.createElement('div');
    ind.className = 'offscreen-target-alert font-mono';
    viewport.appendChild(ind);
  }
  ind.style.display = 'flex';
  if (direction === 'left') {
    ind.innerHTML = '◀ TARGET: MINER M-104 (BEARING 180°)';
    ind.style.left = '16px';
    ind.style.right = 'auto';
  } else {
    ind.innerHTML = 'TARGET: MINER M-104 (BEARING 180°) ▶';
    ind.style.right = '16px';
    ind.style.left = 'auto';
  }
}

function hideOffscreenTargetIndicator(viewport) {
  const ind = viewport.querySelector('.offscreen-target-alert');
  if (ind) ind.style.display = 'none';
}

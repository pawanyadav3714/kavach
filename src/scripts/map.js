/**
 * KAVACH - 2D Underground Mine Map Controller
 * Handles:
 * - Direct mouse-pointer cursor drag of Rover position across subterranean tunnels
 * - Zoom, pan, reset, and hazard layer toggling
 * - Interactive personnel/miner markers displaying real-time coordinates and bio-vitals
 */

import { onRoverPositionChanged } from './camera-360.js';

// Worker database
export const MINERS_DATA = {
  'M-104': {
    id: 'M-104',
    name: 'M-104: Rakesh Sharma',
    role: 'Senior Drill Operator • Shift B (Subsurface)',
    lat: '23.4578° N',
    lng: '85.1245° E',
    depth: '-314 meters',
    sector: 'T-Section B, Gallery 4',
    heartRate: '104 BPM',
    spo2: '92%',
    temp: '37.2°C',
    resp: '22 rpm',
    ch4: '3.68%',
    o2: '18.8%',
    co: '46 ppm',
    filterLife: '42 Mins Remaining',
    statusClass: 'critical',
    statusText: 'PRIORITY 1 - IMMEDIATE RESCUE EXTRACTION',
    notes: 'Subject is conscious, pinned at lower extremity by collapsed timber prop. Distance to Rover: 42.6m. Safe zone trail reachable within 28m.'
  },
  'M-109': {
    id: 'M-109',
    name: 'M-109: Amit Kumar',
    role: 'Pneumatic Shoring Technician • Shift B',
    lat: '23.4562° N',
    lng: '85.1228° E',
    depth: '-310 meters',
    sector: 'Gallery 3, Junction North',
    heartRate: '88 BPM',
    spo2: '96%',
    temp: '36.8°C',
    resp: '18 rpm',
    ch4: '2.14%',
    o2: '19.8%',
    co: '28 ppm',
    filterLife: '78 Mins Remaining',
    statusClass: 'injured',
    statusText: 'PRIORITY 2 - INJURED / STABILIZED',
    notes: 'Subject sustained left shoulder contusion during seismic rockburst. Mobile with assistance. Airway intact.'
  },
  'M-112': {
    id: 'M-112',
    name: 'M-112: Vikram Singh',
    role: 'Ventilation & Fan Shaft Inspector',
    lat: '23.4548° N',
    lng: '85.1205° E',
    depth: '-45 meters',
    sector: 'Main Shaft Staging Platform',
    heartRate: '76 BPM',
    spo2: '99%',
    temp: '36.6°C',
    resp: '14 rpm',
    ch4: '0.42%',
    o2: '20.6%',
    co: '8 ppm',
    filterLife: '180 Mins (Fresh Airway)',
    statusClass: 'safe',
    statusText: 'SAFE STAGING / EVACUATED TO SHAFT',
    notes: 'Subject safely reached primary hoist carriage at depth -45m. Assisting surface command with gallery ventilation valve control.'
  }
};

export function initMap() {
  const mapSvg = document.getElementById('mineMapSvg');
  const viewport = document.getElementById('mapViewport');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnResetMap = document.getElementById('btnResetMap');
  const btnToggleLayers = document.getElementById('btnToggleLayers');
  const levelSelect = document.getElementById('levelSelect');
  const roverGroup = document.getElementById('roverPositionGroup');
  const sosNodeGroup = document.getElementById('sosNodeGroup');
  const hazardsLayer = document.getElementById('hazardsGroup');
  const workersGroup = document.getElementById('mineWorkersGroup');

  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let isDraggingViewport = false;
  let startX = 0;
  let startY = 0;
  let hazardsVisible = true;

  // Rover Mouse Pointer Dragging State
  let isDraggingRover = false;

  function updateTransform() {
    mapSvg.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
  }

  // Zoom In / Out
  if (btnZoomIn) {
    btnZoomIn.addEventListener('click', () => {
      scale = Math.min(scale * 1.2, 3.0);
      updateTransform();
    });
  }

  if (btnZoomOut) {
    btnZoomOut.addEventListener('click', () => {
      scale = Math.max(scale / 1.2, 0.7);
      updateTransform();
    });
  }

  if (btnResetMap) {
    btnResetMap.addEventListener('click', () => {
      scale = 1;
      translateX = 0;
      translateY = 0;
      updateTransform();
    });
  }

  // DIRECT MOUSE-POINTER DRAG OF ROVER ON MAP
  if (roverGroup) {
    roverGroup.addEventListener('mousedown', (e) => {
      e.stopPropagation(); // Don't trigger viewport pan
      isDraggingRover = true;
      roverGroup.classList.add('dragging');
    });
  }

  // Viewport Pan
  viewport.addEventListener('mousedown', (e) => {
    if (e.target.closest('button') || e.target.closest('select') || isDraggingRover) return;
    isDraggingViewport = true;
    startX = e.clientX - translateX;
    startY = e.clientY - translateY;
  });

  window.addEventListener('mousemove', (e) => {
    // 1. If dragging the rover with mouse pointer cursor:
    if (isDraggingRover && mapSvg && roverGroup) {
      const rect = mapSvg.getBoundingClientRect();
      // Calculate SVG coordinates based on current scale and bounding box
      const svgX = ((e.clientX - rect.left) / rect.width) * 820;
      const svgY = ((e.clientY - rect.top) / rect.height) * 620;

      // Constrain within map bounds
      const clampedX = Math.max(40, Math.min(780, svgX));
      const clampedY = Math.max(40, Math.min(580, svgY));

      // Move rover marker to cursor pointer location
      roverGroup.setAttribute('transform', `translate(${clampedX.toFixed(1)}, ${clampedY.toFixed(1)})`);

      // Update rover position globally
      updateRoverPositionFromCursor(clampedX, clampedY);
      return;
    }

    // 2. Viewport pan
    if (!isDraggingViewport) return;
    translateX = e.clientX - startX;
    translateY = e.clientY - startY;
    updateTransform();
  });

  window.addEventListener('mouseup', () => {
    if (isDraggingRover) {
      isDraggingRover = false;
      roverGroup?.classList.remove('dragging');
      showQuickNotification('Rover Repositioned by Mouse Pointer Cursor');
    }
    isDraggingViewport = false;
  });

  // Wheel zoom
  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    scale = Math.min(Math.max(scale * zoomFactor, 0.6), 3.5);
    updateTransform();
  }, { passive: false });

  // Toggle Hazards Layer
  if (btnToggleLayers) {
    btnToggleLayers.addEventListener('click', () => {
      hazardsVisible = !hazardsVisible;
      if (hazardsLayer) hazardsLayer.style.display = hazardsVisible ? 'inline' : 'none';
      btnToggleLayers.style.borderColor = hazardsVisible ? 'var(--border-mid)' : 'var(--neon-red)';
    });
  }

  // Interactive Marker Clicks
  if (sosNodeGroup) {
    sosNodeGroup.addEventListener('click', (e) => {
      e.stopPropagation();
      flashMarker(sosNodeGroup, '#ff2a55');
      showQuickNotification('SOS Relay Node #1 | Mesh Signal: -62 dBm | Battery: 94%');
    });
  }

  // Worker Markers Clicks on Map
  if (workersGroup) {
    const workerMarkers = workersGroup.querySelectorAll('.worker-marker');
    workerMarkers.forEach(marker => {
      marker.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = marker.dataset.id;
        openWorkerVitalsModal(id);
      });
    });
  }

  // Worker items click in sidebar manifest
  const sidebarWorkers = document.querySelectorAll('.person-item');
  sidebarWorkers.forEach(item => {
    item.addEventListener('click', () => {
      const id = item.dataset.worker;
      openWorkerVitalsModal(id);
    });
  });

  // Setup Vitals Modal Close
  setupVitalsModal();

  // Level selector change
  if (levelSelect) {
    levelSelect.addEventListener('change', (e) => {
      const selected = e.target.value;
      const depthDisplay = document.querySelector('.depth-val');
      if (selected === 'level-3') {
        if (depthDisplay) depthDisplay.textContent = '-312 m';
        showQuickNotification('Switched to Subterranean Level -3 (Depth: 312m)');
      } else if (selected === 'level-2') {
        if (depthDisplay) depthDisplay.textContent = '-198 m';
        showQuickNotification('Switched to Subterranean Level -2 (Depth: 198m)');
      } else {
        if (depthDisplay) depthDisplay.textContent = '-85 m';
        showQuickNotification('Switched to Subterranean Level -1 (Depth: 85m)');
      }
    });
  }
}

/**
 * Updates telemetry, coordinates, and local atmospheric gas exposure
 * when rover is moved via mouse cursor or joystick.
 */
export function updateRoverPositionFromCursor(x, y) {
  const coordDisplay = document.querySelector('.coord-val');
  const depthDisplay = document.querySelector('.depth-val');
  const miniRoverDot = document.querySelector('.mini-rover-dot');
  const minerDistanceEl = document.getElementById('minerDistance');
  const hudCh4 = document.getElementById('hudCh4Val');
  const hudO2 = document.getElementById('hudO2Val');
  const hudCo = document.getElementById('hudCoVal');

  // Convert map coordinates to Subterranean GPS datum
  const lat = (23.4540 + (y / 620) * 0.0050).toFixed(4);
  const lng = (85.1200 + (x / 820) * 0.0060).toFixed(4);
  const depth = Math.round(290 + (y / 620) * 35);

  if (coordDisplay) coordDisplay.textContent = `Lat: ${lat} Long: ${lng}`;
  if (depthDisplay) depthDisplay.textContent = `-${depth} m`;

  // Update Mini-Map
  if (miniRoverDot) {
    const miniX = (25 + (x / 820) * 45).toFixed(1);
    const miniY = (15 + (y / 620) * 50).toFixed(1);
    miniRoverDot.setAttribute('cx', miniX);
    miniRoverDot.setAttribute('cy', miniY);
  }

  // Calculate Distance to Trapped Miner M-104 at (285, 415)
  const dx = (x - 285);
  const dy = (y - 415);
  const pixelDist = Math.sqrt(dx * dx + dy * dy);
  // Scale: 820px ~ 1000 meters underground
  const realDistMeters = Math.max(1.5, (pixelDist * 0.42)).toFixed(1);

  if (minerDistanceEl) {
    minerDistanceEl.textContent = `${realDistMeters} m`;
  }

  // Gas gradients based on proximity to collapsed section (485, 360) and deep galleries
  const distToHazard = Math.sqrt(Math.pow(x - 485, 2) + Math.pow(y - 360, 2));
  const hazardFactor = Math.max(0, 1 - (distToHazard / 450));

  const localCh4 = (1.8 + hazardFactor * 3.1).toFixed(2);
  const localO2 = (20.8 - hazardFactor * 3.2).toFixed(1);
  const localCo = Math.round(12 + hazardFactor * 52);

  if (hudCh4) hudCh4.textContent = `${localCh4}%`;
  if (hudO2) hudO2.textContent = `${localO2}%`;
  if (hudCo) hudCo.textContent = `${localCo}p`;

  // Color-code oxygen warning if dangerous
  if (hudO2) {
    hudO2.style.fill = parseFloat(localO2) < 19.5 ? '#ffb800' : '#00ff9d';
  }

  // Update Fusion Camera & 360 visuals based on Rover motion
  onRoverPositionChanged(x, y);
}

export function openWorkerVitalsModal(workerId) {
  const data = MINERS_DATA[workerId] || MINERS_DATA['M-104'];
  const modal = document.getElementById('minerVitalsModal');
  if (!modal) return;

  document.getElementById('modalWorkerName').textContent = data.name;
  document.getElementById('modalWorkerRole').textContent = data.role;
  document.getElementById('modalLat').textContent = data.lat;
  document.getElementById('modalLng').textContent = data.lng;
  document.getElementById('modalDepth').textContent = data.depth;
  document.getElementById('modalSector').textContent = data.sector;

  document.getElementById('modalHr').textContent = data.heartRate;
  document.getElementById('modalSpo2').textContent = data.spo2;
  document.getElementById('modalTemp').textContent = data.temp;
  document.getElementById('modalResp').textContent = data.resp;

  document.getElementById('modalCh4').textContent = data.ch4;
  document.getElementById('modalO2').textContent = data.o2;
  document.getElementById('modalCo').textContent = data.co;
  document.getElementById('modalFilter').textContent = data.filterLife;

  const badge = document.getElementById('modalStatusBadge');
  if (badge) {
    badge.className = `status-indicator-badge ${data.statusClass}`;
    badge.textContent = data.statusText;
  }
  document.getElementById('modalConditionNotes').textContent = data.notes;

  modal.classList.remove('hidden');
}

function setupVitalsModal() {
  const modal = document.getElementById('minerVitalsModal');
  const btnClose = document.getElementById('btnCloseVitalsModal');
  const btnCloseBtn = document.getElementById('btnCloseVitalsModalBtn');
  const btnDispatch = document.getElementById('btnDispatchRescueToWorker');

  [btnClose, btnCloseBtn].forEach(b => {
    b?.addEventListener('click', () => modal?.classList.add('hidden'));
  });

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  if (btnDispatch) {
    btnDispatch.addEventListener('click', () => {
      alert('🚨 RESCUE VECTOR DISPATCHED: Rescue Team 1 & Autonomous Rover lock-on target coordinates!');
      modal?.classList.add('hidden');
    });
  }
}

function flashMarker(element, color) {
  element.style.filter = `drop-shadow(0 0 20px ${color})`;
  setTimeout(() => {
    element.style.filter = '';
  }, 1000);
}

function showQuickNotification(msg) {
  let toast = document.getElementById('mapQuickToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'mapQuickToast';
    toast.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(11, 22, 38, 0.95);
      border: 1px solid #00e5ff;
      color: #00e5ff;
      padding: 8px 16px;
      border-radius: 6px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.8);
      z-index: 100;
      pointer-events: none;
      transition: opacity 0.3s ease;
    `;
    document.getElementById('mapViewport').appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    toast.style.opacity = '0';
  }, 2800);
}

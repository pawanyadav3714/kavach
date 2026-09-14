/**
 * KAVACH - Dynamic Real-Time Telemetry & Environmental Simulation Engine
 * Manages:
 * - Continuous, louder industrial hazard warning beeps (Web Audio API)
 * - Autonomous subterranean rover crawl along the safe zone
 * - Dynamic GPS coordinates, depth, battery, and team distance updates
 * - YOLOv8 target distance tracking and bounding box breathing
 * - Real-time LSTM countdown and atmospheric gas fluctuations
 */

import { onRoverPositionChanged } from './camera-360.js';

let audioCtx = null;
let isSoundMuted = false;
let alarmTimer = null;
let isSimulationRunning = true;
let simSpeed = 1; // 1x, 2x, 5x

// Rover Waypoints along the Breathable Safe Zone
const ROVER_WAYPOINTS = [
  { x: 180, y: 70, lat: 23.4550, lng: 85.1210, depth: 305, distToMiner: 58.4 },
  { x: 180, y: 140, lat: 23.4555, lng: 85.1218, depth: 308, distToMiner: 52.0 },
  { x: 180, y: 180, lat: 23.4560, lng: 85.1224, depth: 310, distToMiner: 48.2 },
  { x: 210, y: 215, lat: 23.4563, lng: 85.1229, depth: 311, distToMiner: 45.1 },
  { x: 235, y: 240, lat: 23.4565, lng: 85.1232, depth: 311, distToMiner: 43.8 },
  { x: 235, y: 300, lat: 23.4567, lng: 85.1234, depth: 312, distToMiner: 42.6 }, // Mockup default
  { x: 250, y: 315, lat: 23.4570, lng: 85.1238, depth: 313, distToMiner: 38.2 },
  { x: 265, y: 325, lat: 23.4573, lng: 85.1242, depth: 313, distToMiner: 34.5 },
  { x: 270, y: 370, lat: 23.4577, lng: 85.1247, depth: 314, distToMiner: 28.1 },
  { x: 270, y: 410, lat: 23.4582, lng: 85.1252, depth: 315, distToMiner: 22.4 }
];

let currentWpIndex = 5; // Start near mockup position (235, 300) -> (265, 325)
let nextWpIndex = 6;
let wpProgress = 0; // 0 to 1 between waypoints
let roverDirection = 1; // 1 = forward, -1 = reverse

export function initTelemetrySimulation() {
  const clockEl = document.getElementById('liveClock');
  const thermalTs = document.getElementById('thermalTimestamp');
  const yoloTs = document.getElementById('yoloTimestamp');
  const lstmCountdown = document.getElementById('lstmCountdown');
  const hudCh4 = document.getElementById('hudCh4Val');
  const hudTemp = document.getElementById('hudTempVal');
  const audioToggle = document.getElementById('audioAlarmToggle');
  const returnRangeEl = document.getElementById('returnRangeValue');
  const batteryPctEl = document.getElementById('batteryPct');
  const minerDistanceEl = document.getElementById('minerDistance');
  const coordDisplay = document.querySelector('.coord-val');
  const depthDisplay = document.querySelector('.depth-val');
  const roverGroup = document.getElementById('roverPositionGroup');
  const miniRoverDot = document.querySelector('.mini-rover-dot');

  // 1. Live Synchronized Clocks
  function updateClocks() {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(now.getDate()).padStart(2, '0');
    const month = months[now.getMonth()];
    const year = 2026;
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    const formattedTime = `${hours}:${minutes}:${seconds}`;
    const headerDate = `${day} ${month} ${year} | ${formattedTime}`;
    const cameraDate = `${year}-${String(now.getMonth() + 1).padStart(2, '0')}-${day} ${formattedTime}`;

    if (clockEl) clockEl.textContent = headerDate;
    if (thermalTs) thermalTs.textContent = cameraDate;
    if (yoloTs) yoloTs.textContent = cameraDate;
  }
  setInterval(updateClocks, 1000);
  updateClocks();

  // 2. LSTM Explosive LEL Countdown Timer
  let countdownSecs = 840; // 14 mins
  setInterval(() => {
    if (!isSimulationRunning) return;
    countdownSecs -= simSpeed;
    if (countdownSecs < 0) countdownSecs = 840;

    const mins = Math.floor(countdownSecs / 60);
    const secs = countdownSecs % 60;
    if (lstmCountdown) {
      lstmCountdown.textContent = `${mins} Mins ${String(secs).padStart(2, '0')}s to Explosive LEL`;
    }
  }, 1000);

  // 3. CONTINUOUS LOUDER INDUSTRIAL WARNING BEEP (Web Audio API)
  function initAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  // Double pulse tactical emergency alarm (louder, continuous)
  function playContinuousHazardBeep() {
    if (isSoundMuted || !isSimulationRunning) return;
    try {
      initAudioContext();
      if (!audioCtx) return;

      const now = audioCtx.currentTime;

      // Pulse 1: 920 Hz
      playTone(920, 800, now, 0.14, 0.20);
      // Pulse 2: 980 Hz (after 160ms)
      playTone(980, 840, now + 0.16, 0.14, 0.20);
    } catch (e) {
      console.warn('Audio play exception:', e);
    }
  }

  function playTone(freqStart, freqEnd, startTime, duration, volume) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    // Sharp square/sawtooth wave for tactical industrial authority
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, startTime + duration);

    // Bandpass filter to avoid abrasive distortion while keeping high presence
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 2.0;

    // Louder volume envelope (0.20 gain)
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.setValueAtTime(volume, startTime + duration - 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  // Continuous beeping every 1.6 seconds while warning is active
  alarmTimer = setInterval(playContinuousHazardBeep, 1600);

  // Auto-start audio context on first user gesture anywhere
  const enableAudioOnGesture = () => {
    initAudioContext();
    playContinuousHazardBeep();
    window.removeEventListener('click', enableAudioOnGesture);
    window.removeEventListener('keydown', enableAudioOnGesture);
  };
  window.addEventListener('click', enableAudioOnGesture, { once: true });
  window.addEventListener('keydown', enableAudioOnGesture, { once: true });

  // Mute / Unmute Button
  if (audioToggle) {
    audioToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      initAudioContext();
      isSoundMuted = !isSoundMuted;

      if (isSoundMuted) {
        audioToggle.classList.add('muted');
        audioToggle.title = 'Hazard Sound Muted - Click to Enable Continuous Beep';
        const banner = document.getElementById('lstmAlertBanner');
        if (banner) banner.classList.remove('beeping-active');
      } else {
        audioToggle.classList.remove('muted');
        audioToggle.title = 'Hazard Sound Active (Continuous Loud Beep) - Click to Mute';
        playContinuousHazardBeep();
      }
    });
  }

  // 4. DYNAMIC ROVER MOVEMENT & TELEMETRY SIMULATION
  let baseCh4 = 3.52;
  let baseBattery = 78;
  let baseReturnRange = 400;
  let team1Dist = 2.8;
  let team2Dist = 5.4;

  let lastTime = performance.now();

  function simulationStep(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    if (isSimulationRunning) {
      // Advance rover along waypoints (smooth interpolation)
      wpProgress += (dt * 0.08 * simSpeed);

      if (wpProgress >= 1) {
        wpProgress = 0;
        currentWpIndex += roverDirection;
        nextWpIndex = currentWpIndex + roverDirection;

        // Bounce back and forth along safe zone
        if (nextWpIndex >= ROVER_WAYPOINTS.length) {
          roverDirection = -1;
          nextWpIndex = currentWpIndex - 1;
        } else if (nextWpIndex < 0) {
          roverDirection = 1;
          nextWpIndex = 1;
        }
      }

      const p1 = ROVER_WAYPOINTS[currentWpIndex];
      const p2 = ROVER_WAYPOINTS[nextWpIndex];

      if (p1 && p2) {
        // Interpolate position
        const curX = p1.x + (p2.x - p1.x) * wpProgress;
        const curY = p1.y + (p2.y - p1.y) * wpProgress;
        const curLat = (p1.lat + (p2.lat - p1.lat) * wpProgress).toFixed(4);
        const curLng = (p1.lng + (p2.lng - p1.lng) * wpProgress).toFixed(4);
        const curDepth = Math.round(p1.depth + (p2.depth - p1.depth) * wpProgress);
        const curDistToMiner = (p1.distToMiner + (p2.distToMiner - p1.distToMiner) * wpProgress).toFixed(1);

        // Update 2D Map Rover SVG Marker Position
        if (roverGroup) {
          roverGroup.setAttribute('transform', `translate(${curX.toFixed(1)}, ${curY.toFixed(1)})`);
        }

        // Update Mini-Map Radar Dot Position
        if (miniRoverDot) {
          const miniX = (25 + (curX / 820) * 45).toFixed(1);
          const miniY = (15 + (curY / 620) * 50).toFixed(1);
          miniRoverDot.setAttribute('cx', miniX);
          miniRoverDot.setAttribute('cy', miniY);
        }

        // Update Sidebar Telemetry Coordinates & Depth
        if (coordDisplay) {
          coordDisplay.textContent = `Lat: ${curLat} Long: ${curLng}`;
        }
        if (depthDisplay) {
          depthDisplay.textContent = `-${curDepth} m`;
        }

        // Update Distance to Miner in YOLOv8 Panel
        if (minerDistanceEl) {
          minerDistanceEl.textContent = `${curDistToMiner} m`;
        }

        // Notify Fusion Camera & 360 Gimbal of Rover Motion
        onRoverPositionChanged(curX, curY);
      }

      // Dynamic Micro-Jitter of All Atmospheric & Poisonous Gases
      const ch4Jitter = (Math.sin(now * 0.002) * 0.06);
      const ch4Rising = ((840 - countdownSecs) / 840) * 0.4;
      const currentCh4 = (baseCh4 + ch4Jitter + ch4Rising).toFixed(2);

      // Oxygen decreases as methane & toxic gases displace it
      const currentO2 = Math.max(16.5, (19.4 - (currentCh4 - 3.2) * 0.9 + Math.cos(now * 0.0018) * 0.08)).toFixed(1);
      const currentCo = Math.round(40 + (currentCh4 - 3.2) * 8 + Math.sin(now * 0.0025) * 3);
      const currentH2s = (3.8 + Math.sin(now * 0.0015) * 0.4).toFixed(1);
      const currentCo2 = (1.75 + (currentCh4 - 3.2) * 0.2 + Math.cos(now * 0.002) * 0.06).toFixed(2);
      const currentNo2 = (2.2 + Math.sin(now * 0.001) * 0.2).toFixed(1);

      // Update Floating HUD on Rover
      if (hudCh4) hudCh4.textContent = `${currentCh4}%`;
      const hudO2 = document.getElementById('hudO2Val');
      if (hudO2) {
        hudO2.textContent = `${currentO2}%`;
        hudO2.style.fill = parseFloat(currentO2) < 19.5 ? '#ffb800' : '#00ff9d';
      }
      const hudCo = document.getElementById('hudCoVal');
      if (hudCo) hudCo.textContent = `${currentCo}p`;

      const tempJitter = Math.round(38 + Math.sin(now * 0.001) * 1.5);
      if (hudTemp) hudTemp.textContent = `${tempJitter}°C`;

      // Update AI Analytics View - Multi-Gas Poisonous Matrix
      const anCh4Val = document.getElementById('anCh4Val');
      const anCh4Bar = document.getElementById('anCh4Bar');
      if (anCh4Val) anCh4Val.textContent = `${currentCh4} %`;
      if (anCh4Bar) anCh4Bar.style.width = `${Math.min(100, (currentCh4 / 5.0) * 100).toFixed(0)}%`;

      const anO2Val = document.getElementById('anO2Val');
      const anO2Bar = document.getElementById('anO2Bar');
      const anO2Status = document.getElementById('anO2Status');
      if (anO2Val) anO2Val.textContent = `${currentO2} %`;
      if (anO2Bar) anO2Bar.style.width = `${Math.min(100, (currentO2 / 21.0) * 100).toFixed(0)}%`;
      if (anO2Status) {
        if (parseFloat(currentO2) < 19.5) {
          anO2Status.textContent = 'HYPOXIA ALERT - BELOW 19.5%';
          anO2Status.style.color = '#ffb800';
        } else {
          anO2Status.textContent = 'BREATHABLE THRESHOLD';
          anO2Status.style.color = 'var(--neon-green)';
        }
      }

      const anCoVal = document.getElementById('anCoVal');
      const anCoBar = document.getElementById('anCoBar');
      if (anCoVal) anCoVal.textContent = `${currentCo} ppm`;
      if (anCoBar) anCoBar.style.width = `${Math.min(100, (currentCo / 60) * 100).toFixed(0)}%`;

      const anH2sVal = document.getElementById('anH2sVal');
      const anH2sBar = document.getElementById('anH2sBar');
      if (anH2sVal) anH2sVal.textContent = `${currentH2s} ppm`;
      if (anH2sBar) anH2sBar.style.width = `${Math.min(100, (currentH2s / 10.0) * 100).toFixed(0)}%`;

      const anCo2Val = document.getElementById('anCo2Val');
      const anCo2Bar = document.getElementById('anCo2Bar');
      if (anCo2Val) anCo2Val.textContent = `${currentCo2} %`;
      if (anCo2Bar) anCo2Bar.style.width = `${Math.min(100, (currentCo2 / 3.0) * 100).toFixed(0)}%`;

      const anNo2Val = document.getElementById('anNo2Val');
      const anNo2Bar = document.getElementById('anNo2Bar');
      if (anNo2Val) anNo2Val.textContent = `${currentNo2} ppm`;
      if (anNo2Bar) anNo2Bar.style.width = `${Math.min(100, (currentNo2 / 5.0) * 100).toFixed(0)}%`;

      // Safe Return Range & Battery Slow Drain
      const rangeDrain = Math.floor(((840 - countdownSecs) / 840) * 12);
      const currentRange = Math.max(380, baseReturnRange - rangeDrain);
      if (returnRangeEl) returnRangeEl.textContent = `${currentRange}m`;

      if (batteryPctEl && countdownSecs % 60 === 0) {
        const curPct = Math.max(74, baseBattery - Math.floor(rangeDrain / 4));
        batteryPctEl.textContent = `Battery: ${curPct}%`;
      }

      // Rescue Teams Advancing
      const teamAdvancement = ((840 - countdownSecs) / 840) * 0.3;
      const t1 = Math.max(2.1, (team1Dist - teamAdvancement)).toFixed(1);
      const t2 = Math.max(4.6, (team2Dist - teamAdvancement)).toFixed(1);

      const teamDists = document.querySelectorAll('.team-dist');
      if (teamDists.length >= 2) {
        teamDists[0].textContent = `${t1} km`;
        teamDists[1].textContent = `${t2} km`;
      }
    }

    requestAnimationFrame(simulationStep);
  }

  requestAnimationFrame(simulationStep);

  // 5. Populate Incident Timeline
  populateIncidentLog();

  // 6. Build Interactive Floating Simulation Controls Bar
  createSimulationControlBar();
}

/**
 * Creates an interactive simulation control panel at the bottom of the screen
 * allowing live control of simulation playback, speed (1x, 2x, 5x), gas surge, and SOS drop.
 */
function createSimulationControlBar() {
  const existing = document.getElementById('simControlBar');
  if (existing) existing.remove();

  const bar = document.createElement('div');
  bar.id = 'simControlBar';
  bar.className = 'simulation-hud-bar';
  bar.innerHTML = `
    <div class="sim-hud-status">
      <span class="sim-pulse-dot"></span>
      <span class="sim-title">LIVE SIMULATION</span>
    </div>
    <div class="sim-hud-controls">
      <button class="btn-sim-action" id="btnSimPlayPause" title="Pause/Resume Simulation">
        <span id="simPlayPauseIcon">❚❚</span> <span id="simPlayPauseText">PAUSE</span>
      </button>
      <div class="sim-speed-selector">
        <button class="btn-speed active" data-speed="1">1X</button>
        <button class="btn-speed" data-speed="2">2X</button>
        <button class="btn-speed" data-speed="5">5X</button>
      </div>
      <button class="btn-sim-action hazard" id="btnSimGasSurge" title="Simulate Immediate Methane Surge">
        ⚠️ GAS SURGE (+1.2% CH4)
      </button>
      <button class="btn-sim-action relay" id="btnSimDeploySos" title="Drop SOS Relay Node at Rover Position">
        📍 DROP SOS NODE
      </button>
    </div>
  `;

  document.body.appendChild(bar);

  // Play / Pause
  const btnPlayPause = document.getElementById('btnSimPlayPause');
  const playIcon = document.getElementById('simPlayPauseIcon');
  const playText = document.getElementById('simPlayPauseText');

  btnPlayPause?.addEventListener('click', () => {
    isSimulationRunning = !isSimulationRunning;
    if (isSimulationRunning) {
      playIcon.textContent = '❚❚';
      playText.textContent = 'PAUSE';
      btnPlayPause.classList.remove('paused');
    } else {
      playIcon.textContent = '▶';
      playText.textContent = 'RESUME';
      btnPlayPause.classList.add('paused');
    }
  });

  // Speed Selector
  const speedBtns = bar.querySelectorAll('.btn-speed');
  speedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      speedBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      simSpeed = parseInt(btn.dataset.speed, 10) || 1;
    });
  });

  // Gas Surge Simulation
  const btnSurge = document.getElementById('btnSimGasSurge');
  btnSurge?.addEventListener('click', () => {
    const hudCh4 = document.getElementById('hudCh4Val');
    if (hudCh4) {
      hudCh4.textContent = '4.78%';
      hudCh4.style.color = '#ff2a55';
      hudCh4.style.fontSize = '13px';
    }
    const alertBanner = document.getElementById('lstmAlertBanner');
    if (alertBanner) {
      alertBanner.style.animationDuration = '0.8s';
      alertBanner.style.boxShadow = '0 0 35px rgba(255, 42, 85, 0.9)';
    }
    showToast('⚠️ METHANE SURGE TRIGGERED: Level -3 CH4 spiked to 4.78% (Critical LEL 5.0% Imminent!)');
  });

  // Dynamic SOS Drop on Current Rover Coordinates
  const btnDeploySos = document.getElementById('btnSimDeploySos');
  btnDeploySos?.addEventListener('click', () => {
    const roverGroup = document.getElementById('roverPositionGroup');
    const hazardsLayer = document.getElementById('hazardsGroup');
    if (roverGroup && hazardsLayer) {
      const transform = roverGroup.getAttribute('transform') || 'translate(265, 325)';
      const newSosNode = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      newSosNode.setAttribute('transform', transform);
      newSosNode.setAttribute('class', 'sos-marker-group');
      newSosNode.innerHTML = `
        <circle cx="0" cy="0" r="14" fill="rgba(255, 42, 85, 0.25)" stroke="#ff2a55" stroke-width="2" class="sos-pulse-ring"/>
        <line x1="-5" y1="-5" x2="5" y2="5" stroke="#ff2a55" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="5" y1="-5" x2="-5" y2="5" stroke="#ff2a55" stroke-width="2.5" stroke-linecap="round"/>
        <text x="12" y="4" fill="#ff2a55" class="font-mono font-bold" font-size="10">Active SOS Node #2</text>
      `;
      hazardsLayer.appendChild(newSosNode);
      showToast('📍 NEW SOS RELAY NODE DEPLOYED at current Rover position! RF Mesh repeating.');
    }
  });
}

function showToast(msg) {
  let toast = document.getElementById('simToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'simToast';
    toast.className = 'sim-toast-popup';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 4000);
}

function populateIncidentLog() {
  const container = document.getElementById('incidentLogTimeline');
  if (!container) return;

  const incidents = [
    { time: '14:32:17', level: 'crit', desc: 'CRITICAL: LSTM model predicts explosive Lower Explosive Limit (LEL 5.0%) breach in 14 minutes.' },
    { time: '14:28:40', level: 'info', desc: 'YOLOv8 detected 1 trapped miner at T-Section B (Distance: 42.6m, Confidence: 93.4%).' },
    { time: '14:24:12', level: 'info', desc: 'Autonomous SOS Relay Mesh Node #1 successfully dropped and anchored at East Junction (525m, 175m).' },
    { time: '14:18:55', level: 'warn', desc: 'Obstacle detected: Blocked tunnel corridor and collapsed timber shoring at grid (485m, 360m).' },
    { time: '14:10:02', level: 'info', desc: 'Breathable Safe Zone corridor established from Main Shaft (0m) along Galleries A & B.' },
    { time: '14:00:00', level: 'info', desc: 'KAVACH Rover-04 deployed into Level -3 (Depth: -312m). Telemetry links operational.' },
  ];

  container.innerHTML = incidents.map(item => `
    <div class="log-entry">
      <span class="log-time">${item.time}</span>
      <span class="log-badge ${item.level}">${item.level.toUpperCase()}</span>
      <span class="log-desc">${item.desc}</span>
    </div>
  `).join('');
}

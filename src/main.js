/**
 * KAVACH: AI-Powered Subterranean Mine Rescue Command Center
 * Application Orchestrator
 */

import { initMap } from './scripts/map.js';
import { initCameraFusion } from './scripts/camera-fusion.js';
import { initYoloVision } from './scripts/yolo-vision.js';
import { initPdfGenerator } from './scripts/pdf-report.js';
import { initTelemetrySimulation } from './scripts/telemetry-sim.js';
import { renderLstmChart } from './scripts/analytics-chart.js';
import { initJoystick } from './scripts/joystick.js';
import { init360CameraGimbal } from './scripts/camera-360.js';

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Core Subsystems
  initMap();
  initCameraFusion();
  initYoloVision();
  init360CameraGimbal();
  initPdfGenerator();
  initTelemetrySimulation();
  initJoystick();

  // Handle Navigation Tabs
  setupNavigation();

  // Handle Rover Controls
  setupRoverControls();
});

function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const mainDashboard = document.getElementById('mainDashboardView');
  const secondaryViews = document.querySelectorAll('.secondary-view');
  const viewAnalytics = document.getElementById('viewAnalytics');
  const viewRover = document.getElementById('viewRoverControl');
  const viewIncident = document.getElementById('viewIncidentLog');

  function hideAllSecondaryViews() {
    secondaryViews.forEach(v => v.classList.add('hidden'));
    mainDashboard.style.display = 'grid';
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      const tab = item.dataset.tab;

      if (tab === 'dashboard' || tab === 'mapview' || tab === 'camerafeeds') {
        hideAllSecondaryViews();
        // If mapview, can optionally focus or maximize left panel; if camera feeds, right panel
      } else if (tab === 'analytics') {
        secondaryViews.forEach(v => v.classList.add('hidden'));
        mainDashboard.style.display = 'none';
        if (viewAnalytics) {
          viewAnalytics.classList.remove('hidden');
          setTimeout(renderLstmChart, 50);
        }
      } else if (tab === 'rovercontrol') {
        secondaryViews.forEach(v => v.classList.add('hidden'));
        mainDashboard.style.display = 'none';
        if (viewRover) viewRover.classList.remove('hidden');
      } else if (tab === 'incidentlog') {
        secondaryViews.forEach(v => v.classList.add('hidden'));
        mainDashboard.style.display = 'none';
        if (viewIncident) viewIncident.classList.remove('hidden');
      }
    });
  });

  // Close buttons on secondary views
  const closeBtns = document.querySelectorAll('.btn-close-view');
  closeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      hideAllSecondaryViews();
      navItems.forEach(n => {
        if (n.dataset.tab === 'dashboard') n.classList.add('active');
        else n.classList.remove('active');
      });
    });
  });
}

function setupRoverControls() {
  const btnDeploySos = document.getElementById('btnDropSosPayload');
  const btnAutoReturn = document.getElementById('btnAutoReturn');
  const btnEmergencyStop = document.getElementById('btnEmergencyStop');
  const dpadButtons = document.querySelectorAll('.dpad-btn');

  if (btnDeploySos) {
    btnDeploySos.addEventListener('click', () => {
      alert('📡 DEPLOYED: Subterranean SOS Mesh Node dropped at current rover location. RF Mesh Relay synchronizing.');
    });
  }

  if (btnAutoReturn) {
    btnAutoReturn.addEventListener('click', () => {
      alert('⚡ AUTONOMOUS RETURN ENGAGED: Rover executing reverse safe-zone pathing along 400m tether.');
    });
  }

  if (btnEmergencyStop) {
    btnEmergencyStop.addEventListener('click', () => {
      alert('⛔ EMERGENCY BRAKE: Rover track motors locked. Standby mode active.');
    });
  }

  dpadButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.style.transform = 'scale(0.92)';
      setTimeout(() => btn.style.transform = '', 150);
    });
  });
}

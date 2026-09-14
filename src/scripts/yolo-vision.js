/**
 * KAVACH - YOLOv8 AI Vision Controller
 * Manages bounding box tracking, detection classification, and live telemetry updates.
 */

export function initYoloVision() {
  const bbox = document.getElementById('minerBBox');
  const distanceEl = document.getElementById('minerDistance');
  const telemetryHud = document.getElementById('yoloTelemetryHud');

  // Subtle real-time sensor fluctuation for photorealism
  let baseDistance = 42.6;

  setInterval(() => {
    // Micro-jitter of distance (+/- 0.1m)
    const jitter = (Math.random() * 0.2 - 0.1);
    const currentDist = (baseDistance + jitter).toFixed(1);
    if (distanceEl) {
      distanceEl.textContent = `${currentDist} m`;
    }
  }, 2500);

  // Click on bounding box to isolate target
  if (bbox) {
    bbox.addEventListener('click', () => {
      bbox.style.transform = 'scale(1.02)';
      if (telemetryHud) {
        telemetryHud.style.borderColor = '#00ff9d';
        telemetryHud.style.boxShadow = '0 0 20px rgba(0, 255, 157, 0.4)';
      }
      setTimeout(() => {
        bbox.style.transform = '';
        if (telemetryHud) {
          telemetryHud.style.borderColor = 'var(--border-mid)';
          telemetryHud.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.8)';
        }
      }, 1500);
    });
  }
}

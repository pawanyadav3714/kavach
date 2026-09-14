/**
 * KAVACH - Mouse-Pointer Analog Joystick Controller
 * Provides real-time cursor teleoperation of the subterranean rover.
 * Moving the joystick knob with the mouse pointer steers and drives the rover in real time across the 2D Underground Mine Map.
 */

import { updateRoverPositionFromCursor } from './map.js';

let isJoystickActive = false;
let joyBase = null;
let joyKnob = null;
let joyVectorEl = null;
let joyThrottleEl = null;
let joyHeadingEl = null;

let normX = 0; // -1 to +1
let normY = 0; // -1 to +1
let throttle = 0; // 0 to 100%
let heading = 0; // 0 to 360 degrees

// Rover position driven by joystick
let roverX = 265;
let roverY = 325;
const BASE_RADIUS = 60; // Max radius of knob travel

export function initJoystick() {
  joyBase = document.getElementById('joystickBase');
  joyKnob = document.getElementById('joystickKnob');
  joyVectorEl = document.getElementById('joyVector');
  joyThrottleEl = document.getElementById('joyThrottle');
  joyHeadingEl = document.getElementById('joyHeading');

  if (!joyBase || !joyKnob) return;

  function handlePointerDown(e) {
    isJoystickActive = true;
    joyKnob.classList.add('active');
    handlePointerMove(e);
  }

  function handlePointerMove(e) {
    if (!isJoystickActive) return;

    const rect = joyBase.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Limit travel to BASE_RADIUS
    const clampedDist = Math.min(distance, BASE_RADIUS);
    const angle = Math.atan2(dy, dx);

    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;

    joyKnob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;

    // Normalized vectors (-1 to 1)
    normX = (knobX / BASE_RADIUS);
    normY = (knobY / BASE_RADIUS);
    throttle = Math.round((clampedDist / BASE_RADIUS) * 100);

    // Heading in degrees (0 to 360)
    let deg = Math.round((angle * 180 / Math.PI) + 90);
    if (deg < 0) deg += 360;
    heading = deg;

    // Update Telemetry Display
    if (joyVectorEl) {
      const signX = normX >= 0 ? '+' : '';
      const signY = normY >= 0 ? '+' : '';
      joyVectorEl.textContent = `X: ${signX}${normX.toFixed(2)}, Y: ${signY}${normY.toFixed(2)}`;
    }
    if (joyThrottleEl) {
      joyThrottleEl.textContent = `${throttle}%`;
    }
    if (joyHeadingEl) {
      joyHeadingEl.textContent = `${String(heading).padStart(3, '0')}°`;
    }
  }

  function handlePointerUp() {
    if (!isJoystickActive) return;
    isJoystickActive = false;
    joyKnob.classList.remove('active');
    // Spring back to center
    joyKnob.style.transform = 'translate(-50%, -50%)';
    normX = 0;
    normY = 0;
    throttle = 0;

    if (joyVectorEl) joyVectorEl.textContent = 'X: +0.00, Y: +0.00';
    if (joyThrottleEl) joyThrottleEl.textContent = '0%';
  }

  joyBase.addEventListener('mousedown', handlePointerDown);
  window.addEventListener('mousemove', handlePointerMove);
  window.addEventListener('mouseup', handlePointerUp);

  // Touch support for mobile / tablets
  joyBase.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) handlePointerDown(e.touches[0]);
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) handlePointerMove(e.touches[0]);
  }, { passive: true });
  window.addEventListener('touchend', handlePointerUp);

  // Continuous loop translating rover position based on joystick vector
  let lastFrame = performance.now();
  function driveLoop(now) {
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;

    if (throttle > 2) {
      const roverGroup = document.getElementById('roverPositionGroup');
      if (roverGroup) {
        // Current position
        const currentTransform = roverGroup.getAttribute('transform') || 'translate(265, 325)';
        const match = currentTransform.match(/translate\(([^,]+),\s*([^)]+)\)/);
        if (match) {
          roverX = parseFloat(match[1]);
          roverY = parseFloat(match[2]);
        }

        // Move rover: speed proportional to throttle
        const moveSpeed = 120; // pixels per second at 100% throttle
        roverX += normX * (throttle / 100) * moveSpeed * dt;
        roverY += normY * (throttle / 100) * moveSpeed * dt;

        // Clamp inside map boundaries
        roverX = Math.max(50, Math.min(770, roverX));
        roverY = Math.max(50, Math.min(570, roverY));

        roverGroup.setAttribute('transform', `translate(${roverX.toFixed(1)}, ${roverY.toFixed(1)})`);

        // Update Coordinates, Depth, Gas sensors, Distance to trapped miners
        updateRoverPositionFromCursor(roverX, roverY);

        // Dynamically adjust traction motor loads
        const motor1 = document.getElementById('motor1Load');
        const motor2 = document.getElementById('motor2Load');
        const trackSlip = document.getElementById('trackSlip');

        if (motor1) motor1.textContent = `${Math.min(99, Math.round(50 + throttle * 0.48))}% Load`;
        if (motor2) motor2.textContent = `${Math.min(99, Math.round(50 + throttle * 0.46))}% Load`;
        if (trackSlip) trackSlip.textContent = `${(1.5 + (throttle / 100) * 2.8).toFixed(1)}%`;
      }
    }

    requestAnimationFrame(driveLoop);
  }
  requestAnimationFrame(driveLoop);
}

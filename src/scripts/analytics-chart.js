/**
 * KAVACH - AI Analytics Multi-Gas & Oxygen Dynamics Chart
 * Draws high-resolution canvas chart showing:
 * - Real-time CH4 (Methane) rising toward explosive 5.0% LEL
 * - Real-time O2 (Oxygen Concentration) dropping toward hypoxia < 19.5%
 * - Dual hazard thresholds
 */

export function renderLstmChart() {
  const canvas = document.getElementById('lstmGasChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Clear
  ctx.fillStyle = '#060b13';
  ctx.fillRect(0, 0, w, h);

  // Margins
  const padLeft = 60;
  const padRight = 60;
  const padTop = 35;
  const padBottom = 45;
  const chartW = w - padLeft - padRight;
  const chartH = h - padTop - padBottom;

  // Grid lines
  ctx.strokeStyle = '#15253e';
  ctx.lineWidth = 1;

  // Y-axis grid left (CH4: 0% to 6%)
  const yTicks = [0, 1, 2, 3, 4, 5, 6];
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'right';

  yTicks.forEach(tick => {
    const y = padTop + chartH - (tick / 6) * chartH;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(w - padRight, y);
    ctx.stroke();
    ctx.fillText(`${tick}.0% CH4`, padLeft - 8, y + 4);
  });

  // Y-axis grid right (O2: 16% to 22%)
  ctx.textAlign = 'left';
  const o2Ticks = [16, 17, 18, 19, 20, 21, 22];
  o2Ticks.forEach((tick, idx) => {
    const y = padTop + chartH - (idx / 6) * chartH;
    ctx.fillStyle = '#10b981';
    ctx.fillText(`${tick}% O2`, w - padRight + 8, y + 4);
  });

  // X-axis ticks (Minutes: -20, -10, NOW, +10, +20, +30)
  const xTicks = [
    { val: '-20m', xFrac: 0 },
    { val: '-10m', xFrac: 0.25 },
    { val: 'NOW', xFrac: 0.5 },
    { val: '+10m', xFrac: 0.75 },
    { val: '+20m', xFrac: 1.0 }
  ];

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  xTicks.forEach(t => {
    const x = padLeft + t.xFrac * chartW;
    ctx.beginPath();
    ctx.moveTo(x, padTop);
    ctx.lineTo(x, padTop + chartH);
    ctx.strokeStyle = '#16273f';
    ctx.stroke();
    ctx.fillText(t.val, x, h - padBottom + 20);
  });

  // Threshold 1: CH4 5.0% LEL (CRITICAL EXPLOSIVE LIMIT)
  const y5pct = padTop + chartH - (5.0 / 6) * chartH;
  ctx.strokeStyle = '#ff2a55';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(padLeft, y5pct);
  ctx.lineTo(w - padRight, y5pct);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#ff2a55';
  ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CRITICAL LOWER EXPLOSIVE LIMIT (5.0% LEL)', padLeft + 10, y5pct - 6);

  // Threshold 2: O2 19.5% Minimum Breathable Safe Limit
  // 19.5% on right scale: (19.5 - 16) / 6 = 3.5 / 6
  const yO2Limit = padTop + chartH - ((19.5 - 16) / 6) * chartH;
  ctx.strokeStyle = '#ffb800';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(padLeft, yO2Limit);
  ctx.lineTo(w - padRight, yO2Limit);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#ffb800';
  ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('SAFE O2 BREATHABLE MINIMUM (19.5%)', w - padRight - 10, yO2Limit - 6);

  // ==========================================
  // CURVE 1: CH4 Methane (Historic + Projected)
  // ==========================================
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 2.8;
  ctx.shadowColor = 'rgba(0, 229, 255, 0.6)';
  ctx.shadowBlur = 10;
  ctx.beginPath();

  const ch4Points = [
    { xFrac: 0, yVal: 1.2 },
    { xFrac: 0.15, yVal: 1.5 },
    { xFrac: 0.3, yVal: 2.1 },
    { xFrac: 0.4, yVal: 2.8 },
    { xFrac: 0.5, yVal: 3.52 }, // Current
  ];

  ch4Points.forEach((pt, idx) => {
    const px = padLeft + pt.xFrac * chartW;
    const py = padTop + chartH - (pt.yVal / 6) * chartH;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.shadowBlur = 0;

  // CH4 Prediction Curve
  const nowX = padLeft + 0.5 * chartW;
  const nowCh4Y = padTop + chartH - (3.52 / 6) * chartH;
  ctx.strokeStyle = '#ffb800';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  ctx.moveTo(nowX, nowCh4Y);

  const ch4Pred = [
    { xFrac: 0.5, yVal: 3.52 },
    { xFrac: 0.65, yVal: 4.2 },
    { xFrac: 0.85, yVal: 5.0 }, // Crosses 5.0% LEL at +14m
    { xFrac: 1.0, yVal: 5.5 }
  ];
  ch4Pred.forEach(pt => {
    ctx.lineTo(padLeft + pt.xFrac * chartW, padTop + chartH - (pt.yVal / 6) * chartH);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // ==========================================
  // CURVE 2: O2 Oxygen Depletion Curve
  // ==========================================
  ctx.strokeStyle = '#00ff9d';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(0, 255, 157, 0.5)';
  ctx.shadowBlur = 8;
  ctx.beginPath();

  const o2Points = [
    { xFrac: 0, o2: 20.8 },
    { xFrac: 0.15, o2: 20.5 },
    { xFrac: 0.3, o2: 20.0 },
    { xFrac: 0.4, o2: 19.6 },
    { xFrac: 0.5, o2: 19.1 }, // Current
  ];
  o2Points.forEach((pt, idx) => {
    const px = padLeft + pt.xFrac * chartW;
    const py = padTop + chartH - ((pt.o2 - 16) / 6) * chartH;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.shadowBlur = 0;

  // O2 Prediction (Decays below 18%)
  const nowO2Y = padTop + chartH - ((19.1 - 16) / 6) * chartH;
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(nowX, nowO2Y);

  const o2Pred = [
    { xFrac: 0.5, o2: 19.1 },
    { xFrac: 0.65, o2: 18.6 },
    { xFrac: 0.85, o2: 17.8 }, // Hypoxia dangerous
    { xFrac: 1.0, o2: 17.1 }
  ];
  o2Pred.forEach(pt => {
    ctx.lineTo(padLeft + pt.xFrac * chartW, padTop + chartH - ((pt.o2 - 16) / 6) * chartH);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Dots on Current Positions
  ctx.fillStyle = '#00e5ff';
  ctx.beginPath();
  ctx.arc(nowX, nowCh4Y, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#00ff9d';
  ctx.beginPath();
  ctx.arc(nowX, nowO2Y, 5, 0, Math.PI * 2);
  ctx.fill();

  // Explosion Marker at +14m
  const crossX = padLeft + 0.85 * chartW;
  ctx.fillStyle = '#ff2a55';
  ctx.beginPath();
  ctx.arc(crossX, y5pct, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LEL BREACH (~14 mins)', crossX, y5pct - 12);
}

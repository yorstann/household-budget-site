// charts.js — the site's charts, drawn by hand on <canvas>.
// No chart library: two small functions, one donut and one trend line,
// both sized for their element and crisp on high-DPI screens.

import { fmtJt, fmtRp } from './data.js';

// Prepare a canvas for drawing: match its bitmap to its displayed size
// times the device pixel ratio, then return a 2d context in CSS pixels.
function setupCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  // A canvas inside a hidden view measures 0x0: nothing to draw yet.
  // The caller redraws it when its view becomes visible.
  if (rect.width < 2 || rect.height < 2) return null;
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  return { ctx, width: rect.width, height: rect.height };
}

// Donut of spending per category. `slices` is [{name, value, color}].
// The hole carries the month total, so the chart reads even at a glance.
export function drawDonut(canvas, slices) {
  const setup = setupCanvas(canvas);
  if (!setup) return;
  const { ctx, width, height } = setup;
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const cx = width / 2;
  const cy = height / 2;
  const outer = Math.min(width, height) / 2 - 6;
  const inner = outer * 0.62;
  let angle = -Math.PI / 2;
  for (const slice of slices) {
    const sweep = (slice.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outer, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = slice.color;
    ctx.fill();
    angle += sweep;
  }
  // Punch the hole and label it.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#8a7a68';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Total', cx, cy - 16);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(fmtJt(total), cx, cy + 4);
  ctx.fillStyle = '#8a7a68';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('pengeluaran', cx, cy + 20);
}

// Six-month income-vs-spending trend. `months` is [{short, income, spent}].
// Returns nothing; the insight text is computed by trendInsight() instead.
export function drawTrend(canvas, months) {
  const setup = setupCanvas(canvas);
  if (!setup) return;
  const { ctx, width, height } = setup;
  const padL = 44, padR = 46, padT = 14, padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxV = 13000000;
  const x = (i) => padL + (i / (months.length - 1)) * plotW;
  const y = (v) => padT + plotH - (v / maxV) * plotH;

  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let g = 0; g <= 4; g += 1) {
    const value = (maxV / 4) * g;
    const gy = y(value);
    ctx.strokeStyle = g === 0 ? '#d8cdb8' : '#ece4d3';
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(width - padR, gy);
    ctx.stroke();
    ctx.fillStyle = '#8a7a68';
    ctx.fillText(fmtJt(value), padL - 8, gy);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  months.forEach((m, i) => ctx.fillText(m.short, x(i), height - 18));

  const line = (pick, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    months.forEach((m, i) => {
      if (i === 0) ctx.moveTo(x(i), y(pick(m)));
      else ctx.lineTo(x(i), y(pick(m)));
    });
    ctx.stroke();
    months.forEach((m, i) => {
      ctx.beginPath();
      ctx.arc(x(i), y(pick(m)), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf8';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  };
  line((m) => m.income, '#4a7a4a');
  line((m) => m.spent, '#c96a3b');

  // End labels: the latest month's two values, right of the last point.
  const last = months[months.length - 1];
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4a7a4a';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(fmtJt(last.income), x(months.length - 1) + 8, y(last.income) - 8);
  ctx.fillStyle = '#c96a3b';
  ctx.fillText(fmtJt(last.spent), x(months.length - 1) + 8, y(last.spent) + 10);
}

// One computed sentence about the six months: average spending, the
// cheapest month, and how the latest month moved against the one before.
export function trendInsight(months) {
  const avg = months.reduce((s, m) => s + m.spent, 0) / months.length;
  const cheapest = months.reduce((a, b) => (b.spent < a.spent ? b : a));
  const last = months[months.length - 1];
  const prev = months[months.length - 2];
  const diff = last.spent - prev.spent;
  const move = diff >= 0
    ? `${last.label.split(' ')[0]} naik ${fmtRp(diff)} dibanding ${prev.label.split(' ')[0]}`
    : `${last.label.split(' ')[0]} turun ${fmtRp(-diff)} dibanding ${prev.label.split(' ')[0]}`;
  return `Rata-rata pengeluaran 6 bulan: ${fmtRp(avg)}. Bulan paling hemat ${cheapest.label} (${fmtRp(cheapest.spent)}). ${move}.`;
}

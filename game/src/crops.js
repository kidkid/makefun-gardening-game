// Verdant Seasons — how each crop looks at each growth stage.
// One clear job: draw a crop. The renderer asks for a crop, a stage and
// a centre point; this file answers with canvas shapes only, no images.

import { cropById } from './config.js';

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
}

// Stage 0: seeds — three little dots in the soil.
function drawSeeds(ctx, cx, cy) {
  circle(ctx, cx - 10, cy + 2, 2.5, '#e8d9a8');
  circle(ctx, cx + 8, cy - 2, 2.5, '#e8d9a8');
  circle(ctx, cx + 1, cy + 6, 2.5, '#d9c48a');
}

// Stage 1: a sprout — two small leaves.
function drawSprout(ctx, cx, cy, crop) {
  stem(ctx, cx, cy, cy - 12, crop.leaf, 2.5);
  leaf(ctx, cx, cy - 10, 13, -0.6, crop.leaf);
  leaf(ctx, cx, cy - 10, 13, Math.PI + 0.6, crop.leaf);
}

// Stage 2: a young plant — stem and a few leaves.
function drawYoung(ctx, cx, cy, crop) {
  stem(ctx, cx, cy, cy - 24, crop.leaf, 3);
  leaf(ctx, cx, cy - 14, 17, -0.7, crop.leaf);
  leaf(ctx, cx, cy - 18, 17, Math.PI + 0.7, crop.leaf);
  leaf(ctx, cx, cy - 24, 14, -Math.PI / 2, crop.leaf);
}

// Stage 3: a bushy plant, leaves only, no fruit yet.
function drawBushy(ctx, cx, cy, crop) {
  stem(ctx, cx, cy, cy - 30, crop.leaf, 3.5);
  leaf(ctx, cx, cy - 12, 22, -0.8, crop.leaf);
  leaf(ctx, cx, cy - 16, 22, Math.PI + 0.8, crop.leaf);
  leaf(ctx, cx, cy - 22, 20, -0.4, crop.leaf);
  leaf(ctx, cx, cy - 26, 20, Math.PI + 0.4, crop.leaf);
  leaf(ctx, cx, cy - 30, 16, -Math.PI / 2, crop.leaf);
}

// Stage 4: fruiting — the plant plus a few small fruits.
function drawFruiting(ctx, cx, cy, crop, time) {
  drawBushy(ctx, cx, cy, crop);
  const sway = Math.sin(time * 2 + cx) * 1.5;
  if (crop.id === 'carrot') {
    // Carrot tops above the soil, orange shoulders poking out.
    leaf(ctx, cx - 6, cy - 26, 18, -0.9, crop.leaf);
    leaf(ctx, cx + 6, cy - 26, 18, Math.PI + 0.9, crop.leaf);
    ellipse(ctx, cx - 7 + sway, cy - 2, 6, 5, crop.color);
    ellipse(ctx, cx + 8 + sway, cy - 1, 5, 4, crop.color);
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, cx + sway, cy - 6, 14, 11, crop.color);
    ctx.strokeStyle = '#d96f12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + sway, cy - 6, 7, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (crop.id === 'lettuce') {
    ellipse(ctx, cx + sway, cy - 8, 15, 10, crop.color);
    ellipse(ctx, cx + sway, cy - 12, 10, 7, '#93d165');
  } else if (crop.id === 'sunflower') {
    stem(ctx, cx, cy, cy - 42, crop.leaf, 3.5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ellipse(ctx, cx + Math.cos(a) * 11 + sway, cy - 44 + Math.sin(a) * 11, 6, 3.5, '#ffd94d');
    }
    circle(ctx, cx + sway, cy - 44, 8, '#7a4a21');
  } else if (crop.id === 'strawberry') {
    leaf(ctx, cx - 8, cy - 10, 16, -0.8, crop.leaf);
    leaf(ctx, cx + 8, cy - 10, 16, Math.PI + 0.8, crop.leaf);
    circle(ctx, cx - 9 + sway, cy - 4, 4, crop.color);
    circle(ctx, cx + 8 + sway, cy - 3, 4, crop.color);
    circle(ctx, cx + sway, cy - 8, 4, crop.color);
  } else {
    // Tomato: red dots among the leaves.
    circle(ctx, cx - 11 + sway, cy - 8, 4.5, crop.color);
    circle(ctx, cx + 10 + sway, cy - 12, 4.5, crop.color);
    circle(ctx, cx + sway, cy - 6, 4, crop.color);
  }
}

// Stage 5: ready — bigger fruit, a golden glow, and a sparkle.
function drawReady(ctx, cx, cy, crop, time) {
  const pulse = 1 + Math.sin(time * 3 + cx) * 0.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.translate(-cx, -cy);
  // Golden glow ring.
  ctx.strokeStyle = 'rgba(255, 215, 80, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy - 12, 30, 0, Math.PI * 2);
  ctx.stroke();
  if (crop.id === 'carrot') {
    leaf(ctx, cx - 7, cy - 28, 20, -0.9, crop.leaf);
    leaf(ctx, cx + 7, cy - 28, 20, Math.PI + 0.9, crop.leaf);
    leaf(ctx, cx, cy - 30, 18, -Math.PI / 2, crop.leaf);
    ellipse(ctx, cx - 9, cy - 2, 8, 6, crop.color);
    ellipse(ctx, cx + 9, cy - 1, 7, 5, crop.color);
    ellipse(ctx, cx, cy - 4, 7, 5, '#f58a2e');
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, cx, cy - 8, 22, 17, crop.color);
    ctx.strokeStyle = '#d96f12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 11, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 18, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (crop.id === 'lettuce') {
    ellipse(ctx, cx, cy - 8, 21, 14, crop.color);
    ellipse(ctx, cx, cy - 14, 14, 9, '#93d165');
    ellipse(ctx, cx, cy - 18, 8, 5, '#b5e388');
  } else if (crop.id === 'sunflower') {
    stem(ctx, cx, cy, cy - 52, crop.leaf, 4);
    leaf(ctx, cx, cy - 26, 18, -0.7, crop.leaf);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * 15, cy - 56 + Math.sin(a) * 15, 8, 4.5, '#ffd94d');
    }
    circle(ctx, cx, cy - 56, 11, '#7a4a21');
    circle(ctx, cx - 3, cy - 58, 1.5, '#a06a35');
    circle(ctx, cx + 3, cy - 54, 1.5, '#a06a35');
  } else if (crop.id === 'strawberry') {
    leaf(ctx, cx - 10, cy - 12, 18, -0.8, crop.leaf);
    leaf(ctx, cx + 10, cy - 12, 18, Math.PI + 0.8, crop.leaf);
    circle(ctx, cx - 12, cy - 4, 5.5, crop.color);
    circle(ctx, cx + 11, cy - 3, 5.5, crop.color);
    circle(ctx, cx, cy - 9, 5.5, crop.color);
    circle(ctx, cx - 12, cy - 5, 1.2, '#ffd9e2');
    circle(ctx, cx + 11, cy - 4, 1.2, '#ffd9e2');
  } else {
    // Tomato: a full cluster of red fruit.
    drawBushy(ctx, cx, cy, crop);
    circle(ctx, cx - 13, cy - 8, 6, crop.color);
    circle(ctx, cx + 12, cy - 12, 6, crop.color);
    circle(ctx, cx, cy - 5, 6, crop.color);
    circle(ctx, cx - 13, cy - 10, 1.6, '#ff9a8a');
    circle(ctx, cx + 12, cy - 14, 1.6, '#ff9a8a');
  }
  // Sparkle.
  const sx = cx + 20 * Math.sin(time * 2.2 + cy);
  const sy = cy - 34 + 4 * Math.cos(time * 2.6);
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 5);
  ctx.lineTo(sx + 1.5, sy - 1.5);
  ctx.lineTo(sx + 5, sy);
  ctx.lineTo(sx + 1.5, sy + 1.5);
  ctx.lineTo(sx, sy + 5);
  ctx.lineTo(sx - 1.5, sy + 1.5);
  ctx.lineTo(sx - 5, sy);
  ctx.lineTo(sx - 1.5, sy - 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Draw one crop at a plot's centre. `stage` is 0..5.
export function drawCrop(ctx, cropId, stage, cx, cy, time) {
  const crop = cropById(cropId);
  if (!crop) return;
  if (stage === 0) drawSeeds(ctx, cx, cy);
  else if (stage === 1) drawSprout(ctx, cx, cy, crop);
  else if (stage === 2) drawYoung(ctx, cx, cy, crop);
  else if (stage === 3) drawBushy(ctx, cx, cy, crop);
  else if (stage === 4) drawFruiting(ctx, cx, cy, crop, time);
  else drawReady(ctx, cx, cy, crop, time);
}

// A weed: spiky dark leaves. Drawn over a plot until cleared.
export function drawWeed(ctx, cx, cy, time) {
  const sway = Math.sin(time * 1.8 + cx) * 2;
  ctx.strokeStyle = '#3d6b2f';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(a) * 16 + sway, cy - 18 - Math.abs(Math.cos(a)) * 8);
    ctx.stroke();
  }
  circle(ctx, cx, cy - 2, 3, '#2f5226');
}

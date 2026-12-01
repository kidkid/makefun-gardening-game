// Verdant Seasons — everything the player sees.
// One clear job: turn a game state into pixels. No rules live here; the
// layout is computed once and shared with input.js for hit-testing.

import { CONFIG, CROPS, SEASONS, WEATHER, cropById, seasonOf, starsFor, totalDays } from './config.js';
import { isDry, isReady, progressOf, stageOf, toolIsSeed, seedIdOf } from './state.js';
import { drawCrop, drawWeed } from './crops.js';

export const W = CONFIG.width;
export const H = CONFIG.height;

// ---- layout --------------------------------------------------------------
// Every rectangle the game draws and clicks, computed from the same numbers.

export function layout() {
  const garden = { x: 220, y: 72, w: 1052, h: 672 };
  const bedGap = 14;
  const bedH = (garden.h - bedGap * (CONFIG.beds - 1)) / CONFIG.beds;
  const beds = [];
  for (let b = 0; b < CONFIG.beds; b++) {
    const bedY = garden.y + b * (bedH + bedGap);
    const innerX = garden.x + 9;
    const innerW = garden.w - 18;
    const plotGap = 10;
    const plotW = (innerW - plotGap * (CONFIG.plotsPerBed - 1)) / CONFIG.plotsPerBed;
    const plotH = bedH - 18;
    const plots = [];
    for (let p = 0; p < CONFIG.plotsPerBed; p++) {
      const x = innerX + p * (plotW + plotGap);
      plots.push({ x, y: bedY + 9, w: plotW, h: plotH, cx: x + plotW / 2, cy: bedY + 9 + plotH / 2 + 8 });
    }
    beds.push({ x: garden.x, y: bedY, w: garden.w, h: bedH, plots });
  }

  const panel = { x: 8, y: 72, w: 200, h: 672 };
  const canCard = { x: panel.x + 10, y: panel.y + 34, w: panel.w - 20, h: 52 };
  const shovelCard = { x: panel.x + 10, y: canCard.y + canCard.h + 8, w: panel.w - 20, h: 52 };
  const seedTop = shovelCard.y + shovelCard.h + 34;
  const seedCards = CROPS.map((c, i) => {
    const y = seedTop + i * 52;
    const rect = { x: panel.x + 10, y, w: panel.w - 20, h: 46 };
    const buyBtn = { x: rect.x + rect.w - 30, y: rect.y + 8, w: 24, h: 30 };
    return { id: c.id, rect, buyBtn };
  });
  const basket = { x: panel.x + 10, y: seedTop + CROPS.length * 52 + 6, w: panel.w - 20, h: 96 };

  return {
    garden, beds, panel, canCard, shovelCard, seedCards, basket,
    endDayBtn: { x: 1128, y: 12, w: 140, h: 40 },
    bottomBar: { x: 8, y: 752, w: 1264, h: 40 },
    startBtn: { x: W / 2 - 130, y: 560, w: 260, h: 56 },
    againBtn: { x: W / 2 - 130, y: 648, w: 260, h: 56 },
  };
}

export function plotAt(game, x, y) {
  const L = layout();
  for (let b = 0; b < L.beds.length; b++) {
    for (let p = 0; p < L.beds[b].plots.length; p++) {
      const r = L.beds[b].plots[p];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return b * CONFIG.plotsPerBed + p;
      }
    }
  }
  return -1;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// ---- drawing helpers ------------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '600'} ${size}px system-ui, "DejaVu Sans", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a521';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '¥', x, y + 1, r * 1.15, '#8a6d00', '800', 'center');
}

function weatherIcon(ctx, kind, x, y, s) {
  if (kind === 'sunny') {
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(x, y, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * s * 0.58, y + Math.sin(a) * s * 0.58);
      ctx.lineTo(x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - s * 0.28, y + s * 0.08, s * 0.3, 0, Math.PI * 2);
    ctx.arc(x + s * 0.1, y - s * 0.12, s * 0.36, 0, Math.PI * 2);
    ctx.arc(x + s * 0.36, y + s * 0.1, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9d6e2';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (kind === 'rain') {
      ctx.strokeStyle = '#5aa9e6';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (const dx of [-0.3, 0, 0.3]) {
        ctx.beginPath();
        ctx.moveTo(x + dx * s, y + s * 0.42);
        ctx.lineTo(x + dx * s - 2, y + s * 0.66);
        ctx.stroke();
      }
    }
  }
}

// A small watering can, drawn at (x, y) — the tool the player holds.
export function drawWateringCan(ctx, x, y, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Body.
  ctx.fillStyle = '#4d9de0';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(10, -6);
  ctx.lineTo(14, 8);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a7fc0';
  ctx.fillRect(-14, -6, 24, 4);
  // Spout.
  ctx.strokeStyle = '#3a7fc0';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(24, -8);
  ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#2f6da8';
  ctx.beginPath();
  ctx.arc(26, -9, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3a7fc0';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-6, -2, 11, Math.PI * 0.85, Math.PI * 2.05);
  ctx.stroke();
  // Drops.
  ctx.fillStyle = '#7cc4f5';
  for (const [dx, dy, r] of [[30, 0, 2], [34, 5, 1.6], [27, 7, 1.6]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShovel(ctx, x, y, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.6);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 6);
  ctx.stroke();
  ctx.fillStyle = '#9aa5b1';
  ctx.beginPath();
  ctx.moveTo(-7, 6);
  ctx.lineTo(7, 6);
  ctx.lineTo(4, 18);
  ctx.quadraticCurveTo(0, 22, -4, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- screens ---------------------------------------------------------------

function drawBackground(ctx, game) {
  const season = seasonOf(game.day);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (season.id === 'winter') {
    sky.addColorStop(0, '#cfe4f2');
    sky.addColorStop(1, '#eef4f8');
  } else if (season.id === 'autumn') {
    sky.addColorStop(0, '#f6dfae');
    sky.addColorStop(1, '#f3ead2');
  } else {
    sky.addColorStop(0, '#bfe3f0');
    sky.addColorStop(1, '#e8f6df');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Rolling grass.
  ctx.fillStyle = season.id === 'winter' ? '#cfe0c8' : '#79c25f';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.quadraticCurveTo(320, 660, 640, 700);
  ctx.quadraticCurveTo(960, 740, 1280, 700);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  // A few drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[180, 90, 26], [1020, 70, 32], [640, 46, 20]]) {
    ctx.beginPath();
    ctx.arc(cx - s, cy, s * 0.6, 0, Math.PI * 2);
    ctx.arc(cx, cy - s * 0.3, s * 0.7, 0, Math.PI * 2);
    ctx.arc(cx + s, cy, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCalendar(ctx, game) {
  const x0 = 296;
  const y0 = 20;
  const cw = 13.5;
  const ch = 24;
  const season = seasonOf(game.day);
  text(ctx, `Day ${game.day} / ${totalDays()}`, 296, 14, 13, '#5b4636', '700', 'left');
  text(ctx, season.name, 296, 50, 13, season.dark, '700', 'left');
  // Season bands behind the cells.
  for (const s of SEASONS) {
    const bx = x0 + 118 + (s.dayStart - 1) * cw;
    ctx.fillStyle = s.color;
    ctx.globalAlpha = 0.45;
    rr(ctx, bx - 1, y0 - 2, (s.dayEnd - s.dayStart + 1) * cw + 2, ch + 4, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (let d = 1; d <= totalDays(); d++) {
    const cx = x0 + 118 + (d - 1) * cw + cw / 2;
    const s = seasonOf(d);
    ctx.fillStyle = d < game.day ? s.dark : s.color;
    ctx.globalAlpha = d < game.day ? 0.45 : 1;
    rr(ctx, cx - cw / 2 + 1, y0, cw - 2, ch, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === game.day) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      rr(ctx, cx - cw / 2, y0 - 1.5, cw, ch + 3, 4);
      ctx.stroke();
      ctx.fillStyle = '#5b4636';
      ctx.beginPath();
      ctx.moveTo(cx - 5, y0 - 3);
      ctx.lineTo(cx + 5, y0 - 3);
      ctx.lineTo(cx, y0 - 9);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawHUD(ctx, game) {
  const L = layout();
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 64, W, 2);
  // Title.
  drawCrop(ctx, 'lettuce', 1, 30, 40, game.time);
  text(ctx, 'Verdant Seasons', 48, 26, 22, '#4a7c2f', '800');
  text(ctx, '四季菜园 · grow · water · harvest', 48, 48, 12, '#8a7a5f', '600');
  // Calendar.
  drawCalendar(ctx, game);
  // Weather.
  weatherIcon(ctx, game.weather, 952, 32, 22);
  text(ctx, WEATHER[game.weather].name, 970, 33, 14, '#5b4636', '700');
  // Coins.
  coinIcon(ctx, 1064, 32, 12);
  text(ctx, `${game.coins}`, 1082, 33, 18, '#8a6d00', '800');
  // End Day button.
  const b = L.endDayBtn;
  const active = game.screen === 'playing';
  ctx.fillStyle = active ? '#4a7c2f' : '#b9b09a';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  text(ctx, 'End Day  ▶', b.x + b.w / 2, b.y + b.h / 2 + 1, 16, '#ffffff', '800', 'center');
}

function drawToolCard(ctx, rect, selected, label, sub, drawIcon) {
  ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.strokeStyle = selected ? '#d9a521' : '#e0d3b3';
  ctx.lineWidth = selected ? 2.5 : 1.5;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.stroke();
  drawIcon(rect.x + 26, rect.y + rect.h / 2);
  text(ctx, label, rect.x + 52, rect.y + rect.h / 2 - 9, 14, '#4a3f2f', '700');
  text(ctx, sub, rect.x + 52, rect.y + rect.h / 2 + 10, 11, '#8a7a5f', '600');
  if (selected) {
    ctx.fillStyle = '#d9a521';
    rr(ctx, rect.x + rect.w - 62, rect.y + 6, 54, 16, 8);
    ctx.fill();
    text(ctx, 'IN HAND', rect.x + rect.w - 35, rect.y + 14, 9, '#ffffff', '800', 'center');
  }
}

function drawPanel(ctx, game) {
  const L = layout();
  const p = L.panel;
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#e0d3b3';
  ctx.lineWidth = 1.5;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();

  text(ctx, 'TOOLS  ·  press 1-6, C, X', p.x + 12, p.y + 18, 12, '#8a7a5f', '700');
  drawToolCard(ctx, L.canCard, game.tool === 'can', 'Watering Can', 'Click a plot to water', (x, y) => drawWateringCan(ctx, x, y, 0.85));
  drawToolCard(ctx, L.shovelCard, game.tool === 'shovel', 'Shovel', 'Clear weeds & dig out', (x, y) => drawShovel(ctx, x, y, 0.9));

  text(ctx, 'SEEDS  ·  click to plant, + to buy', p.x + 12, L.shovelCard.y + L.shovelCard.h + 20, 12, '#8a7a5f', '700');
  for (const card of L.seedCards) {
    const crop = cropById(card.id);
    const count = game.seeds[card.id] || 0;
    const selected = game.tool === `seed:${card.id}`;
    const r = card.rect;
    ctx.fillStyle = count === 0 ? '#f3ede0' : selected ? '#fff3c4' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d9a521' : '#e0d3b3';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.stroke();
    ctx.save();
    ctx.translate(r.x + 24, r.y + 26);
    ctx.scale(0.55, 0.55);
    drawCrop(ctx, card.id, 4, 0, 4, game.time);
    ctx.restore();
    text(ctx, crop.name, r.x + 48, r.y + 14, 13, count === 0 ? '#b0a58c' : '#4a3f2f', '700');
    text(ctx, `x${count}  ·  ${crop.seedCost} coins`, r.x + 48, r.y + 32, 11, '#8a7a5f', '600');
    // Buy button.
    const b = card.buyBtn;
    ctx.fillStyle = game.coins >= crop.seedCost ? '#4a7c2f' : '#c9c0ab';
    rr(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    text(ctx, '+', b.x + b.w / 2, b.y + b.h / 2 + 1, 18, '#ffffff', '800', 'center');
  }

  // Harvest basket.
  const bk = L.basket;
  ctx.fillStyle = '#f3ead2';
  rr(ctx, bk.x, bk.y, bk.w, bk.h, 9);
  ctx.fill();
  text(ctx, 'HARVEST BASKET', bk.x + 10, bk.y + 16, 12, '#8a7a5f', '700');
  text(ctx, `${game.harvestTotal} crops picked`, bk.x + 10, bk.y + 38, 14, '#4a3f2f', '700');
  text(ctx, `${game.earned} coins earned`, bk.x + 10, bk.y + 58, 12, '#8a6d00', '700');
  // Mini icons of what was picked.
  let ix = bk.x + 10;
  for (const c of CROPS) {
    const n = game.harvested[c.id] || 0;
    if (n === 0) continue;
    ctx.save();
    ctx.translate(ix + 10, bk.y + 80);
    ctx.scale(0.32, 0.32);
    drawCrop(ctx, c.id, 5, 0, 0, game.time);
    ctx.restore();
    text(ctx, `x${n}`, ix + 22, bk.y + 81, 11, '#4a3f2f', '700');
    ix += 34;
    if (ix > bk.x + bk.w - 30) break;
  }
  if (game.harvestTotal === 0) text(ctx, 'Nothing picked yet —', bk.x + 10, bk.y + 80, 11, '#a89a7c', '600');
}

function drawPlot(ctx, game, index, rect) {
  const plot = game.plots[index];
  const wet = plot.moisture / 100;
  // Soil: dark when wet, pale and cracked when dry.
  const soilTop = plot.moisture > 60 ? '#5a3d24' : plot.moisture > 25 ? '#6b4a2f' : '#8a6a44';
  ctx.fillStyle = soilTop;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  // Soil speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 5; i++) {
    const sx = rect.x + 14 + ((index * 37 + i * 29) % Math.max(10, rect.w - 28));
    const sy = rect.y + 12 + ((index * 17 + i * 23) % Math.max(10, rect.h - 24));
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dry cracks.
  if (plot.moisture <= 15 && !plot.crop) {
    ctx.strokeStyle = 'rgba(60,40,20,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rect.x + 20, rect.y + 30);
    ctx.lineTo(rect.x + 45, rect.y + 55);
    ctx.lineTo(rect.x + 70, rect.y + 40);
    ctx.moveTo(rect.x + 90, rect.y + 70);
    ctx.lineTo(rect.x + 115, rect.y + 90);
    ctx.stroke();
  }
  // Moisture bar.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, rect.x + 10, rect.y + rect.h - 12, rect.w - 20, 5, 2.5);
  ctx.fill();
  if (wet > 0) {
    ctx.fillStyle = '#5aa9e6';
    rr(ctx, rect.x + 10, rect.y + rect.h - 12, (rect.w - 20) * wet, 5, 2.5);
    ctx.fill();
  }
  // Crop or weed.
  if (plot.crop) {
    drawCrop(ctx, plot.crop, stageOf(plot), rect.cx, rect.cy + 14, game.time);
    if (isReady(plot)) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 9);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      rr(ctx, rect.x + rect.w / 2 - 30, rect.y + 4, 60, 16, 8);
      ctx.fill();
      text(ctx, 'READY!', rect.x + rect.w / 2, rect.y + 12, 10, '#7a5200', '800', 'center');
    } else if (isDry(plot)) {
      text(ctx, 'thirsty!', rect.x + rect.w / 2, rect.y + 16, 11, '#cfe8ff', '700', 'center');
    }
  } else if (plot.weed) {
    drawWeed(ctx, rect.cx, rect.cy + 10, game.time);
    text(ctx, 'weed — shovel it!', rect.x + rect.w / 2, rect.y + 16, 11, '#d9f2c2', '700', 'center');
  }
  // Hover highlight.
  if (game.mouse.inside) {
    if (game.mouse.x >= rect.x && game.mouse.x <= rect.x + rect.w && game.mouse.y >= rect.y && game.mouse.y <= rect.y + rect.h) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2.5;
      rr(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 9);
      ctx.stroke();
    }
  }
}

function drawGarden(ctx, game) {
  const L = layout();
  for (const bed of L.beds) {
    // Wooden bed frame.
    ctx.fillStyle = '#a9744f';
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 12);
    ctx.fill();
    ctx.fillStyle = '#8a5a38';
    rr(ctx, bed.x + 4, bed.y + 4, bed.w - 8, bed.h - 8, 9);
    ctx.fill();
    for (let i = 0; i < bed.plots.length; i++) {
      drawPlot(ctx, game, L.beds.indexOf(bed) * CONFIG.plotsPerBed + i, bed.plots[i]);
    }
  }
}

function drawBottomBar(ctx, game) {
  const L = layout();
  const b = L.bottomBar;
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  // A set message fades; with no message the standing hint stays visible.
  const alpha = game.message ? Math.min(1, Math.max(0, game.messageT)) : 1;
  ctx.globalAlpha = alpha;
  text(ctx, game.message || 'Plant seeds, water them daily, harvest when ready.', b.x + 16, b.y + b.h / 2, 14, '#4a3f2f', '600');
  ctx.globalAlpha = 1;
  text(ctx, '1-6 seeds · C can · X shovel · Space end day · P pause · M mute', b.x + b.w - 16, b.y + b.h / 2, 12, '#8a7a5f', '600', 'right');
}

function drawCursor(ctx, game) {
  if (!game.mouse.inside || game.screen !== 'playing') return;
  const { x, y } = game.mouse;
  ctx.save();
  if (game.tool === 'can') {
    drawWateringCan(ctx, x + 16, y + 8, 1.1);
  } else if (game.tool === 'shovel') {
    drawShovel(ctx, x + 12, y + 10, 1.1);
  } else if (toolIsSeed(game.tool)) {
    const crop = cropById(seedIdOf(game.tool));
    ctx.save();
    ctx.translate(x + 14, y + 14);
    ctx.scale(0.7, 0.7);
    drawCrop(ctx, crop.id, 4, 0, 0, game.time);
    ctx.restore();
    // A light pill keeps the name readable over dark soil.
    ctx.fillStyle = 'rgba(255, 248, 231, 0.95)';
    rr(ctx, x + 30, y + 2, 30 + crop.name.length * 7.5, 20, 10);
    ctx.fill();
    text(ctx, crop.name, x + 38, y + 13, 12, '#4a3f2f', '700');
  }
  ctx.restore();
}

// ---- title & summary -------------------------------------------------------

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(30, 50, 25, 0.45)';
  ctx.fillRect(0, 0, W, H);
  // Panel.
  const px = W / 2 - 340;
  const py = 96;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, px, py, 680, 520, 18);
  ctx.fill();
  ctx.strokeStyle = '#d9a521';
  ctx.lineWidth = 3;
  rr(ctx, px, py, 680, 520, 18);
  ctx.stroke();
  // Sprout emblem.
  ctx.save();
  ctx.translate(W / 2, py + 78);
  ctx.scale(2.2, 2.2);
  drawCrop(ctx, 'lettuce', 1, 0, 6, game.time);
  ctx.restore();
  text(ctx, 'Verdant Seasons', W / 2, py + 150, 44, '#4a7c2f', '800', 'center');
  text(ctx, '四季菜园 — a year in your own garden', W / 2, py + 188, 16, '#8a7a5f', '600', 'center');
  const lines = [
    'Plant seeds in the beds — six crops, each with its own season and price.',
    'Water every day: a dry plot does not grow. Rain waters everything free.',
    'Harvest when a crop turns gold, sell it, and buy more seeds.',
    'Weeds sneak in overnight — clear them with the shovel.',
    'Four seasons, forty days. How rich can your harvest be?',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, py + 238 + i * 28, 15, '#4a3f2f', '600', 'center'));
  text(ctx, 'Mouse to plant, water and harvest  ·  Keys 1-6, C, X, Space', W / 2, py + 398, 14, '#8a7a5f', '600', 'center');
  const b = layout().startBtn;
  ctx.fillStyle = '#4a7c2f';
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Start Planting  ▶', b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff', '800', 'center');
  text(ctx, 'or press Enter', W / 2, b.y + b.h + 24, 12, '#ffffff', '600', 'center');
}

function drawSummary(ctx, game) {
  const s = game.summary;
  ctx.fillStyle = 'rgba(30, 50, 25, 0.5)';
  ctx.fillRect(0, 0, W, H);
  const px = W / 2 - 320;
  const py = 110;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, px, py, 640, 500, 18);
  ctx.fill();
  ctx.strokeStyle = '#d9a521';
  ctx.lineWidth = 3;
  rr(ctx, px, py, 640, 500, 18);
  ctx.stroke();
  text(ctx, 'The Year Is Over!', W / 2, py + 52, 36, '#4a7c2f', '800', 'center');
  text(ctx, 'Forty days, four seasons — here is your harvest.', W / 2, py + 88, 15, '#8a7a5f', '600', 'center');
  // Stars.
  const earned = s ? s.earned : 0;
  const stars = starsFor(earned);
  for (let i = 0; i < 3; i++) {
    const sx = W / 2 + (i - 1) * 64;
    ctx.fillStyle = i < stars ? '#f7c948' : '#ddd3bd';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(sx + Math.cos(a) * 22, py + 138 + Math.sin(a) * 22);
      ctx.lineTo(sx + Math.cos(a2) * 9, py + 138 + Math.sin(a2) * 9);
    }
    ctx.closePath();
    ctx.fill();
  }
  const rows = s ? [
    ['Days worked', `${s.days}`],
    ['Crops harvested', `${s.harvested}`],
    ['Seeds planted', `${s.planted}`],
    ['Times watered', `${s.watered}`],
    ['Weeds cleared', `${s.weeded}`],
    ['Best crop', `${s.bestCrop}  (x${s.bestCount})`],
    ['Coins earned', `${s.earned}`],
    ['Coins in hand', `${s.coins}`],
  ] : [];
  rows.forEach(([k, v], i) => {
    const y = py + 196 + i * 30;
    text(ctx, k, W / 2 - 180, y, 15, '#8a7a5f', '600');
    text(ctx, v, W / 2 + 180, y, 15, '#4a3f2f', '800', 'right');
  });
  const b = layout().againBtn;
  ctx.fillStyle = '#4a7c2f';
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'Plant a New Year  ▶', b.x + b.w / 2, b.y + b.h / 2, 18, '#ffffff', '800', 'center');
  text(ctx, 'or press R', W / 2, b.y + b.h + 22, 12, '#ffffff', '600', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Paused', W / 2, H / 2 - 20, 40, '#ffffff', '800', 'center');
  text(ctx, 'Press P to keep gardening', W / 2, H / 2 + 24, 16, '#ffffff', '600', 'center');
}

// ---- entry point -----------------------------------------------------------

export function draw(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, game);
  if (game.screen === 'title') {
    drawGarden(ctx, game);
    drawTitle(ctx, game);
    return;
  }
  drawHUD(ctx, game);
  drawPanel(ctx, game);
  drawGarden(ctx, game);
  drawBottomBar(ctx, game);
  drawCursor(ctx, game);
  if (game.screen === 'summary') drawSummary(ctx, game);
  else if (game.screen === 'paused') drawPaused(ctx);
}

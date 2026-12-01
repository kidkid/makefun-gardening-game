// Verdant Seasons — boot and the animation loop.
// One clear job: wire the canvas, the game state, input and the renderer
// together, and keep time moving (growth sparkles, message fades).

import { CONFIG } from './config.js';
import { newGame } from './state.js';
import { draw } from './render.js';
import { handleClick, handleKey, toCanvas } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

let game = newGame(20261202);
const params = new URLSearchParams(window.location.search);
applyShot(game, params);

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.messageT > 0) game.messageT = Math.max(0, game.messageT - dt);
  draw(ctx, game);
  // Screen-reader status: day, season, coins, harvest.
  if (status && game.screen === 'playing') {
    status.textContent = `Day ${game.day} of 40. ${game.coins} coins. ${game.harvestTotal} crops harvested.`;
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointermove', (event) => {
  const pos = toCanvas(canvas, event);
  game.mouse.x = pos.x;
  game.mouse.y = pos.y;
  game.mouse.inside = true;
});

canvas.addEventListener('pointerleave', () => {
  game.mouse.inside = false;
});

canvas.addEventListener('pointerdown', (event) => {
  const pos = toCanvas(canvas, event);
  game.mouse.x = pos.x;
  game.mouse.y = pos.y;
  game.mouse.inside = true;
  game = handleClick(game, pos.x, pos.y) || game;
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const before = game.screen;
  game = handleKey(game, event.key) || game;
  if (before !== game.screen || event.key === ' ') event.preventDefault();
});

// Make the page title match the game, and expose the live game object for
// debugging and playtests (a getter, so it follows a fresh year).
document.title = 'Verdant Seasons — 四季菜园';
Object.defineProperty(window, '__verdant', { get: () => game });

requestAnimationFrame(frame);

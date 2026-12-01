// Verdant Seasons — mouse and keyboard input.
// One clear job: translate clicks and keys into game actions. Hit-testing
// uses the same layout() the renderer draws, so a click lands where the
// player sees the thing.

import { CROPS, cropById } from './config.js';
import {
  buySeed, endDay, harvestPlot, isReady, plantSeed, setMessage, shovelPlot,
  startYear, toolIsSeed, waterPlot,
} from './state.js';
import { layout, plotAt } from './render.js';
import { sfx } from './audio.js';

function inRect(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Scale a pointer event's client coordinates into canvas coordinates.
export function toCanvas(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function clickPlot(game, index) {
  const plot = game.plots[index];
  if (!plot) return;
  if (game.tool === 'shovel') {
    if (shovelPlot(game, index)) sfx.plant(game);
    else sfx.error(game);
    return;
  }
  if (game.tool === 'can') {
    if (waterPlot(game, index)) sfx.water(game);
    else sfx.error(game);
    return;
  }
  if (toolIsSeed(game.tool)) {
    if (plantSeed(game, index)) sfx.plant(game);
    else sfx.error(game);
    return;
  }
}

function clickPanel(game, x, y) {
  const L = layout();
  if (inRect(x, y, L.canCard)) {
    game.tool = 'can';
    setMessage(game, 'Watering can in hand — click a plot to water it.');
    return true;
  }
  if (inRect(x, y, L.shovelCard)) {
    game.tool = 'shovel';
    setMessage(game, 'Shovel in hand — click a weed or a crop to dig it out.');
    return true;
  }
  for (const card of L.seedCards) {
    if (inRect(x, y, card.buyBtn)) {
      if (buySeed(game, card.id)) sfx.coin(game);
      else sfx.error(game);
      return true;
    }
    if (inRect(x, y, card.rect)) {
      if ((game.seeds[card.id] || 0) <= 0) {
        setMessage(game, `No ${cropById(card.id).name} seeds — press + to buy one.`);
        sfx.error(game);
      } else {
        game.tool = `seed:${card.id}`;
        setMessage(game, `${cropById(card.id).name} seeds in hand — click an empty plot.`);
      }
      return true;
    }
  }
  return false;
}

export function handleClick(game, x, y) {
  if (game.screen === 'title') {
    if (inRect(x, y, layout().startBtn)) return startYear(game);
    return game;
  }
  if (game.screen === 'summary') {
    if (inRect(x, y, layout().againBtn)) return startYear(game);
    return game;
  }
  if (game.screen !== 'playing') return game;
  // Ready crops harvest on click, whatever the tool in hand.
  const index = plotAt(game, x, y);
  if (index >= 0 && game.plots[index].crop && isReady(game.plots[index]) && game.tool !== 'shovel') {
    if (harvestPlot(game, index)) sfx.harvest(game);
    return game;
  }
  if (index >= 0) {
    clickPlot(game, index);
    return game;
  }
  if (clickPanel(game, x, y)) return game;
  if (inRect(x, y, layout().endDayBtn)) {
    endDay(game);
    sfx.day(game);
    return game;
  }
  return game;
}

export function handleKey(game, key) {
  const k = key.toLowerCase();
  if (game.screen === 'title' && (k === 'enter' || k === ' ')) return startYear(game);
  if (game.screen === 'summary' && (k === 'r' || k === 'enter' || k === ' ')) return startYear(game);
  if (game.screen === 'paused' && k === 'p') {
    game.screen = 'playing';
    return game;
  }
  if (game.screen !== 'playing') return game;
  if (k === ' ') {
    endDay(game);
    sfx.day(game);
  } else if (k === 'p' || k === 'escape') {
    game.screen = 'paused';
  } else if (k === 'c' || k === '0') {
    game.tool = 'can';
    setMessage(game, 'Watering can in hand — click a plot to water it.');
  } else if (k === 'x') {
    game.tool = 'shovel';
    setMessage(game, 'Shovel in hand — click a weed or a crop to dig it out.');
  } else if (k === 'm') {
    game.muted = !game.muted;
    setMessage(game, game.muted ? 'Sound off.' : 'Sound on.');
  } else if (k === 'r') {
    return startYear(game);
  } else if (/^[1-6]$/.test(k)) {
    const crop = CROPS[Number(k) - 1];
    if ((game.seeds[crop.id] || 0) <= 0) {
      setMessage(game, `No ${crop.name} seeds — press + to buy one.`);
      sfx.error(game);
    } else {
      game.tool = `seed:${crop.id}`;
      setMessage(game, `${crop.name} seeds in hand — click an empty plot.`);
    }
  }
  return game;
}

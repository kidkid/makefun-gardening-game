// Verdant Seasons — deterministic staged states for screenshots.
// Each `?shot=` state is built through the game's own state and render
// code: the title screen, a planted spring bed, a midsummer garden with
// the watering can in hand, a golden autumn harvest and the year-end
// summary are real game states, never a separate fake screen.

import { CROPS } from './config.js';
import { makeRng, rangeInt } from './random.js';
import { newGame } from './state.js';

// Plant a crop on a plot with a given growth (in days) and moisture.
function stagePlot(game, index, cropId, growthDays, moisture) {
  const plot = game.plots[index];
  plot.crop = cropId;
  plot.growth = growthDays;
  plot.moisture = moisture;
}

// Scatter weeds on a few empty plots.
function stageWeeds(game, rng, count) {
  const empty = game.plots.map((p, i) => i).filter((i) => !game.plots[i].crop && !game.plots[i].weed);
  for (let n = 0; n < count && empty.length > 0; n++) {
    const at = Math.floor(rng() * empty.length);
    game.plots[empty.splice(at, 1)[0]].weed = true;
  }
}

// Build the requested staged state on a fresh game. Returns true when a
// shot was applied, false when the query names no shot (normal play).
export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '7') || 7;
  const rng = makeRng(seed * 2654435761);

  if (shot === 'start') {
    // Title screen over a half-planted spring garden.
    game.screen = 'title';
    game.day = 3;
    stagePlot(game, 0, 'lettuce', 1.2, 80);
    stagePlot(game, 1, 'lettuce', 1.8, 80);
    stagePlot(game, 2, 'carrot', 1.0, 70);
    stagePlot(game, 6, 'tomato', 0.6, 90);
    stagePlot(game, 7, 'carrot', 2.2, 90);
    game.time = 1.5;
    return true;
  }

  if (shot === 'plant') {
    // Spring, day 3: fresh rows of sprouts, seeds in hand, can nearby.
    game.screen = 'playing';
    game.day = 3;
    game.weather = 'sunny';
    game.coins = 48;
    game.tool = 'seed:tomato';
    game.mouse = { x: 560, y: 300, inside: true };
    const rows = [
      ['lettuce', 'lettuce', 'carrot', 'carrot', 'tomato', 'tomato'],
      ['lettuce', 'carrot', 'tomato', 'lettuce', 'carrot', 'tomato'],
    ];
    rows.forEach((row, b) => row.forEach((crop, p) => {
      stagePlot(game, b * 6 + p, crop, rangeInt(rng, 0, 1) * 0.4 + 0.2, rangeInt(rng, 60, 95));
    }));
    stageWeeds(game, rng, 1);
    game.seeds = { tomato: 6, carrot: 5, pumpkin: 2, lettuce: 7, sunflower: 3, strawberry: 2 };
    game.time = 2.0;
    return true;
  }

  if (shot === 'grow') {
    // Summer, day 14: beds at every stage, watering can in hand over a
    // thirsty tomato, full seed and harvest panels, calendar mid-year.
    game.screen = 'playing';
    game.day = 14;
    game.weather = 'sunny';
    game.coins = 132;
    game.earned = 96;
    game.harvestTotal = 5;
    game.harvested = { tomato: 2, carrot: 2, pumpkin: 0, lettuce: 1, sunflower: 0, strawberry: 0 };
    game.tool = 'can';
    // Hover the can over a thirsty tomato in bed 2.
    game.mouse = { x: 700, y: 300, inside: true };
    const bed1 = ['tomato', 'tomato', 'carrot', 'lettuce', 'sunflower', 'strawberry'];
    const bed2 = ['carrot', 'tomato', 'pumpkin', 'lettuce', 'tomato', 'sunflower'];
    const bed3 = ['pumpkin', 'strawberry', 'tomato', 'carrot', 'lettuce', 'sunflower'];
    const bed4 = ['lettuce', 'carrot', 'tomato', 'strawberry', 'pumpkin', 'sunflower'];
    const growth = [4.2, 3.1, 1.5, 0.4, 2.6, 5.0, 0.8, 4.0, 2.2, 1.1, 3.6, 0.2, 5.2, 1.8, 0.9, 4.4, 2.9, 0.6, 1.3, 3.3, 4.8, 0.5, 2.4, 1.0];
    [bed1, bed2, bed3, bed4].forEach((row, b) => row.forEach((crop, p) => {
      const idx = b * 6 + p;
      stagePlot(game, idx, crop, growth[idx], rangeInt(rng, 15, 95));
    }));
    // The hovered tomato is thirsty so the can has a job to do.
    game.plots[7].moisture = 0;
    game.plots[7].growth = 3.4;
    game.plots[12].growth = 6.2; // a ready pumpkin
    game.plots[0].growth = 4.0; // a ready tomato
    stageWeeds(game, rng, 2);
    game.seeds = { tomato: 3, carrot: 6, pumpkin: 1, lettuce: 4, sunflower: 2, strawberry: 3 };
    game.time = 2.4;
    return true;
  }

  if (shot === 'harvest') {
    // Autumn, day 26: golden beds, a full basket, pumpkins ready.
    game.screen = 'playing';
    game.day = 26;
    game.weather = 'cloudy';
    game.coins = 486;
    game.earned = 512;
    game.harvestTotal = 23;
    game.harvested = { tomato: 7, carrot: 6, pumpkin: 3, lettuce: 4, sunflower: 2, strawberry: 1 };
    game.tool = 'can';
    game.mouse = { x: 980, y: 430, inside: true };
    const rows = [
      ['pumpkin', 'pumpkin', 'tomato', 'tomato', 'carrot', 'carrot'],
      ['tomato', 'pumpkin', 'strawberry', 'tomato', 'pumpkin', 'lettuce'],
      ['carrot', 'carrot', 'lettuce', 'sunflower', 'tomato', 'pumpkin'],
      ['sunflower', 'strawberry', 'tomato', 'carrot', 'lettuce', 'pumpkin'],
    ];
    const readyAt = new Set([0, 1, 2, 3, 7, 8, 13, 14, 19, 23]);
    rows.forEach((row, b) => row.forEach((crop, p) => {
      const idx = b * 6 + p;
      const cropDef = CROPS.find((c) => c.id === crop);
      const g = readyAt.has(idx) ? cropDef.growDays + 0.3 : cropDef.growDays * rangeInt(rng, 55, 85) / 100;
      stagePlot(game, idx, crop, g, rangeInt(rng, 30, 90));
    }));
    stageWeeds(game, rng, 1);
    game.seeds = { tomato: 2, carrot: 3, pumpkin: 0, lettuce: 5, sunflower: 1, strawberry: 2 };
    game.time = 3.1;
    return true;
  }

  if (shot === 'end') {
    // Year-end summary over a quiet winter garden.
    const g = newGame(seed);
    g.screen = 'summary';
    g.day = 40;
    g.weather = 'cloudy';
    g.coins = 742;
    g.earned = 968;
    g.harvestTotal = 41;
    g.harvested = { tomato: 12, carrot: 9, pumpkin: 5, lettuce: 8, sunflower: 4, strawberry: 3 };
    g.stats = { planted: 52, watered: 148, harvested: 41, weeded: 6 };
    g.summary = {
      days: 40, harvested: 41, earned: 968, coins: 742,
      planted: 52, watered: 148, weeded: 6, bestCrop: 'Tomato', bestCount: 12,
    };
    Object.assign(game, g);
    game.time = 1.0;
    return true;
  }

  return false;
}

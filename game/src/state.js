// Verdant Seasons — the garden simulation.
// One clear job: the rules of the game (plant, water, grow, harvest,
// weeds, weather, the day cycle) with no drawing and no input handling.

import { CONFIG, CROPS, WEATHER, cropById, growthMultiplier, seasonOf, totalDays } from './config.js';
import { makeRng, pickWeighted } from './random.js';

export const TOOLS = {
  CAN: 'can',
  SHOVEL: 'shovel',
};

export function toolIsSeed(tool) {
  return typeof tool === 'string' && tool.startsWith('seed:');
}

export function seedIdOf(tool) {
  return toolIsSeed(tool) ? tool.slice(5) : null;
}

function emptyPlot() {
  return { crop: null, growth: 0, moisture: 50, weed: false };
}

export function newGame(seed) {
  const rng = makeRng(seed || 20261202);
  const game = {
    screen: 'title', // title | playing | paused | summary
    day: 1,
    coins: CONFIG.startCoins,
    earned: 0,
    weather: 'sunny',
    tool: TOOLS.CAN,
    plots: [],
    seeds: {},
    harvested: {}, // crop id -> count
    harvestTotal: 0,
    stats: { planted: 0, watered: 0, harvested: 0, weeded: 0 },
    message: '',
    messageT: 0,
    mouse: { x: -100, y: -100, inside: false },
    muted: false,
    time: 0,
    rng,
    // Year-end summary, filled when the year ends.
    summary: null,
  };
  for (let i = 0; i < CONFIG.beds * CONFIG.plotsPerBed; i++) game.plots.push(emptyPlot());
  for (const c of CROPS) {
    game.seeds[c.id] = c.startSeeds;
    game.harvested[c.id] = 0;
  }
  return game;
}

// Growth progress of a plot, 0..1 (1 = ready to harvest).
export function progressOf(plot) {
  if (!plot.crop) return 0;
  return Math.min(1, plot.growth / cropById(plot.crop).growDays);
}

// Visual stage 0..5: 0 seeds, 1 sprout, 2 young, 3 bushy, 4 fruiting, 5 ready.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const p = progressOf(plot);
  if (p >= 1) return 5;
  return Math.floor(p * 5);
}

export function isReady(plot) {
  return plot.crop !== null && progressOf(plot) >= 1;
}

export function isDry(plot) {
  return plot.moisture <= 0;
}

export function setMessage(game, text) {
  game.message = text;
  game.messageT = 3.5;
}

// Plant the selected seed on a plot. Returns true when something happened.
export function plantSeed(game, index) {
  const plot = game.plots[index];
  const cropId = seedIdOf(game.tool);
  if (!cropId) return false;
  const crop = cropById(cropId);
  if (plot.crop || plot.weed) {
    if (plot.weed) setMessage(game, 'Clear the weed first — grab the shovel!');
    else setMessage(game, 'That plot is already planted.');
    return false;
  }
  if ((game.seeds[cropId] || 0) <= 0) {
    setMessage(game, `No ${crop.name} seeds left — buy more in the seed shop!`);
    return false;
  }
  game.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 30);
  game.stats.planted += 1;
  setMessage(game, `Planted ${crop.icon} ${crop.name}! Keep it watered.`);
  return true;
}

// Water a plot with the can.
export function waterPlot(game, index) {
  const plot = game.plots[index];
  if (!plot.crop && !plot.weed) {
    setMessage(game, 'Nothing to water here — plant a seed first!');
    return false;
  }
  if (plot.moisture >= 100) {
    setMessage(game, 'This soil is already soaked.');
    return false;
  }
  plot.moisture = 100;
  game.stats.watered += 1;
  if (plot.crop) setMessage(game, `Watered the ${cropById(plot.crop).name}. 💧`);
  return true;
}

// Harvest a ready crop: coins in, basket fuller.
export function harvestPlot(game, index) {
  const plot = game.plots[index];
  if (!plot.crop) return false;
  if (!isReady(plot)) {
    const crop = cropById(plot.crop);
    const left = Math.ceil(crop.growDays - plot.growth);
    setMessage(game, `${crop.name} needs about ${left} more watered day${left === 1 ? '' : 's'}.`);
    return false;
  }
  const crop = cropById(plot.crop);
  game.coins += crop.sellPrice;
  game.earned += crop.sellPrice;
  game.harvested[crop.id] += 1;
  game.harvestTotal += 1;
  game.stats.harvested += 1;
  game.plots[index] = { ...emptyPlot(), moisture: 40 };
  setMessage(game, `Harvested ${crop.icon} ${crop.name}! Sold for ${crop.sellPrice} coins.`);
  return true;
}

// Clear a weed (shovel), or dig out a planted crop (shovel).
export function shovelPlot(game, index) {
  const plot = game.plots[index];
  if (plot.weed) {
    plot.weed = false;
    game.stats.weeded += 1;
    setMessage(game, 'Weed cleared. The bed is ready again.');
    return true;
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    plot.crop = null;
    plot.growth = 0;
    setMessage(game, `Dug out the ${crop.name}. The plot is empty.`);
    return true;
  }
  setMessage(game, 'Nothing to dig here.');
  return false;
}

// Buy one seed of a crop.
export function buySeed(game, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (game.coins < crop.seedCost) {
    setMessage(game, `Not enough coins for ${crop.name} seeds (${crop.seedCost} coins).`);
    return false;
  }
  game.coins -= crop.seedCost;
  game.seeds[cropId] += 1;
  setMessage(game, `Bought 1 ${crop.icon} ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

// Roll tomorrow's weather from the weights.
export function rollWeather(rng) {
  return pickWeighted(rng, [
    ['sunny', WEATHER.sunny.weight],
    ['cloudy', WEATHER.cloudy.weight],
    ['rain', WEATHER.rain.weight],
  ]);
}

// End the day: crops grow where the soil is wet, soil dries, weeds may
// sprout, rain waters everything, and the calendar moves on.
export function endDay(game) {
  if (game.screen !== 'playing') return;
  for (const plot of game.plots) {
    if (plot.crop) {
      if (plot.moisture > 0) {
        const crop = cropById(plot.crop);
        plot.growth += growthMultiplier(crop, game.day);
      }
    }
    if (game.weather === 'rain') plot.moisture = 100;
    else if (game.weather === 'sunny') plot.moisture = Math.max(0, plot.moisture - CONFIG.drySunny);
    else plot.moisture = Math.max(0, plot.moisture - CONFIG.dryCloudy);
  }
  // Weeds: one may sprout on a random plot.
  const weedCount = game.plots.filter((p) => p.weed).length;
  if (weedCount < CONFIG.maxWeeds && game.rng() < CONFIG.weedChance) {
    const free = game.plots.map((p, i) => i).filter((i) => !game.plots[i].weed);
    if (free.length > 0) {
      const pickIdx = free[Math.floor(game.rng() * free.length)];
      game.plots[pickIdx].weed = true;
    }
  }
  game.day += 1;
  if (game.day > totalDays()) {
    game.screen = 'summary';
    game.summary = buildSummary(game);
    setMessage(game, 'The year is over — what a harvest!');
    return;
  }
  game.weather = rollWeather(game.rng);
  const season = seasonOf(game.day);
  setMessage(
    game,
    game.weather === 'rain'
      ? `Day ${game.day} — ${season.name}. Rain waters every bed for free! 🌧️`
      : `Day ${game.day} — ${season.name}. ${WEATHER[game.weather].name} skies.`,
  );
}

function buildSummary(game) {
  let bestCrop = null;
  let bestCount = 0;
  for (const c of CROPS) {
    if (game.harvested[c.id] > bestCount) {
      bestCount = game.harvested[c.id];
      bestCrop = c;
    }
  }
  return {
    days: totalDays(),
    harvested: game.harvestTotal,
    earned: game.earned,
    coins: game.coins,
    planted: game.stats.planted,
    watered: game.stats.watered,
    weeded: game.stats.weeded,
    bestCrop: bestCrop ? bestCrop.name : '—',
    bestCount,
  };
}

// Start a fresh year from the title or summary screen.
export function startYear(game) {
  const fresh = newGame((Math.random() * 0xffffffff) >>> 0);
  fresh.screen = 'playing';
  fresh.muted = game.muted;
  return fresh;
}

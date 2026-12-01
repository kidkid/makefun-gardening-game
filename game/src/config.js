// Verdant Seasons — tuning and content tables.
// One clear job: every number the game balances on lives here, so a
// balance change never touches the simulation or the renderer.

export const CONFIG = {
  width: 1280,
  height: 800,
  beds: 4, // rows of beds
  plotsPerBed: 6, // plots in each bed
  daysPerSeason: 10,
  seasonCount: 4, // Spring, Summer, Autumn, Winter
  startCoins: 60,
  // Moisture a plot loses at the end of a day, by weather.
  drySunny: 45,
  dryCloudy: 25,
  // Chance a weed sprouts on a random plot at the end of a day.
  weedChance: 0.28,
  maxWeeds: 4,
};

// The four seasons, in order. `days` is the day range inside the year.
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fce6e', dark: '#5da244', dayStart: 1, dayEnd: 10 },
  { id: 'summer', name: 'Summer', color: '#f2c94c', dark: '#d9a521', dayStart: 11, dayEnd: 20 },
  { id: 'autumn', name: 'Autumn', color: '#e08a4c', dark: '#b25f27', dayStart: 21, dayEnd: 30 },
  { id: 'winter', name: 'Winter', color: '#9fc6e8', dark: '#6b9cc4', dayStart: 31, dayEnd: 40 },
];

export function seasonOf(day) {
  for (const s of SEASONS) if (day >= s.dayStart && day <= s.dayEnd) return s;
  return SEASONS[SEASONS.length - 1];
}

export function totalDays() {
  return CONFIG.daysPerSeason * CONFIG.seasonCount;
}

// Weather for a day. Rain waters every plot for free.
export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀️', weight: 0.6 },
  cloudy: { name: 'Cloudy', icon: '⛅', weight: 0.25 },
  rain: { name: 'Rain', icon: '🌧️', weight: 0.15 },
};

// Six crops. `growDays` is the days of watering a crop needs to be ready.
// `fav` is the season it loves (x1.3 growth); every crop grows slowly in
// winter (x0.5) and normally elsewhere.
export const CROPS = [
  {
    id: 'tomato', name: 'Tomato', icon: '🍅', seedCost: 12, sellPrice: 30,
    growDays: 4, fav: 'summer', color: '#e8442e', leaf: '#3f9e4d',
    startSeeds: 4, blurb: 'A summer classic. Fast and generous.',
  },
  {
    id: 'carrot', name: 'Carrot', icon: '🥕', seedCost: 6, sellPrice: 16,
    growDays: 3, fav: 'spring', color: '#ef7d1a', leaf: '#4da34d',
    startSeeds: 4, blurb: 'Quick to grow, happy in cool soil.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', icon: '🎃', seedCost: 18, sellPrice: 48,
    growDays: 6, fav: 'autumn', color: '#f08c1e', leaf: '#5b8c3e',
    startSeeds: 2, blurb: 'Slow, big, and worth the wait.',
  },
  {
    id: 'lettuce', name: 'Lettuce', icon: '🥬', seedCost: 5, sellPrice: 12,
    growDays: 2, fav: 'spring', color: '#7cc24a', leaf: '#5da244',
    startSeeds: 4, blurb: 'The fastest crop in the garden.',
  },
  {
    id: 'sunflower', name: 'Sunflower', icon: '🌻', seedCost: 10, sellPrice: 26,
    growDays: 5, fav: 'summer', color: '#f7c948', leaf: '#4d8a3f',
    startSeeds: 3, blurb: 'Tall, bright, and always thirsty.',
  },
  {
    id: 'strawberry', name: 'Strawberry', icon: '🍓', seedCost: 15, sellPrice: 40,
    growDays: 5, fav: 'spring', color: '#e83e6b', leaf: '#3f9e4d',
    startSeeds: 2, blurb: 'Sweet berries, worth every coin.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth multiplier for a crop on a given day's season.
export function growthMultiplier(crop, day) {
  const season = seasonOf(day);
  if (season.id === 'winter') return 0.5;
  if (crop.fav === season.id) return 1.3;
  return 1;
}

// Star rating for the year-end summary, by coins earned.
export function starsFor(earned) {
  if (earned >= 900) return 3;
  if (earned >= 550) return 2;
  if (earned >= 250) return 1;
  return 0;
}

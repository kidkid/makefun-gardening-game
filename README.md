# Verdant Seasons — 四季菜园

[![best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/kidkid/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/kidkid/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original 2D gardening game for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200).
You tend four garden beds through four seasons and forty days: plant six
crops, water them every day, clear the weeds, and harvest when the fruit
turns gold. Rain waters everything for free; winter slows every crop down.

## How to play

- **Plant:** pick a seed (keys 1–6, or click a seed packet), then click an
  empty plot. Seeds cost coins — buy more with the **+** button.
- **Water:** pick the watering can (C), then click a plot. A dry plot does
  not grow, and thirsty crops say so on the bed.
- **Harvest:** click any crop ringed in gold — it sells at once, and the
  basket counts it.
- **Weeds:** clear them with the shovel (X) before they block a bed.
- **End Day:** click End Day or press Space. Crops grow where the soil is
  wet; the calendar moves on; a new day may bring rain.
- **Pause:** P or Esc — **Mute:** M — **Restart:** R

**Crops:** Tomato (4 days, summer), Carrot (3 days, spring), Pumpkin
(6 days, autumn), Lettuce (2 days, spring), Sunflower (5 days, summer),
Strawberry (5 days, spring). A crop grows 30% faster in its favourite
season and half as fast in winter.

**The year:** 40 days — Spring, Summer, Autumn, Winter, 10 days each.
When day 40 ends you get a year-end summary with a star rating.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` and its ES modules are the
whole game. Screenshots are staged through the game's own code — see
`shots.json` for the `?shot=` scenes.

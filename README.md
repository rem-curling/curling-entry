# curling-entry

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/rem-curling/curling-entry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/rem-curling/curling-entry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

冰蓝冰壶馆 (Ice-Blue Curling Hall) — an original, complete curling game that
plays offline in a desktop browser from static files. Top-down sheet with the
house, stones from both teams, drag to aim and set power, left/straight/right
spin, sweeping while a stone slides, stone collisions, standard scoring, and
three ends against an AI opponent (three difficulty levels), with the end,
hammer and score shown on screen.

> The rank/reward badge URLs above assume the repository is
> `rem-curling/curling-entry`. If the repo is created under a different
> owner or name, update those two URLs before submitting — the make.fun
> README check requires the entered owner/repo in the badge URLs.

## Run it

Open `game/index.html` in a desktop browser (Chrome recommended). No network
or build step is needed to play.

To validate the entry and write `dossier.json` (Node.js 22.18+):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — entry point; copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with `buildDossier`
- `game/index.html` — the playable game page (static, offline)
- `game/css/style.css` — ice-blue and cream hall styling
- `game/js/physics.js` — stone motion, curl, collisions and scoring
- `game/js/ai.js` — the AI skip's shot choices
- `game/js/render.js` — canvas painting of the sheet, house and brush trails
- `game/js/main.js` — game flow, keyboard/mouse input and the scoreboard
- `screenshots/` — 4 real renders of the game, cover first
- `transcripts/` — how the AI session transcripts are bundled (see
  `transcripts/README.md`)
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
- `LICENSE` — MIT

---

<sub>Entered on
[make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software
for cash rewards</sub>

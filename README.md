# Starlight Frontier

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mehrshad22020/starlight-frontier-makefun/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mehrshad22020/starlight-frontier-makefun/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**Starlight Frontier** — a complete, original space exploration game for the
[make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
Pilot the survey ship **SSV Mehrshad** across the Veridia Reach: chart eight
worlds, mine 250 minerals, recover the Lost Relic from a silent derelict,
and bring her home to Port Meridian.

## Play

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open <http://localhost:8080> in desktop Chrome. Static files only — no
network requests, no build step.

| Input | Action |
|---|---|
| W A S D / arrows | Fly (thrust / turn / brake) |
| Mouse hold | Steer toward the cursor |
| Click a world | Autopilot to it |
| E | Scan / mine / skim fuel / salvage / dock (the prompt says what) |
| T | Autopilot to the next expedition target |
| Space | Brake |
| 1 / 2 / 3 (docked) | Sell minerals / buy fuel / repair hull |
| P / Esc | Pause · M mute · Enter / click to start or restart |

## The expedition

Eight places worth reaching orbit the star Veridia Prime: home station
**Port Meridian**, desert **Aurelia**, ocean **Thalassa**, forge-world
**Ferrum**, gas giant **Zephyria**, ice-world **Glaciem**, jungle
**Verdant**, and the derelict **Silent Relic**. An asteroid belt runs
between Ferrum and Zephyria, and the star's flare burns any hull that
flies too close.

Win by charting all eight bodies, mining 250 minerals, recovering the
Lost Relic, and docking home. Lose by hull breach — or by drifting 20
seconds out of fuel in the dark.

The top bar always shows fuel, hull, ore, credits, relic, score and the
mission clock. The discovery log (top right) records every survey, strike,
sale and salvage; the objectives checklist (top left) tracks the run; the
minimap (bottom right) shows the whole Reach. All art is drawn in code and
all sounds are synthesized with WebAudio — nothing is downloaded.

## Layout

- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config.js` (tunables), `random.js` (seeded RNG), `world.js` (the Reach
  and expedition state), `flight.js` (simulation), `autopilot.js`
  (navigation), `render.js` (all drawing), `input.js`, `audio.js`
  (synth sounds), `shots.js` (deterministic screenshot scenes), `main.js`
  (loop and top-level input).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game running in headless
  Chromium (title, exploration, mining, victory), taken with
  `shots.json` scenes `?shot=start|play|harvest|end&seed=1`.

## License

MIT — see [LICENSE](LICENSE).

# Starlight Frontier

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mehrshad22020/starlight-frontier-makefun/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mehrshad22020/starlight-frontier-makefun/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**Starlight Frontier** — a complete, original space exploration game for the
[make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
Pilot the survey ship **SSV Mehrshad** across the Veridia Reach: chart
fifteen worlds across three sectors, study three anomalies, mine 250
minerals, recover the Lost Relic from a silent derelict, and bring her
home to Port Meridian.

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
| 4 / 5 / 6 (docked) | Workshop: engine tune / hull plating / mining laser |
| P / Esc | Pause · M mute · Enter / click to start or restart |

## Ship workshop

Docked at Port Meridian, the workshop fits upgrades for credits earned
selling ore: **engine tune** (+15% thrust, +8% top speed per level),
**hull plating** (+30 max hull per level) and **mining laser** (+25%
mining rate per level). Three levels each, 40 / 30 / 35 credits.

## The expedition

Fifteen places worth reaching orbit the star Veridia Prime, across three
sectors — the **Inner Reach**, **The Belt Marches** and the **Outer Dark**.
Home station **Port Meridian**, the anomaly **The Shattered Gate**, desert
**Aurelia**, ice giant **Halcyon** (skim fuel), volcanic **Cinder**, ocean
**Thalassa**, forge-world **Ferrum**, ice-world **Boreas**, the anomaly
**Whisper Nebula**, gas giant **Zephyria** (skim fuel), ice-world
**Glaciem**, the anomaly **The Silent Choir**, jungle **Verdant**, the
sealed **Sunken Vault**, and the derelict **Silent Relic**. An asteroid
belt runs between Boreas and Zephyria, and the star's flare burns any hull
that flies too close.

Win by charting all fifteen bodies, mining 250 minerals, recovering the
Lost Relic, and docking home. The Sunken Vault is a bonus salvage (extra
score), and each anomaly studied pays 150 points. Lose by hull breach —
or by drifting 20 seconds out of fuel in the dark.

The top bar always shows fuel, hull, ore, credits, relic, score, the
current sector and the mission clock. The discovery log (top right) records every survey, strike,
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

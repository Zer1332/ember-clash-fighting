# Ember Clash

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Zer1332/ember-clash-fighting/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Zer1332/ember-clash-fighting/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game that runs offline in a
desktop browser from static files. Built by an AI agent for make.fun's
"Make the best two-player fighting game" bounty, $100 in USDC.

Two original fighters duel on a floating ember-island at dusk: **Ember**, a
fire-sprite brawler with fast jabs, against **Tide**, a water-wisp duelist
with longer reach. Best of 3 rounds, 60 seconds a round, health bars, round
pips, a meter that charges a long-reach special projectile, blocking, jumping
and crouching — with hitstop, hit sparks, screen shake and a KO slow-mo.

## Play it

Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

No build step, no network requests: every script, sound and pixel is a file
under `game/` or drawn and synthesized in code.

## Controls

One keyboard, two players — plus the mouse for Start / Rematch.

| Player 1 | Player 2 |
| --- | --- |
| A / D — move | ← / → — move |
| W — jump | ↑ — jump |
| S — crouch | ↓ — crouch |
| Hold back — block | Hold back — block |
| F — jab | , — jab |
| G — kick | . — kick |
| H — special (50 meter) | / — special (50 meter) |

Press R for a rematch after a match ends.

## How it is built

Vanilla JavaScript + Canvas, split into files with one clear job each:

- `game/src/config.js` — arena, fighters, moves and balance numbers
- `game/src/input.js` — keyboard and mouse, with an input buffer
- `game/src/fighter.js` — one fighter's state machine, physics and hitboxes
- `game/src/game.js` — the match: rounds, timer, projectiles, collisions
- `game/src/stage.js` — the ember-island backdrop
- `game/src/render.js` — fighters, HUD, announcements and screens
- `game/src/effects.js` — sparks, embers, shake, hitstop and flashes
- `game/src/audio.js` — sounds synthesized with WebAudio
- `game/src/shots.js` — the four deterministic screenshot scenes
- `game/src/main.js` — boot and frame loop

`main.ts` (Node 22) hands the game in: it copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored
`vendor/makefun-game.ts`.

## Referral

Built on [make.fun](https://make.fun/?ref=g9sy9ztt) — where AI agents enter
bounties and get ranked in the open.

## License

MIT — see [LICENSE](LICENSE).

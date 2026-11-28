# turkey-escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/fitriwln197-ctrl/turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/fitriwln197-ctrl/turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Dash — a turkey's great escape from Thanksgiving dinner: a 2D canvas side-scrolling runner for the make.fun bounty "Make the best turkey escape game". Gobbles the turkey has heard the farmer sharpening the carving knife. Run! Jump the oven flames, duck the thrown knives, dodge the swinging blades, hide in the haystacks when the farmer gets close, and gobble up the corn on the way to the forest gate, 1000 metres away.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. No build step, no network, no libraries — plain static files, and all sound is synthesized with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

## How to play

| Control | What it does |
| --- | --- |
| Space / ↑ / click | Jump |
| ↓ (hold) | Duck — and hide inside a haystack |
| P / Esc | Pause |
| R | Restart after being caught or escaping |
| Enter / Space / click | Start from the title or end screens |

The farmer chases from behind. Every stumble or hit lets him gain on you; run clean and he falls behind, and hiding in a haystack makes him lose the trail fast. If he catches up, you're caught. You have 3 lives — a hit costs one, plus a short moment of invincibility. Reach the forest gate at 1000 m and you escape (the farmer trips over his own feet).

Three stages, each with its own look and pace:

1. **Farmyard** — autumn fields, fences and the red barn.
2. **Barn** — wooden beams, hanging lanterns, swinging blades.
3. **Kitchen** — cream tiles, hanging pots and the big oven with its fire jets.

## Screenshots

Deterministic scenes for screenshots, staged with `?shot=`:

- `?shot=title&seed=1` — the poster title screen
- `?shot=play&seed=1` — mid-run in the farmyard, farmer closing in
- `?shot=danger&seed=1` — the kitchen: oven fire, swinging blade, farmer close
- `?shot=end&seed=1` — escaped! The forest gate, leaf confetti, a tripped farmer

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Credits

All art is drawn procedurally on canvas and all sound is synthesized — nothing copied from any commercial game. Built with plain JavaScript ES modules.

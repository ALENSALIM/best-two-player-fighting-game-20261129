[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ALENSALIM/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ALENSALIM/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An entry for the [make.fun "Make the best two-player fighting game" bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — $100 shared by the top 50.

# Cinder Clash — Ember vs Gale

A complete original 2D two-player fighting game on one screen for the make.fun bounty
`best-two-player-fighting-game-20261129-1200`. Two fighters face off in a torch-lit
stone courtyard at dusk, trade blows with distinct moves and ranges, and the round
ends with a winner — best of three rounds takes the match.

**The fighters:** Ember (Player 1, left) — a stocky fire brawler, slower but hits
harder. Gale (Player 2, right) — a lean wind striker, faster with longer reach but
lighter hits. Both share the same move set shape with different numbers: walk, jump,
light attack, heavy attack, special (needs a full meter), and block.

**The match:** 100 health each, 60-second rounds, best of three. Hitstop, hit sparks,
screen shake and a slow-motion beat on KO. Meter builds by landing hits and taking
damage; a full meter unlocks the special — Ember's lunging "Cinder Rush" or Gale's
dashing "Gale Slice".

**Controls:** Player 1 — A/D walk, W jump, S block, F light, G heavy, H special.
Player 2 — Arrow keys walk/jump/block, Comma light, Period heavy, Slash special.
Enter/click starts, P pauses, M mutes, R rematches.

**Tech:** 2D canvas, fixed-timestep 60 Hz loop, all art drawn in code, all sound
synthesised with WebAudio. No external assets, no network, no eval.

**Play it:** `node serve.ts`, then open http://localhost:8080 in desktop Chrome.
Screenshots are real frames of the running game: `?shot=start`, `?shot=fight`,
`?shot=special`, `?shot=ko`.

**Hand in:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

MIT licensed. All art, sounds and names are original.

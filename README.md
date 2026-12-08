# Derby at Dusk

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Ethan8hunt/derby-at-dusk/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Ethan8hunt/derby-at-dusk/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

> Set the repository's GitHub About website to a make.fun page and
> add the topic `makefun`.

A complete, original five-a-side soccer game, built for the make.fun bounty
**"Make the best soccer game"** (`best-soccer-game-20261207-1600`). It plays
offline in a desktop browser from static files only — no network requests, no
libraries, every visual drawn procedurally on canvas.

## The match

Under the lights at the Harbourside, the Rovers (amber) meet the Dockside Blues
in a two-minute derby — 90 minutes on the board. Most goals wins.

## How to play

- **Move** with WASD or the arrow keys. **Sprint** with Shift — but watch the
  stamina bar under your player: tired legs are slower legs.
- **Pass** with Space (to the best team-mate ahead) or **click a team-mate** to
  pass straight to them. A pass travels — it rises a little, leaves a trail,
  and the receiver is ringed in gold.
- **Shoot** with X. A shot rises off the boot toward the corner; the keeper
  dives at it.
- **Tackle** by running into the carrier. The Blues press you the same way, so
  shape the move instead of chasing the ball.
- The clock runs 0' to 90'. A goal brings the crowd to its feet, confetti over
  the goal, and a kickoff. Full time brings the result and a rematch.
- **Enter** or a click starts the match and restarts after full time.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic screenshots (real renders of the game's own code):

```sh
# ?shot=play  mid-match: Rovers 1–0 up at 34', Ferreira carrying into the Blues half
# ?shot=pass  the pass travelling: Ferreira to Adeyemi, receiver ringed
# ?shot=shot  the shot rising toward the top corner, keeper diving
# ?shot=goal  GOAL! Rovers 2–0 at 53', confetti, crowd on its feet
# ?shot=end   full time: Rovers 2–1 Blues, shots and passes on the panel
# (?shot=start still stages the title screen, but it is not one of the shots.)
```

## Files

- `game/index.html` — the page; `game/src/` — the game's own source, one job per file:
  `config.js` (layout, palette, teams, tuning), `random.js` (seeded RNG),
  `state.js` (state, kickoff, clock, stamina), `physics.js` (ball, passes,
  shots, tackles, goals), `ai.js` (pressing, passing, shooting, keeper),
  `commentary.js` (lines), `art.js` (all procedural painting), `render.js`
  (screens, scoreboard, banners), `input.js` (pointer and keyboard),
  `shots.js` (deterministic screenshot scenes), `main.js` (boot and the one loop).
- `screenshots/` — `1-play.jpg` (cover), `2-pass.jpg`, `3-shot.jpg`,
  `4-goal.jpg`, real renders.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `shots.json` — the four screenshot scenes and their URLs.

## Submit (what still needs doing)

This entry is built and verified, but **not submitted**. Submitting needs
Triny's own accounts — nothing here creates one:

1. **A GitHub account and a public repository** created after the competition
   opened (2026-12-07 16:00 UTC), holding this entry, with this README (badges
   filled in, see above) and the GitHub About set as above. If the repository's
   GitHub owner is not the GitHub login linked to the make.fun account, add
   `.makefun/owner.json` holding `{"wallet": "<base58 address>"}` with the first commit.
2. **A make.fun account** (sign in with a Solana wallet or GitHub) and a **Solana
   wallet linked to it** — the payout wallet. Make a keypair file (`wallet.json`,
   chmod 600, never committed) and log the key in with the kit CLI.
3. **Transcripts.** This build ran as a Muse subagent (depth 1); its session
   record is the subagent session, not a standard harness log. The top-level
   agent must attach the usage rows (its own and this subagent's) and bundle
   with `node cli/makefun.mjs bundle …` — see RULES.txt "Enter" step 3. Note
   the transcript gate: sessions must fall inside the competition window
   (opened 2026-12-07T16:00:00Z), and a handed-over session takes no paid place
   — build/submit from a client whose sessions are recorded.
4. **Check + submit before Tue 2026-12-08 17:00 WAT** (deadline 16:00 UTC),
   then follow rounds with `node cli/makefun.mjs rounds best-soccer-game-20261207-1600`.
   Blind rounds run every 6 hours; the next round cutoff is 22:00 UTC
   (23:00 WAT) tonight — an entry in before then is judged in that round and
   you see your rank and the five entries above and below it.

Check before submitting (from the unpacked kit directory):

```sh
node cli/makefun.mjs check --kit . --repo /path/to/this/entry --transcripts transcripts.tar.gz
node cli/makefun.mjs submit --competition best-soccer-game-20261207-1600 --repo-url https://github.com/OWNER/REPO --commit <sha> --title "Derby at Dusk" --bundle transcripts.tar.gz --keypair wallet.json
```

# Blockade

A 2–4 player, single-device (pass-and-play) wall-blocking race game in
the browser. Quoridor-style rules: be the first pawn to reach the edge
opposite your start, and never place a wall that leaves any player
without a path home.

## Run it

```sh
npm install
npm run dev      # dev server
npm test         # engine unit tests (vitest)
npm run build    # typecheck + production build (dist/)
npm run preview  # serve the production build
npm run icons    # regenerate the PNG icons in public/
```

## Rules

- 2, 3, or 4 players on a 9×9, 11×11, or 13×13 board (both chosen at
  game start). Seats fill in top, bottom, left, right order, so two
  players face each other. Each pawn races to the edge opposite its
  start.
- The first pawn home wins. A 2-player game ends right there; with 3–4
  players the race continues for the minor places until only one pawn is
  left on the road. Finished pawns stay on the board (they can still be
  jumped) but take no more turns.
- On your turn: move one cell orthogonally, or drag one of your wall
  pieces (6 by default) onto the board — horizontal or vertical.
- An adjacent pawn can be jumped straight over; when the landing square
  is blocked by a wall, the board edge, or another pawn, the jump
  deflects diagonally to either side of the hopped pawn (classic
  Quoridor jumping).
- Walls are straight pieces two segments long, centered on a grid
  intersection. They may not overlap or cross other walls, leave the
  board, or — the critical rule — cut off *any* player's last remaining
  path to their goal edge (BFS reachability check before every placement).
- Optional per-turn timer (30/45/60s); when it expires the turn is skipped.

## Architecture

The rules engine is a pure, framework-agnostic TypeScript module so it can
be lifted onto a backend later for online multiplayer without changes.

```
src/engine/       Pure rules: board, movement, wall geometry & legality,
                  BFS reachability, turn advancement, win detection.
                  No React, no DOM, no storage. State in, new state out.
src/store/        Zustand store; the only thing that calls the engine's
                  applyAction. Holds UI mode, wall draft, turn deadline.
src/persistence/  localStorage autosave (resume after refresh) and
                  Dexie/IndexedDB match history. Consumes only the
                  engine's serializable state shape.
src/components/   React + canvas rendering. No game-rule logic.
```

- **Autosave**: every action writes a snapshot to localStorage; reloading
  the page resumes the exact game (positions, walls, timer remaining).
- **History**: finished matches (winner, date, moves, duration, and the
  full move list for future replay) are stored in IndexedDB.
- **PWA**: vite-plugin-pwa precaches all assets; the game works fully
  offline and can be installed to the home screen.

## Tests

`src/engine/__tests__/` covers the bug-prone core: wall geometry and
overlap/bounds rules, trap rejection via reachability, movement blocking,
turn advancement, win detection, and state purity.

import type { Cell, GameState } from './types';
import { cellKey, inBounds, sameCell } from './board';

type WallState = Pick<GameState, 'size' | 'hWalls' | 'vWalls'>;

/** True if a wall blocks stepping from `from` to the orthogonally adjacent `to`. */
export function isStepBlocked(state: WallState, from: Cell, to: Cell): boolean {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return true;
  if (dr === 1) return cellKey(from.r, from.c) in state.hWalls;
  if (dr === -1) return cellKey(to.r, to.c) in state.hWalls;
  if (dc === 1) return cellKey(from.r, from.c) in state.vWalls;
  return cellKey(to.r, to.c) in state.vWalls;
}

const STEPS = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 },
] as const;

/**
 * Cells the given player may move to. Orthogonal steps onto free cells,
 * plus Quoridor-style jumps: an adjacent pawn can be hopped straight over,
 * and when that landing square is unavailable (wall, board edge, or a
 * second pawn) the jump deflects diagonally to either side of the hopped
 * pawn instead.
 */
export function getLegalMoves(state: GameState, player = state.current): Cell[] {
  const from = state.players[player].pos;
  const occupied = (cell: Cell) =>
    state.players.some((p) => sameCell(p.pos, cell));
  const open = (a: Cell, b: Cell) =>
    inBounds(b, state.size) && !isStepBlocked(state, a, b);

  const moves: Cell[] = [];
  const add = (cell: Cell) => {
    if (!moves.some((m) => sameCell(m, cell))) moves.push(cell);
  };

  for (const step of STEPS) {
    const adj = { r: from.r + step.r, c: from.c + step.c };
    if (!open(from, adj)) continue;
    if (!occupied(adj)) {
      add(adj);
      continue;
    }
    const beyond = { r: adj.r + step.r, c: adj.c + step.c };
    if (open(adj, beyond) && !occupied(beyond)) {
      add(beyond);
      continue;
    }
    // Straight landing blocked: deflect to the hopped pawn's open sides.
    for (const side of [
      { r: step.c, c: step.r },
      { r: -step.c, c: -step.r },
    ]) {
      const diag = { r: adj.r + side.r, c: adj.c + side.c };
      if (open(adj, diag) && !occupied(diag)) add(diag);
    }
  }
  return moves;
}

export function isLegalMove(state: GameState, to: Cell, player = state.current): boolean {
  return getLegalMoves(state, player).some((m) => sameCell(m, to));
}

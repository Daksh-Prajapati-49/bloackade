import type {
  Cell,
  GameState,
  Rotation,
  Vertex,
  WallCheck,
  WallMap,
} from './types';
import { cellKey, goalSide, isGameOver } from './board';
import { hasPathToSide } from './pathfinding';

export interface WallSegments {
  h: Cell[];
  v: Cell[];
}

/**
 * Walls are straight pieces two segments long, centered on the anchor
 * vertex. Rotation 0 lies along the horizontal grid line through the
 * vertex (blocking vertical movement); rotation 1 stands along the
 * vertical grid line (blocking horizontal movement).
 *
 * Segment coordinates use the WallMap convention: h(r,c) lies below cell
 * (r,c), v(r,c) lies right of cell (r,c).
 */
export function wallSegments(anchor: Vertex, rotation: Rotation): WallSegments {
  const { vr, vc } = anchor;
  if (rotation === 0) {
    // Along grid line y = vr, spanning x = vc-1 .. vc+1.
    return {
      h: [
        { r: vr - 1, c: vc - 1 },
        { r: vr - 1, c: vc },
      ],
      v: [],
    };
  }
  // Along grid line x = vc, spanning y = vr-1 .. vr+1.
  return {
    h: [],
    v: [
      { r: vr - 1, c: vc - 1 },
      { r: vr, c: vc - 1 },
    ],
  };
}

function hSegmentInBounds(seg: Cell, size: number): boolean {
  return seg.r >= 0 && seg.r <= size - 2 && seg.c >= 0 && seg.c <= size - 1;
}

function vSegmentInBounds(seg: Cell, size: number): boolean {
  return seg.r >= 0 && seg.r <= size - 1 && seg.c >= 0 && seg.c <= size - 2;
}

/**
 * Full legality check for placing an L-wall, in the order the reasons are
 * most useful to show a player: pieces left, on the board, no overlap, and
 * finally the reachability rule — after placement every player must still
 * have at least one open path to their goal edge.
 */
export function validateWallPlacement(
  state: GameState,
  anchor: Vertex,
  rotation: Rotation,
  player = state.current,
): WallCheck {
  if (isGameOver(state)) {
    return { ok: false, reason: 'The game is over.' };
  }
  if (state.players[player].wallsLeft <= 0) {
    return { ok: false, reason: 'No wall pieces left.' };
  }

  const segs = wallSegments(anchor, rotation);
  if (
    !segs.h.every((s) => hSegmentInBounds(s, state.size)) ||
    !segs.v.every((s) => vSegmentInBounds(s, state.size))
  ) {
    return { ok: false, reason: 'The wall would extend outside the board.' };
  }

  if (
    segs.h.some((s) => cellKey(s.r, s.c) in state.hWalls) ||
    segs.v.some((s) => cellKey(s.r, s.c) in state.vWalls)
  ) {
    return { ok: false, reason: 'The wall overlaps an existing wall.' };
  }

  // Two straight walls may not cross: the perpendicular grid line through
  // this wall's center vertex must not already be walled on both sides.
  const crossed =
    rotation === 0
      ? cellKey(anchor.vr - 1, anchor.vc - 1) in state.vWalls &&
        cellKey(anchor.vr, anchor.vc - 1) in state.vWalls
      : cellKey(anchor.vr - 1, anchor.vc - 1) in state.hWalls &&
        cellKey(anchor.vr - 1, anchor.vc) in state.hWalls;
  if (crossed) {
    return { ok: false, reason: 'The wall would cross an existing wall.' };
  }

  const hMerged: WallMap = { ...state.hWalls };
  const vMerged: WallMap = { ...state.vWalls };
  for (const s of segs.h) hMerged[cellKey(s.r, s.c)] = player;
  for (const s of segs.v) vMerged[cellKey(s.r, s.c)] = player;

  for (let p = 0; p < state.players.length; p++) {
    if (state.finished.includes(p)) continue; // already home; can't be trapped
    const reachable = hasPathToSide(
      state.size,
      hMerged,
      vMerged,
      state.players[p].pos,
      goalSide(p),
    );
    if (!reachable) {
      return {
        ok: false,
        reason: `It would leave Player ${p + 1} with no path to their goal.`,
        trappedPlayer: p,
      };
    }
  }

  return { ok: true };
}

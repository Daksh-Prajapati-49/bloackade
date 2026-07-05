import { describe, expect, it } from 'vitest';
import type { Rotation } from '../types';
import { createInitialState } from '../board';
import { validateWallPlacement, wallSegments } from '../walls';

describe('wallSegments', () => {
  it('every orientation covers exactly two segments', () => {
    for (const rot of [0, 1] as Rotation[]) {
      const segs = wallSegments({ vr: 6, vc: 6 }, rot);
      expect(segs.h.length + segs.v.length).toBe(2);
    }
  });

  it('produces straight walls centered on the anchor vertex', () => {
    const anchor = { vr: 6, vc: 6 };
    // Horizontal: along grid line y=6, spanning x=5..7.
    expect(wallSegments(anchor, 0)).toEqual({
      h: [
        { r: 5, c: 5 },
        { r: 5, c: 6 },
      ],
      v: [],
    });
    // Vertical: along grid line x=6, spanning y=5..7.
    expect(wallSegments(anchor, 1)).toEqual({
      h: [],
      v: [
        { r: 5, c: 5 },
        { r: 6, c: 5 },
      ],
    });
  });
});

describe('validateWallPlacement', () => {
  it('accepts a legal placement in open space', () => {
    const s = createInitialState();
    expect(validateWallPlacement(s, { vr: 6, vc: 6 }, 0)).toEqual({ ok: true });
    expect(validateWallPlacement(s, { vr: 6, vc: 6 }, 1)).toEqual({ ok: true });
  });

  it('rejects placements that extend outside the board', () => {
    const s = createInitialState();
    const check = validateWallPlacement(s, { vr: 0, vc: 0 }, 0);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toMatch(/outside the board/);
    // Bottom-right corner vertex: a vertical wall would poke off the board.
    expect(validateWallPlacement(s, { vr: 13, vc: 13 }, 1).ok).toBe(false);
  });

  it('rejects placements overlapping an existing wall', () => {
    const s = createInitialState();
    s.hWalls['5,5'] = 1; // occupied by some earlier wall
    const check = validateWallPlacement(s, { vr: 6, vc: 6 }, 0);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toMatch(/overlaps/);
    // A parallel wall one line lower does not overlap.
    expect(validateWallPlacement(s, { vr: 7, vc: 6 }, 0)).toEqual({ ok: true });
  });

  it('rejects a wall crossing another at its center vertex', () => {
    const s = createInitialState();
    // Vertical wall centered at (6,6): v segments (5,5),(6,5).
    s.vWalls['5,5'] = 1;
    s.vWalls['6,5'] = 1;
    const check = validateWallPlacement(s, { vr: 6, vc: 6 }, 0);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toMatch(/cross/);
  });

  it('allows walls that touch end-to-end without crossing', () => {
    const s = createInitialState();
    // Horizontal wall centered at (6,6): h segments (5,5),(5,6).
    s.hWalls['5,5'] = 1;
    s.hWalls['5,6'] = 1;
    // Vertical wall centered at (6,7) only touches its right end.
    expect(validateWallPlacement(s, { vr: 6, vc: 7 }, 1)).toEqual({ ok: true });
  });

  it('rejects placement when the player has no walls left', () => {
    const s = createInitialState();
    s.players[0].wallsLeft = 0;
    const check = validateWallPlacement(s, { vr: 6, vc: 6 }, 0);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toMatch(/No wall pieces left/);
  });

  it('rejects a wall that would trap the current player', () => {
    const s = createInitialState();
    // Player 0 sits at (0,6). Pre-seal left and right...
    s.vWalls['0,5'] = 1;
    s.vWalls['0,6'] = 1;
    // ...then try to close the lid below with a horizontal wall centered at
    // (1,6): h segments (0,5),(0,6) — the (0,6) one seals the box.
    const check = validateWallPlacement(s, { vr: 1, vc: 6 }, 0);
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.trappedPlayer).toBe(0);
      expect(check.reason).toMatch(/Player 1/);
    }
  });

  it('rejects a wall that would trap a non-current player', () => {
    const s = createInitialState();
    // Player 1 sits at (12,6). Seal left and right of them.
    s.vWalls['12,5'] = 2;
    s.vWalls['12,6'] = 2;
    // Player 0 tries to close the lid above with a horizontal wall centered
    // at (12,7): h segments (11,6),(11,7).
    expect(s.current).toBe(0);
    const check = validateWallPlacement(s, { vr: 12, vc: 7 }, 0);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.trappedPlayer).toBe(1);
  });

  it('ignores players who already finished when checking for traps', () => {
    const s = createInitialState();
    // Same geometry as the non-current-player trap test, but player 1 is
    // already home, so boxing their pawn in no longer matters.
    s.finished = [1];
    s.vWalls['12,5'] = 2;
    s.vWalls['12,6'] = 2;
    expect(validateWallPlacement(s, { vr: 12, vc: 7 }, 0)).toEqual({ ok: true });
  });

  it('accepts the same wall when it does not fully trap anyone', () => {
    const s = createInitialState();
    // Same lid as the trap test, but without the side walls: legal.
    expect(validateWallPlacement(s, { vr: 1, vc: 6 }, 0)).toEqual({ ok: true });
  });
});

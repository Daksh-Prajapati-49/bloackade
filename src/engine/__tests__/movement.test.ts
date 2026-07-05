import { describe, expect, it } from 'vitest';
import { createInitialState } from '../board';
import { getLegalMoves, isLegalMove, isStepBlocked } from '../movement';

describe('getLegalMoves', () => {
  it('offers three moves from the top-edge start (up is off the board)', () => {
    const s = createInitialState();
    const moves = getLegalMoves(s, 0);
    expect(moves).toHaveLength(3);
    expect(moves).toEqual(
      expect.arrayContaining([
        { r: 1, c: 6 },
        { r: 0, c: 5 },
        { r: 0, c: 7 },
      ]),
    );
  });

  it('excludes cells behind walls', () => {
    const s = createInitialState();
    // Wall below player 0 at (0,6).
    s.hWalls['0,6'] = 3;
    const moves = getLegalMoves(s, 0);
    expect(moves).toEqual(
      expect.arrayContaining([
        { r: 0, c: 5 },
        { r: 0, c: 7 },
      ]),
    );
    expect(moves).toHaveLength(2);
  });

  it('excludes occupied cells but offers the straight jump over them', () => {
    const s = createInitialState();
    s.players[1].pos = { r: 1, c: 6 }; // directly below player 0
    const moves = getLegalMoves(s, 0);
    expect(isLegalMove(s, { r: 1, c: 6 }, 0)).toBe(false);
    expect(moves).toEqual(
      expect.arrayContaining([
        { r: 0, c: 5 },
        { r: 0, c: 7 },
        { r: 2, c: 6 }, // hop straight over the pawn
      ]),
    );
    expect(moves).toHaveLength(3);
  });

  it('deflects the jump diagonally when a wall blocks the straight landing', () => {
    const s = createInitialState();
    s.players[1].pos = { r: 1, c: 6 };
    s.hWalls['1,6'] = 0; // wall directly behind the hopped pawn
    const moves = getLegalMoves(s, 0);
    expect(moves).toEqual(
      expect.arrayContaining([
        { r: 1, c: 5 },
        { r: 1, c: 7 },
      ]),
    );
    expect(moves.some((m) => m.r === 2 && m.c === 6)).toBe(false);
  });

  it('deflects the jump diagonally when the landing would leave the board', () => {
    const s = createInitialState();
    s.players[0].pos = { r: 11, c: 6 }; // just above player 1 at (12,6)
    const moves = getLegalMoves(s, 0);
    expect(moves).toEqual(
      expect.arrayContaining([
        { r: 12, c: 5 },
        { r: 12, c: 7 },
      ]),
    );
    expect(moves.some((m) => m.r === 13)).toBe(false);
  });

  it('cannot jump a row of two pawns', () => {
    const s = createInitialState();
    s.players[1].pos = { r: 1, c: 6 };
    s.players[2].pos = { r: 2, c: 6 }; // second pawn behind the first
    const moves = getLegalMoves(s, 0);
    expect(moves.some((m) => m.r === 2 && m.c === 6)).toBe(false);
    expect(moves.some((m) => m.r === 3 && m.c === 6)).toBe(false);
    // Deflection around the first pawn is still available.
    expect(moves).toEqual(
      expect.arrayContaining([
        { r: 1, c: 5 },
        { r: 1, c: 7 },
      ]),
    );
  });

  it('blocks steps in both directions across the same wall', () => {
    const walls = { size: 13, hWalls: { '4,4': 0 }, vWalls: { '7,7': 0 } };
    expect(isStepBlocked(walls, { r: 4, c: 4 }, { r: 5, c: 4 })).toBe(true);
    expect(isStepBlocked(walls, { r: 5, c: 4 }, { r: 4, c: 4 })).toBe(true);
    expect(isStepBlocked(walls, { r: 7, c: 7 }, { r: 7, c: 8 })).toBe(true);
    expect(isStepBlocked(walls, { r: 7, c: 8 }, { r: 7, c: 7 })).toBe(true);
    // Unrelated step stays open.
    expect(isStepBlocked(walls, { r: 0, c: 0 }, { r: 0, c: 1 })).toBe(false);
  });

  it('treats non-adjacent cells as blocked', () => {
    const walls = { size: 13, hWalls: {}, vWalls: {} };
    expect(isStepBlocked(walls, { r: 0, c: 0 }, { r: 2, c: 0 })).toBe(true);
    expect(isStepBlocked(walls, { r: 0, c: 0 }, { r: 1, c: 1 })).toBe(true);
  });
});

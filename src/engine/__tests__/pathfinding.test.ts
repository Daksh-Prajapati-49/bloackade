import { describe, expect, it } from 'vitest';
import { hasPathToSide } from '../pathfinding';
import { createInitialState, goalSide } from '../board';

describe('hasPathToSide', () => {
  it('finds a path for every player on an empty board', () => {
    const s = createInitialState();
    for (let p = 0; p < s.players.length; p++) {
      expect(
        hasPathToSide(s.size, s.hWalls, s.vWalls, s.players[p].pos, goalSide(p)),
      ).toBe(true);
    }
  });

  it('returns true immediately when already on the goal edge', () => {
    expect(hasPathToSide(13, {}, {}, { r: 12, c: 3 }, 'bottom')).toBe(true);
    expect(hasPathToSide(13, {}, {}, { r: 4, c: 0 }, 'left')).toBe(true);
  });

  it('still finds a path around a partial wall line', () => {
    // Horizontal wall across most of row 5, but with a gap at the right end.
    const hWalls: Record<string, number> = {};
    for (let c = 0; c < 12; c++) hWalls[`5,${c}`] = 0;
    expect(hasPathToSide(13, hWalls, {}, { r: 0, c: 6 }, 'bottom')).toBe(true);
  });

  it('finds no path once the goal side is fully sealed off', () => {
    // Complete horizontal wall across the board below row 5.
    const hWalls: Record<string, number> = {};
    for (let c = 0; c < 13; c++) hWalls[`5,${c}`] = 0;
    expect(hasPathToSide(13, hWalls, {}, { r: 0, c: 6 }, 'bottom')).toBe(false);
    // ...but the player above the line can still reach the top.
    expect(hasPathToSide(13, hWalls, {}, { r: 0, c: 6 }, 'top')).toBe(true);
    // And a player below the line cannot get up.
    expect(hasPathToSide(13, hWalls, {}, { r: 12, c: 6 }, 'top')).toBe(false);
  });

  it('finds no path out of a sealed box', () => {
    // Box the cell (0,6): left, right and below.
    const vWalls = { '0,5': 0, '0,6': 0 };
    const hWalls = { '0,6': 0 };
    expect(hasPathToSide(13, hWalls, vWalls, { r: 0, c: 6 }, 'bottom')).toBe(false);
  });
});

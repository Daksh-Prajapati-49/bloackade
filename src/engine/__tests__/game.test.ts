import { describe, expect, it } from 'vitest';
import { createInitialState, isGameOver } from '../board';
import { IllegalActionError, applyAction } from '../game';

describe('createInitialState', () => {
  it('places the four pawns at the edge midpoints with full wall stocks', () => {
    const s = createInitialState();
    expect(s.size).toBe(13);
    expect(s.players.map((p) => p.pos)).toEqual([
      { r: 0, c: 6 },
      { r: 12, c: 6 },
      { r: 6, c: 0 },
      { r: 6, c: 12 },
    ]);
    expect(s.players.every((p) => p.wallsLeft === 6)).toBe(true);
    expect(s.current).toBe(0);
    expect(s.winner).toBeNull();
    expect(s.finished).toEqual([]);
    expect(s.moves).toEqual([]);
  });

  it('honors a custom wall count', () => {
    const s = createInitialState({ wallsPerPlayer: 9 });
    expect(s.players.every((p) => p.wallsLeft === 9)).toBe(true);
  });

  it('supports smaller boards with pawns at the new edge midpoints', () => {
    const s = createInitialState({ size: 9 });
    expect(s.size).toBe(9);
    expect(s.players.map((p) => p.pos)).toEqual([
      { r: 0, c: 4 },
      { r: 8, c: 4 },
      { r: 4, c: 0 },
      { r: 4, c: 8 },
    ]);
  });

  it('detects wins against the smaller board’s edges', () => {
    const s = createInitialState({ size: 9 });
    s.players[0].pos = { r: 7, c: 2 };
    const done = applyAction(s, { type: 'move', to: { r: 8, c: 2 } });
    expect(done.winner).toBe(0);
  });

  it('supports two players, facing each other across the board', () => {
    const s = createInitialState({ playerCount: 2 });
    expect(s.players.map((p) => p.pos)).toEqual([
      { r: 0, c: 6 },
      { r: 12, c: 6 },
    ]);
    // The turn wraps around just the two of them.
    let g = applyAction(s, { type: 'move', to: { r: 1, c: 6 } });
    expect(g.current).toBe(1);
    g = applyAction(g, { type: 'move', to: { r: 11, c: 6 } });
    expect(g.current).toBe(0);
  });

  it('supports three players, seating the third on the left edge', () => {
    const s = createInitialState({ playerCount: 3 });
    expect(s.players).toHaveLength(3);
    expect(s.players[2].pos).toEqual({ r: 6, c: 0 });
  });
});

describe('applyAction: move', () => {
  it('moves the pawn, records the move, and advances the turn', () => {
    const s0 = createInitialState();
    const s1 = applyAction(s0, { type: 'move', to: { r: 1, c: 6 } });
    expect(s1.players[0].pos).toEqual({ r: 1, c: 6 });
    expect(s1.current).toBe(1);
    expect(s1.moves).toEqual([
      { type: 'move', to: { r: 1, c: 6 }, player: 0 },
    ]);
    // Purity: the original state is untouched.
    expect(s0.players[0].pos).toEqual({ r: 0, c: 6 });
    expect(s0.current).toBe(0);
    expect(s0.moves).toEqual([]);
  });

  it('cycles the turn through all four players', () => {
    let s = createInitialState();
    s = applyAction(s, { type: 'move', to: { r: 1, c: 6 } }); // P1 down
    s = applyAction(s, { type: 'move', to: { r: 11, c: 6 } }); // P2 up
    s = applyAction(s, { type: 'move', to: { r: 6, c: 1 } }); // P3 right
    s = applyAction(s, { type: 'move', to: { r: 6, c: 11 } }); // P4 left
    expect(s.current).toBe(0);
    expect(s.moves).toHaveLength(4);
  });

  it('rejects illegal moves', () => {
    const s = createInitialState();
    expect(() =>
      applyAction(s, { type: 'move', to: { r: 2, c: 6 } }),
    ).toThrow(IllegalActionError);
    expect(() =>
      applyAction(s, { type: 'move', to: { r: 0, c: 6 } }),
    ).toThrow(IllegalActionError);
  });
});

describe('applyAction: wall', () => {
  it('stores both segments, spends a wall piece, and advances the turn', () => {
    const s0 = createInitialState();
    const s1 = applyAction(s0, {
      type: 'wall',
      anchor: { vr: 6, vc: 6 },
      rotation: 0,
    });
    expect(s1.players[0].wallsLeft).toBe(5);
    expect(s1.current).toBe(1);
    // Horizontal wall centered at (6,6): h (5,5),(5,6), owned by player 0.
    expect(s1.hWalls).toEqual({ '5,5': 0, '5,6': 0 });
    expect(s1.vWalls).toEqual({});
    expect(s0.hWalls).toEqual({});
    expect(s0.players[0].wallsLeft).toBe(6);
  });

  it('rejects illegal wall placements with the validation reason', () => {
    const s = createInitialState();
    s.vWalls['0,5'] = 1;
    s.vWalls['0,6'] = 1;
    expect(() =>
      applyAction(s, { type: 'wall', anchor: { vr: 1, vc: 6 }, rotation: 0 }),
    ).toThrow(/no path to their goal/);
  });
});

describe('applyAction: skip', () => {
  it('advances the turn without changing the board', () => {
    const s0 = createInitialState();
    const s1 = applyAction(s0, { type: 'skip' });
    expect(s1.current).toBe(1);
    expect(s1.players).toEqual(s0.players);
    expect(s1.moves).toEqual([{ type: 'skip', player: 0 }]);
  });
});

describe('finishing and game over', () => {
  it('ends a 2-player game at the first finish', () => {
    const s = createInitialState({ playerCount: 2 });
    s.players[0].pos = { r: 11, c: 3 }; // one step from the bottom edge
    const done = applyAction(s, { type: 'move', to: { r: 12, c: 3 } });
    expect(done.winner).toBe(0);
    expect(done.finished).toEqual([0]);
    expect(isGameOver(done)).toBe(true);
    expect(() => applyAction(done, { type: 'skip' })).toThrow(/already over/);
  });

  it('keeps a 4-player game running until only one pawn is unfinished', () => {
    const s = createInitialState();
    s.players[0].pos = { r: 11, c: 3 };
    let g = applyAction(s, { type: 'move', to: { r: 12, c: 3 } });
    expect(g.winner).toBe(0);
    expect(g.finished).toEqual([0]);
    expect(isGameOver(g)).toBe(false);
    expect(g.current).toBe(1); // the race goes on for the minor places

    g.players[1].pos = { r: 1, c: 3 };
    g = applyAction(g, { type: 'move', to: { r: 0, c: 3 } });
    expect(g.finished).toEqual([0, 1]);
    expect(isGameOver(g)).toBe(false);
    expect(g.current).toBe(2);

    // When the third pawn gets home, last place is settled: game over.
    g.players[2].pos = { r: 2, c: 11 };
    g = applyAction(g, { type: 'move', to: { r: 2, c: 12 } });
    expect(g.finished).toEqual([0, 1, 2]);
    expect(g.winner).toBe(0); // the winner is still the first finisher
    expect(isGameOver(g)).toBe(true);
    expect(() => applyAction(g, { type: 'skip' })).toThrow(/already over/);
  });

  it('skips finished players in the turn order', () => {
    const s = createInitialState();
    s.players[1].pos = { r: 1, c: 3 }; // player 1 poised to finish
    let g = applyAction(s, { type: 'move', to: { r: 1, c: 6 } }); // player 0
    g = applyAction(g, { type: 'move', to: { r: 0, c: 3 } }); // player 1 finishes
    expect(g.current).toBe(2);
    g = applyAction(g, { type: 'skip' }); // player 2
    expect(g.current).toBe(3);
    g = applyAction(g, { type: 'skip' }); // player 3
    expect(g.current).toBe(0); // wraps around, skipping player 1
    g = applyAction(g, { type: 'skip' }); // player 0
    expect(g.current).toBe(2); // player 1 never gets another turn
  });

  it('recognizes column goals for the left/right players', () => {
    const s = createInitialState();
    s.current = 2; // left player, racing to the right edge
    s.players[2].pos = { r: 2, c: 11 };
    const done = applyAction(s, { type: 'move', to: { r: 2, c: 12 } });
    expect(done.winner).toBe(2);
    expect(done.finished).toEqual([2]);
  });

  it('does not treat someone else’s goal edge as a win', () => {
    const s = createInitialState();
    // Player 0 (goal: bottom) stepping along the top edge is not a finish.
    const s1 = applyAction(s, { type: 'move', to: { r: 0, c: 5 } });
    expect(s1.winner).toBeNull();
    expect(s1.finished).toEqual([]);
  });
});

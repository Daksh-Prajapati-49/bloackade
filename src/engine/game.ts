import type { Action, Cell, GameState, Rotation, Vertex } from './types';
import { cellKey, isGameOver, isGoalCell } from './board';
import { isLegalMove } from './movement';
import { validateWallPlacement, wallSegments } from './walls';

export class IllegalActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IllegalActionError';
  }
}

/**
 * Apply one action for the current player and return the resulting state.
 * The input state is never mutated. Throws IllegalActionError if the action
 * violates the rules.
 */
export function applyAction(state: GameState, action: Action): GameState {
  if (isGameOver(state)) {
    throw new IllegalActionError('The game is already over.');
  }
  switch (action.type) {
    case 'move':
      return applyMove(state, action.to);
    case 'wall':
      return applyWall(state, action.anchor, action.rotation);
    case 'skip':
      return advanceTurn({
        ...state,
        moves: [...state.moves, { type: 'skip', player: state.current }],
      });
  }
}

function applyMove(state: GameState, to: Cell): GameState {
  if (!isLegalMove(state, to)) {
    throw new IllegalActionError('That square cannot be moved to.');
  }
  const player = state.current;
  let next: GameState = {
    ...state,
    players: state.players.map((p, i) =>
      i === player ? { ...p, pos: { ...to } } : p,
    ),
    moves: [
      ...state.moves,
      { type: 'move', to: { ...to }, player },
    ],
  };
  if (isGoalCell(player, to, state.size)) {
    next = {
      ...next,
      finished: [...state.finished, player],
      winner: state.winner ?? player,
    };
    // The race runs until all but one pawn are home; with the last places
    // decided there are no turns left to play.
    if (isGameOver(next)) return next;
  }
  return advanceTurn(next);
}

function applyWall(state: GameState, anchor: Vertex, rotation: Rotation): GameState {
  const check = validateWallPlacement(state, anchor, rotation);
  if (!check.ok) {
    throw new IllegalActionError(check.reason);
  }
  const player = state.current;
  const segs = wallSegments(anchor, rotation);
  const hWalls = { ...state.hWalls };
  const vWalls = { ...state.vWalls };
  for (const s of segs.h) hWalls[cellKey(s.r, s.c)] = player;
  for (const s of segs.v) vWalls[cellKey(s.r, s.c)] = player;

  return advanceTurn({
    ...state,
    hWalls,
    vWalls,
    players: state.players.map((p, i) =>
      i === player ? { ...p, wallsLeft: p.wallsLeft - 1 } : p,
    ),
    moves: [
      ...state.moves,
      { type: 'wall', anchor: { ...anchor }, rotation, player },
    ],
  });
}

function advanceTurn(state: GameState): GameState {
  // Finished players no longer take turns. Callers guarantee the game is
  // not over, so at least one unfinished player exists.
  let current = state.current;
  do {
    current = (current + 1) % state.players.length;
  } while (state.finished.includes(current));
  return { ...state, current };
}

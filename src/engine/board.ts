import type { Cell, GameConfig, GameState, Side } from './types';

export const BOARD_SIZE = 13;
export const BOARD_SIZES = [9, 11, 13] as const;
export const PLAYER_COUNT = 4;
export const DEFAULT_WALLS_PER_PLAYER = 6;

/** Player i starts at the middle of PLAYER_SIDES[i] and races to the opposite edge. */
export const PLAYER_SIDES: readonly Side[] = ['top', 'bottom', 'left', 'right'];

const OPPOSITE: Record<Side, Side> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

export function startingCell(player: number, size = BOARD_SIZE): Cell {
  const mid = Math.floor(size / 2);
  switch (PLAYER_SIDES[player]) {
    case 'top':
      return { r: 0, c: mid };
    case 'bottom':
      return { r: size - 1, c: mid };
    case 'left':
      return { r: mid, c: 0 };
    case 'right':
      return { r: mid, c: size - 1 };
  }
}

export function goalSide(player: number): Side {
  return OPPOSITE[PLAYER_SIDES[player]];
}

export function isGoalCell(player: number, cell: Cell, size = BOARD_SIZE): boolean {
  switch (goalSide(player)) {
    case 'top':
      return cell.r === 0;
    case 'bottom':
      return cell.r === size - 1;
    case 'left':
      return cell.c === 0;
    case 'right':
      return cell.c === size - 1;
  }
}

export function inBounds(cell: Cell, size = BOARD_SIZE): boolean {
  return cell.r >= 0 && cell.r < size && cell.c >= 0 && cell.c < size;
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.r === b.r && a.c === b.c;
}

export function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function createInitialState(config?: Partial<GameConfig>): GameState {
  const wallsPerPlayer = config?.wallsPerPlayer ?? DEFAULT_WALLS_PER_PLAYER;
  const size = config?.size ?? BOARD_SIZE;
  const playerCount = config?.playerCount ?? PLAYER_COUNT;
  return {
    size,
    players: Array.from({ length: playerCount }, (_, i) => ({
      pos: startingCell(i, size),
      wallsLeft: wallsPerPlayer,
    })),
    current: 0,
    hWalls: {},
    vWalls: {},
    winner: null,
    finished: [],
    moves: [],
  };
}

/** True once every pawn but one has reached its goal edge. */
export function isGameOver(state: GameState): boolean {
  return state.finished.length >= state.players.length - 1;
}

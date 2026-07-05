/** Axis-aligned cell coordinate. Rows grow downward, columns rightward. */
export interface Cell {
  r: number;
  c: number;
}

/**
 * A grid-line intersection, in vertex coordinates (0..size). Walls are
 * centered on their anchor vertex.
 */
export interface Vertex {
  vr: number;
  vc: number;
}

export type Side = 'top' | 'bottom' | 'left' | 'right';

/** Wall orientation: 0 lies horizontally, 1 stands vertically. */
export type Rotation = 0 | 1;

/**
 * Wall segments keyed by "r,c". The value is the index of the player who
 * placed the wall (used by the UI for coloring; irrelevant to the rules).
 *
 * - An entry in `hWalls` at (r,c) blocks movement between (r,c) and (r+1,c).
 * - An entry in `vWalls` at (r,c) blocks movement between (r,c) and (r,c+1).
 */
export type WallMap = Record<string, number>;

export interface PlayerState {
  pos: Cell;
  wallsLeft: number;
}

export type Action =
  | { type: 'move'; to: Cell }
  | { type: 'wall'; anchor: Vertex; rotation: Rotation }
  | { type: 'skip' };

/** An action as recorded in the game log, tagged with who made it. */
export type Move = Action & { player: number };

/** Fully serializable snapshot of a game. */
export interface GameState {
  size: number;
  players: PlayerState[];
  /** Index into `players` of whoever acts next. Finished players are skipped. */
  current: number;
  hWalls: WallMap;
  vWalls: WallMap;
  /** First player to reach their goal. The race may continue after this. */
  winner: number | null;
  /**
   * Players who reached their goal, in arrival order. The game ends when
   * all but one pawn are home (so with 2 players, at the first finish).
   */
  finished: number[];
  moves: Move[];
}

export interface GameConfig {
  wallsPerPlayer: number;
  /** Board side length in cells; odd so each edge has an exact middle. */
  size: number;
  /** 2–4 players, seated in PLAYER_SIDES order (top, bottom, left, right). */
  playerCount: number;
}

export type WallCheck =
  | { ok: true }
  | { ok: false; reason: string; trappedPlayer?: number };

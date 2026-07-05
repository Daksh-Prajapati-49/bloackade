import type { Cell, Side, WallMap } from './types';
import { cellKey } from './board';

/**
 * Breadth-first search over cells, treating wall segments as the only
 * obstacles. Pawns are ignored: they move over time, so they can never
 * permanently trap anyone — only walls can.
 *
 * Returns true if `from` can reach any cell on the `goal` edge.
 */
export function hasPathToSide(
  size: number,
  hWalls: WallMap,
  vWalls: WallMap,
  from: Cell,
  goal: Side,
): boolean {
  const atGoal = (r: number, c: number): boolean =>
    goal === 'top'
      ? r === 0
      : goal === 'bottom'
        ? r === size - 1
        : goal === 'left'
          ? c === 0
          : c === size - 1;

  if (atGoal(from.r, from.c)) return true;

  const visited = new Uint8Array(size * size);
  const queue: number[] = [from.r * size + from.c];
  visited[queue[0]] = 1;

  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    const r = Math.floor(node / size);
    const c = node % size;

    // Up: blocked by an hWall below cell (r-1,c).
    if (r > 0 && !visited[node - size] && !(cellKey(r - 1, c) in hWalls)) {
      if (atGoal(r - 1, c)) return true;
      visited[node - size] = 1;
      queue.push(node - size);
    }
    // Down: blocked by an hWall below cell (r,c).
    if (r < size - 1 && !visited[node + size] && !(cellKey(r, c) in hWalls)) {
      if (atGoal(r + 1, c)) return true;
      visited[node + size] = 1;
      queue.push(node + size);
    }
    // Left: blocked by a vWall right of cell (r,c-1).
    if (c > 0 && !visited[node - 1] && !(cellKey(r, c - 1) in vWalls)) {
      if (atGoal(r, c - 1)) return true;
      visited[node - 1] = 1;
      queue.push(node - 1);
    }
    // Right: blocked by a vWall right of cell (r,c).
    if (c < size - 1 && !visited[node + 1] && !(cellKey(r, c) in vWalls)) {
      if (atGoal(r, c + 1)) return true;
      visited[node + 1] = 1;
      queue.push(node + 1);
    }
  }
  return false;
}

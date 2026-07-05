import type { Side } from '../engine';

/** Indexed like engine players: 0 top, 1 bottom, 2 left, 3 right. */
export const PLAYER_COLORS = ['#f43f5e', '#38bdf8', '#f5b83d', '#a78bfa'] as const;

export const DEFAULT_NAMES = ['Player 1', 'Player 2', 'Player 3', 'Player 4'];

export const SIDE_LABELS: Record<Side, string> = {
  top: 'north',
  bottom: 'south',
  left: 'west',
  right: 'east',
};

/** Where each player is racing to, for labels like "racing south". */
export const GOAL_LABELS = ['south', 'north', 'east', 'west'] as const;

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

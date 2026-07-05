import { isGameOver, type GameState } from '../engine';

/**
 * Snapshot of an in-progress game, written to localStorage after every
 * action so a page refresh resumes the exact same game.
 */
export interface AutosaveSnapshot {
  version: 1;
  game: GameState;
  playerNames: string[];
  wallsPerPlayer: number;
  /** Seconds per turn; 0 means the timer is off. */
  timerSeconds: number;
  /** Epoch ms when the match began (for total duration). */
  startedAt: number;
  /** Time left on the current turn when saved; null when the timer is off. */
  turnMsRemaining: number | null;
  savedAt: number;
}

const KEY = 'blockade.autosave.v1';

export function saveAutosave(snapshot: AutosaveSnapshot): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot));
  } catch {
    // Storage full or unavailable (private mode) — the game just won't survive a refresh.
  }
}

export function loadAutosave(): AutosaveSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as AutosaveSnapshot;
    if (snap.version !== 1 || !snap.game) return null;
    // Snapshots from before ranked finishes lack the `finished` list.
    if (!Array.isArray(snap.game.finished)) {
      snap.game.finished = snap.game.winner === null ? [] : [snap.game.winner];
    }
    if (isGameOver(snap.game)) return null;
    return snap;
  } catch {
    return null;
  }
}

export function clearAutosave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Ignore: nothing to clear or storage unavailable.
  }
}

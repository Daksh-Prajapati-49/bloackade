import { create } from 'zustand';
import {
  DEFAULT_WALLS_PER_PLAYER,
  IllegalActionError,
  applyAction,
  createInitialState,
  isGameOver,
  type Cell,
  type GameState,
  type Rotation,
  type Vertex,
} from '../engine';
import {
  clearAutosave,
  loadAutosave,
  saveAutosave,
} from '../persistence/autosave';
import { saveMatch } from '../persistence/db';
import { DEFAULT_NAMES } from '../lib/players';

export type Screen = 'menu' | 'game' | 'history';

export interface WallDraft {
  anchor: Vertex;
  rotation: Rotation;
}

export interface NewGameOptions {
  /** One name per seat; its length sets the player count (2–4). */
  playerNames: string[];
  wallsPerPlayer: number;
  timerSeconds: number;
  boardSize: number;
}

interface GameStore {
  screen: Screen;
  game: GameState | null;
  playerNames: string[];
  wallsPerPlayer: number;
  /** Seconds per turn; 0 disables the timer. */
  timerSeconds: number;
  startedAt: number;
  /** Epoch ms when the game was won; null while in progress. */
  endedAt: number | null;
  /** Epoch ms when the current turn auto-skips; null when the timer is off. */
  turnDeadline: number | null;
  /** The wall being dragged over the board right now, if any. */
  wallDraft: WallDraft | null;
  /** Feedback line: why a placement was rejected, timeout notices, etc. */
  notice: string | null;

  setScreen: (screen: Screen) => void;
  newGame: (opts: NewGameOptions) => void;
  /** Restore the autosaved game, if any. Returns false when there is none. */
  resume: () => boolean;
  movePawn: (to: Cell) => void;
  setWallDraft: (anchor: Vertex, rotation: Rotation) => void;
  clearWallDraft: () => void;
  confirmWall: () => void;
  skipTurn: (notice?: string) => void;
  /** Called by the UI clock; auto-skips the turn once the deadline passes. */
  checkTimer: (now: number) => void;
  quitToMenu: () => void;
  dismissNotice: () => void;
}

function deadlineFor(timerSeconds: number): number | null {
  return timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null;
}

export const useGameStore = create<GameStore>((set, get) => {
  function persist(): void {
    const { game, playerNames, wallsPerPlayer, timerSeconds, startedAt, turnDeadline } = get();
    if (!game || isGameOver(game)) return;
    saveAutosave({
      version: 1,
      game,
      playerNames,
      wallsPerPlayer,
      timerSeconds,
      startedAt,
      turnMsRemaining:
        turnDeadline === null ? null : Math.max(0, turnDeadline - Date.now()),
      savedAt: Date.now(),
    });
  }

  /** Commit an engine transition: update state, autosave or archive the match. */
  function afterAction(next: GameState, notice: string | null = null): void {
    const { game: prev, playerNames, wallsPerPlayer, timerSeconds, startedAt } = get();
    if (isGameOver(next)) {
      const endedAt = Date.now();
      set({ game: next, wallDraft: null, notice, turnDeadline: null, endedAt });
      clearAutosave();
      void saveMatch({
        date: endedAt,
        winner: next.winner!,
        playerNames,
        moveCount: next.moves.length,
        durationMs: endedAt - startedAt,
        wallsPerPlayer,
        timerSeconds,
        boardSize: next.size,
        moves: next.moves,
      });
      return;
    }
    // Announce mid-race finishes (3-4 player games keep going).
    if (notice === null && prev && next.finished.length > prev.finished.length) {
      const justFinished = next.finished[next.finished.length - 1];
      const place = ['first', 'second', 'third'][next.finished.length - 1];
      notice = `${playerNames[justFinished]} finished ${place} — the race goes on!`;
    }
    set({
      game: next,
      wallDraft: null,
      notice,
      turnDeadline: deadlineFor(timerSeconds),
    });
    persist();
  }

  return {
    screen: 'menu',
    game: null,
    playerNames: [...DEFAULT_NAMES],
    wallsPerPlayer: DEFAULT_WALLS_PER_PLAYER,
    timerSeconds: 45,
    startedAt: 0,
    endedAt: null,
    turnDeadline: null,
    wallDraft: null,
    notice: null,

    setScreen: (screen) => set({ screen, notice: null }),

    newGame: (opts) => {
      set({
        game: createInitialState({
          wallsPerPlayer: opts.wallsPerPlayer,
          size: opts.boardSize,
          playerCount: opts.playerNames.length,
        }),
        playerNames: opts.playerNames,
        wallsPerPlayer: opts.wallsPerPlayer,
        timerSeconds: opts.timerSeconds,
        startedAt: Date.now(),
        endedAt: null,
        turnDeadline: deadlineFor(opts.timerSeconds),
        screen: 'game',
        wallDraft: null,
        notice: null,
      });
      persist();
    },

    resume: () => {
      const snap = loadAutosave();
      if (!snap) return false;
      set({
        game: snap.game,
        playerNames: snap.playerNames,
        wallsPerPlayer: snap.wallsPerPlayer,
        timerSeconds: snap.timerSeconds,
        // Shift startedAt so elapsed play time carries across the reload.
        startedAt: Date.now() - (snap.savedAt - snap.startedAt),
        endedAt: null,
        turnDeadline:
          snap.timerSeconds > 0 && snap.turnMsRemaining !== null
            ? Date.now() + snap.turnMsRemaining
            : null,
        screen: 'game',
        wallDraft: null,
        notice: null,
      });
      return true;
    },

    movePawn: (to) => {
      const { game } = get();
      if (!game) return;
      try {
        afterAction(applyAction(game, { type: 'move', to }));
      } catch (e) {
        set({
          notice:
            e instanceof IllegalActionError ? e.message : 'That move is not allowed.',
        });
      }
    },

    setWallDraft: (anchor, rotation) =>
      set({ wallDraft: { anchor, rotation }, notice: null }),

    clearWallDraft: () => set({ wallDraft: null }),

    confirmWall: () => {
      const { game, wallDraft } = get();
      if (!game || !wallDraft) return;
      try {
        afterAction(
          applyAction(game, {
            type: 'wall',
            anchor: wallDraft.anchor,
            rotation: wallDraft.rotation,
          }),
        );
      } catch (e) {
        // The drop failed: drop the draft but keep the reason visible.
        set({
          wallDraft: null,
          notice:
            e instanceof IllegalActionError
              ? e.message
              : 'That wall cannot be placed there.',
        });
      }
    },

    skipTurn: (notice) => {
      const { game } = get();
      if (!game || isGameOver(game)) return;
      afterAction(applyAction(game, { type: 'skip' }), notice ?? null);
    },

    checkTimer: (now) => {
      const { game, turnDeadline, playerNames } = get();
      if (!game || isGameOver(game)) return;
      if (turnDeadline === null || now < turnDeadline) return;
      get().skipTurn(
        `${playerNames[game.current]} ran out of time — turn skipped.`,
      );
    },

    quitToMenu: () => {
      persist();
      set({ screen: 'menu', wallDraft: null, notice: null });
    },

    dismissNotice: () => set({ notice: null }),
  };
});

import { useEffect, useState } from 'react';
import { DEFAULT_NAMES, GOAL_LABELS, PLAYER_COLORS } from '../lib/players';
import { loadAutosave, type AutosaveSnapshot } from '../persistence/autosave';
import { clearMatches } from '../persistence/db';
import { useGameStore } from '../store/gameStore';

const PLAYER_OPTIONS = [2, 3, 4];
const BOARD_OPTIONS = [9, 11, 13];
const WALL_OPTIONS = [4, 6, 8];
const TIMER_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 30, label: '30s' },
  { value: 45, label: '45s' },
  { value: 60, label: '60s' },
];

export function MenuScreen() {
  const newGame = useGameStore((s) => s.newGame);
  const resume = useGameStore((s) => s.resume);
  const setScreen = useGameStore((s) => s.setScreen);

  const [names, setNames] = useState<string[]>([...DEFAULT_NAMES]);
  const [playerCount, setPlayerCount] = useState(4);
  const [boardSize, setBoardSize] = useState(13);
  const [walls, setWalls] = useState(6);
  const [timer, setTimer] = useState(45);
  const [saved, setSaved] = useState<AutosaveSnapshot | null>(null);
  const [historyCleared, setHistoryCleared] = useState(false);

  useEffect(() => {
    setSaved(loadAutosave());
  }, []);

  function start() {
    newGame({
      playerNames: names
        .slice(0, playerCount)
        .map((n, i) => n.trim() || DEFAULT_NAMES[i]),
      wallsPerPlayer: walls,
      timerSeconds: timer,
      boardSize,
    });
  }

  async function handleClearHistory() {
    if (window.confirm('Delete all match history? This cannot be undone.')) {
      await clearMatches();
      setHistoryCleared(true);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-10">
      <header className="text-center">
        <h1 className="text-4xl font-black uppercase tracking-[0.3em] text-stone-100">
          Block<span className="text-amber-400">a</span>de
        </h1>
        <p className="mt-2 text-sm text-stone-400">
          Wall them in. Race them out. One device, up to four players.
        </p>
      </header>

      {saved && (
        <button
          className="mt-8 flex w-full items-center justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-left transition hover:bg-emerald-500/15"
          onClick={() => resume()}
        >
          <div>
            <p className="font-semibold text-emerald-300">Resume game</p>
            <p className="text-xs text-stone-400">
              {saved.game.moves.length} moves in · {saved.playerNames[saved.game.current]} to play
            </p>
          </div>
          <span className="text-xl text-emerald-300">›</span>
        </button>
      )}

      <section className="mt-8 rounded-2xl border border-stone-800 bg-stone-900/50 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-stone-500">
          New game
        </h2>

        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Players
          </p>
          <div className="mt-1.5 flex gap-1.5">
            {PLAYER_OPTIONS.map((n) => (
              <button
                key={n}
                className={`flex-1 rounded-lg border px-2 py-1.5 text-sm font-semibold transition ${
                  playerCount === n
                    ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                    : 'border-stone-700 text-stone-400 hover:bg-stone-800'
                }`}
                onClick={() => setPlayerCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {names.slice(0, playerCount).map((name, i) => (
            <label key={i} className="flex items-center gap-3">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ background: PLAYER_COLORS[i] }}
                aria-hidden
              />
              <input
                className="w-full rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-sm text-stone-100 outline-none transition focus:border-stone-500"
                value={name}
                maxLength={16}
                placeholder={DEFAULT_NAMES[i]}
                onChange={(e) =>
                  setNames(names.map((n, j) => (j === i ? e.target.value : n)))
                }
              />
              <span className="w-20 shrink-0 text-right text-[11px] text-stone-500">
                racing {GOAL_LABELS[i]}
              </span>
            </label>
          ))}
        </div>

        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Board
          </p>
          <div className="mt-1.5 flex gap-1.5">
            {BOARD_OPTIONS.map((b) => (
              <button
                key={b}
                className={`flex-1 rounded-lg border px-2 py-1.5 text-sm font-semibold transition ${
                  boardSize === b
                    ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                    : 'border-stone-700 text-stone-400 hover:bg-stone-800'
                }`}
                onClick={() => setBoardSize(b)}
              >
                {b}×{b}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Walls each
            </p>
            <div className="mt-1.5 flex gap-1.5">
              {WALL_OPTIONS.map((w) => (
                <button
                  key={w}
                  className={`flex-1 rounded-lg border px-2 py-1.5 text-sm font-semibold transition ${
                    walls === w
                      ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                      : 'border-stone-700 text-stone-400 hover:bg-stone-800'
                  }`}
                  onClick={() => setWalls(w)}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Turn timer
            </p>
            <div className="mt-1.5 flex gap-1.5">
              {TIMER_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  className={`flex-1 rounded-lg border px-1 py-1.5 text-sm font-semibold transition ${
                    timer === t.value
                      ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                      : 'border-stone-700 text-stone-400 hover:bg-stone-800'
                  }`}
                  onClick={() => setTimer(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          className="mt-5 w-full rounded-xl bg-amber-400 px-4 py-3 font-bold text-stone-950 transition hover:brightness-110"
          onClick={start}
        >
          Start game
        </button>
        {saved && (
          <p className="mt-2 text-center text-[11px] text-stone-500">
            Starting a new game replaces the saved one.
          </p>
        )}
      </section>

      <button
        className="mt-4 w-full rounded-2xl border border-stone-800 px-4 py-3 font-semibold text-stone-300 transition hover:bg-stone-900"
        onClick={() => setScreen('history')}
      >
        Match history
      </button>

      <section className="mt-6 border-t border-stone-800/70 pt-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-stone-600">
          Settings
        </h2>
        <button
          className="mt-2 text-sm text-stone-500 underline-offset-4 transition hover:text-red-400 hover:underline"
          onClick={handleClearHistory}
        >
          Clear match history
        </button>
        {historyCleared && (
          <p className="mt-1 text-xs text-stone-500">Match history cleared.</p>
        )}
      </section>

      <footer className="mt-auto pt-8 text-center text-[11px] text-stone-600">
        Reach the far edge before your rivals. Every wall you place must leave
        all four players a path home.
      </footer>
    </div>
  );
}

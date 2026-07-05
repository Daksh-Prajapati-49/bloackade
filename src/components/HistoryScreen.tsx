import { useEffect, useState } from 'react';
import { PLAYER_COLORS, formatDuration } from '../lib/players';
import { clearMatches, listMatches, type MatchRecord } from '../persistence/db';
import { useGameStore } from '../store/gameStore';

export function HistoryScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const [matches, setMatches] = useState<MatchRecord[] | null>(null);

  useEffect(() => {
    void listMatches().then(setMatches);
  }, []);

  async function handleClear() {
    if (window.confirm('Delete all match history? This cannot be undone.')) {
      await clearMatches();
      setMatches([]);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
      <header className="flex items-center justify-between">
        <button
          className="text-xs font-semibold uppercase tracking-[0.25em] text-stone-400 transition hover:text-stone-100"
          onClick={() => setScreen('menu')}
        >
          ‹ Menu
        </button>
        <h1 className="text-sm font-bold uppercase tracking-[0.3em] text-stone-300">
          Match history
        </h1>
        <span className="w-12" aria-hidden />
      </header>

      <div className="mt-6 flex flex-col gap-2">
        {matches === null ? (
          <p className="text-center text-sm text-stone-500">Loading…</p>
        ) : matches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-800 p-8 text-center">
            <p className="font-semibold text-stone-400">No finished games yet</p>
            <p className="mt-1 text-sm text-stone-600">
              Play a match to the end and it will show up here.
            </p>
          </div>
        ) : (
          matches.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-900/40 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full"
                  style={{ background: PLAYER_COLORS[m.winner] }}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-stone-100">
                    {m.playerNames[m.winner]} won
                  </p>
                  <p className="text-xs text-stone-500">
                    {new Date(m.date).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}{' '}
                    ·{' '}
                    {new Date(m.date).toLocaleTimeString(undefined, {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                    {m.boardSize ? ` · ${m.boardSize}×${m.boardSize}` : ''}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right font-mono text-xs tabular-nums text-stone-400">
                <p>{m.moveCount} moves</p>
                <p>{formatDuration(m.durationMs)}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {matches !== null && matches.length > 0 && (
        <button
          className="mt-6 text-center text-sm text-stone-500 underline-offset-4 transition hover:text-red-400 hover:underline"
          onClick={handleClear}
        >
          Clear match history
        </button>
      )}
    </div>
  );
}

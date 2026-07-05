import { isGameOver } from '../engine';
import { GOAL_LABELS, PLAYER_COLORS, formatDuration } from '../lib/players';
import { useGameStore } from '../store/gameStore';

const PLACE_LABELS = ['1st', '2nd', '3rd', '4th'];

export function WinOverlay() {
  const game = useGameStore((s) => s.game);
  const playerNames = useGameStore((s) => s.playerNames);
  const wallsPerPlayer = useGameStore((s) => s.wallsPerPlayer);
  const timerSeconds = useGameStore((s) => s.timerSeconds);
  const startedAt = useGameStore((s) => s.startedAt);
  const endedAt = useGameStore((s) => s.endedAt);
  const newGame = useGameStore((s) => s.newGame);
  const setScreen = useGameStore((s) => s.setScreen);

  if (!game || !isGameOver(game)) return null;

  const winner = game.winner!;
  const color = PLAYER_COLORS[winner];
  // Finishers in arrival order; whoever never made it home comes last.
  const standings = [
    ...game.finished,
    ...game.players.map((_, i) => i).filter((i) => !game.finished.includes(i)),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">
      <div
        className="w-full max-w-sm rounded-3xl border bg-stone-950 p-8 text-center shadow-2xl"
        style={{ borderColor: color + '66', boxShadow: `0 0 80px ${color}33` }}
      >
        <div
          className="mx-auto mb-4 h-14 w-14 rounded-full border-4"
          style={{ background: color, borderColor: color + '55' }}
          aria-hidden
        />
        <p className="text-xs uppercase tracking-[0.3em] text-stone-400">Winner</p>
        <h2 className="mt-1 text-3xl font-bold" style={{ color }}>
          {playerNames[winner]}
        </h2>
        <p className="mt-2 text-sm text-stone-400">
          Reached the {GOAL_LABELS[winner]} edge · {game.moves.length} moves ·{' '}
          {formatDuration((endedAt ?? Date.now()) - startedAt)}
        </p>

        {game.players.length > 2 && (
          <ol className="mt-5 flex flex-col gap-1.5 text-left">
            {standings.map((p, place) => (
              <li
                key={p}
                className="flex items-center gap-3 rounded-lg border border-stone-800/80 px-3 py-2"
              >
                <span className="w-8 font-mono text-xs tabular-nums text-stone-500">
                  {PLACE_LABELS[place]}
                </span>
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ background: PLAYER_COLORS[p] }}
                  aria-hidden
                />
                <span className="truncate text-sm font-semibold text-stone-100">
                  {playerNames[p]}
                </span>
                {!game.finished.includes(p) && (
                  <span className="ml-auto text-[11px] text-stone-600">
                    never made it home
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <button
            className="rounded-xl px-4 py-3 font-semibold text-stone-950 transition hover:brightness-110"
            style={{ background: color }}
            onClick={() =>
              newGame({
                playerNames: playerNames.slice(0, game.players.length),
                wallsPerPlayer,
                timerSeconds,
                boardSize: game.size,
              })
            }
          >
            Rematch
          </button>
          <button
            className="rounded-xl border border-stone-700 px-4 py-3 font-semibold text-stone-200 transition hover:bg-stone-800"
            onClick={() => setScreen('menu')}
          >
            Back to menu
          </button>
        </div>
      </div>
    </div>
  );
}

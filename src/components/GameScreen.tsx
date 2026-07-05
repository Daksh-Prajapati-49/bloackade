import { useMemo } from 'react';
import { getLegalMoves, isGameOver, validateWallPlacement } from '../engine';
import { GOAL_LABELS, PLAYER_COLORS } from '../lib/players';
import { useGameStore } from '../store/gameStore';
import { BoardCanvas } from './BoardCanvas';
import { TurnTimer } from './TurnTimer';
import { WinOverlay } from './WinOverlay';

export function GameScreen() {
  const game = useGameStore((s) => s.game);
  const playerNames = useGameStore((s) => s.playerNames);
  const wallDraft = useGameStore((s) => s.wallDraft);
  const notice = useGameStore((s) => s.notice);
  const skipTurn = useGameStore((s) => s.skipTurn);
  const quitToMenu = useGameStore((s) => s.quitToMenu);

  const draftCheck = useMemo(
    () =>
      game && wallDraft
        ? validateWallPlacement(game, wallDraft.anchor, wallDraft.rotation)
        : null,
    [game, wallDraft],
  );

  const stuck = useMemo(() => {
    if (!game || isGameOver(game)) return false;
    return (
      getLegalMoves(game).length === 0 &&
      game.players[game.current].wallsLeft === 0
    );
  }, [game]);

  if (!game) return null;

  const current = game.current;
  const color = PLAYER_COLORS[current];
  const wallsLeft = game.players[current].wallsLeft;
  const gameOver = isGameOver(game);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-3 pb-6 pt-3 sm:px-6">
      <header className="flex items-center justify-between py-2">
        <button
          className="text-xs font-semibold uppercase tracking-[0.25em] text-stone-400 transition hover:text-stone-100"
          onClick={quitToMenu}
        >
          ‹ Menu
        </button>
        <span className="select-none text-sm font-bold uppercase tracking-[0.35em] text-stone-500">
          Blockade
        </span>
        <TurnTimer />
      </header>

      {/* Turn banner: the chrome belongs to whoever holds the device. */}
      <div
        className="mt-1 flex items-center justify-between rounded-2xl border px-4 py-3"
        style={{
          borderColor: color + '55',
          background: `linear-gradient(90deg, ${color}1e, transparent 65%)`,
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="h-4 w-4 rounded-full"
            style={{ background: color, boxShadow: `0 0 12px ${color}aa` }}
            aria-hidden
          />
          <div>
            <p className="font-semibold leading-tight" style={{ color }}>
              {gameOver ? `${playerNames[game.winner!]} wins` : `${playerNames[current]}'s turn`}
            </p>
            <p className="text-xs text-stone-400">
              {gameOver
                ? 'The race is over.'
                : wallDraft
                  ? 'Drop the wall to place it.'
                  : `Racing ${GOAL_LABELS[current]} · tap a square or drag a wall`}
            </p>
          </div>
        </div>
        {!gameOver && (
          <span className="font-mono text-xs tabular-nums text-stone-400">
            {wallsLeft} wall{wallsLeft === 1 ? '' : 's'} left
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col items-center gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="w-full max-w-[min(94vw,62dvh)] lg:max-w-[640px]">
          <BoardCanvas />

          {stuck && (
            <div className="mt-3 flex justify-center">
              <button
                className="rounded-xl border border-stone-700 px-5 py-3 text-sm font-semibold text-stone-200 transition hover:bg-stone-800"
                onClick={() => skipTurn()}
              >
                No moves — skip turn
              </button>
            </div>
          )}

          {/* Feedback: live drag validity, rejection reasons, timeouts. */}
          <p
            className="mt-2 min-h-5 text-center text-sm text-amber-300/90"
            aria-live="polite"
          >
            {notice ??
              (wallDraft && draftCheck && !draftCheck.ok ? draftCheck.reason : '')}
          </p>
        </div>

        {/* Player roster */}
        <div className="grid w-full max-w-[min(94vw,62dvh)] grid-cols-2 gap-2 lg:max-w-none lg:flex-1 lg:grid-cols-1">
          {game.players.map((p, i) => {
            const active = !gameOver && i === current;
            const pc = PLAYER_COLORS[i];
            const place = game.finished.indexOf(i);
            return (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl border px-3 py-2.5 transition"
                style={{
                  borderColor: active ? pc + '77' : '#292524',
                  background: active ? pc + '14' : 'transparent',
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: pc }}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-100">
                      {playerNames[i]}
                      {place >= 0 && ` ${['🥇', '🥈', '🥉'][place]}`}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {place >= 0 ? 'home!' : `racing ${GOAL_LABELS[i]}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5" aria-label={`${p.wallsLeft} walls left`}>
                  {Array.from({ length: p.wallsLeft }, (_, w) => (
                    <span
                      key={w}
                      className="h-3.5 w-1 rounded-sm"
                      style={{ background: pc + 'bb' }}
                    />
                  ))}
                  {p.wallsLeft === 0 && (
                    <span className="text-[11px] text-stone-600">no walls</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <WinOverlay />
    </div>
  );
}

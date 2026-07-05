import { useEffect, useState } from 'react';
import { isGameOver } from '../engine';
import { PLAYER_COLORS } from '../lib/players';
import { useGameStore } from '../store/gameStore';

/** Countdown chip for the current turn; drives the auto-skip check. */
export function TurnTimer() {
  const game = useGameStore((s) => s.game);
  const turnDeadline = useGameStore((s) => s.turnDeadline);
  const timerSeconds = useGameStore((s) => s.timerSeconds);
  const checkTimer = useGameStore((s) => s.checkTimer);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (turnDeadline === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      checkTimer(t);
    }, 200);
    return () => clearInterval(id);
  }, [turnDeadline, checkTimer]);

  if (!game || isGameOver(game) || turnDeadline === null || timerSeconds <= 0) {
    return null;
  }

  const remaining = Math.max(0, turnDeadline - now);
  const seconds = Math.ceil(remaining / 1000);
  const fraction = Math.min(1, remaining / (timerSeconds * 1000));
  const color = PLAYER_COLORS[game.current];
  const urgent = seconds <= 10;

  return (
    <div className="flex items-center gap-2" role="timer" aria-label={`${seconds} seconds left`}>
      <div className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-200 ease-linear"
          style={{ width: `${fraction * 100}%`, background: color }}
        />
      </div>
      <span
        className={`font-mono text-sm tabular-nums ${urgent ? 'animate-pulse' : ''}`}
        style={{ color: urgent ? '#f87171' : color }}
      >
        0:{String(seconds).padStart(2, '0')}
      </span>
    </div>
  );
}

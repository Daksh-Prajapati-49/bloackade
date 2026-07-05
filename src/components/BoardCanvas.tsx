import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getLegalMoves,
  goalSide,
  isGameOver,
  validateWallPlacement,
  wallSegments,
  type Cell,
  type GameState,
  type Rotation,
  type Vertex,
} from '../engine';
import { PLAYER_COLORS } from '../lib/players';
import { useGameStore, type WallDraft } from '../store/gameStore';

const PAGE_BG = '#0c0a09';
const BOARD_BG = '#1c1917';
const GRID_LINE = '#2b2521';
const EDGE_LINE = '#3b342e';
const INVALID = '#ef4444';

function boardMetrics(box: number, size: number) {
  const pad = Math.max(10, box * 0.04);
  return { pad, cell: (box - pad * 2) / size };
}

function draw(
  canvas: HTMLCanvasElement,
  box: number,
  game: GameState,
  wallDraft: WallDraft | null,
  hideMoves: boolean,
  legalMoves: Cell[],
  draftValid: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(box * dpr);
  canvas.height = Math.round(box * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const size = game.size;
  const over = isGameOver(game);
  const { pad, cell } = boardMetrics(box, size);
  const px = (n: number) => pad + n * cell;

  ctx.clearRect(0, 0, box, box);

  // Board surface.
  ctx.fillStyle = BOARD_BG;
  ctx.beginPath();
  ctx.roundRect(pad - cell * 0.18, pad - cell * 0.18, box - 2 * (pad - cell * 0.18), box - 2 * (pad - cell * 0.18), cell * 0.35);
  ctx.fill();

  // Goal strips: each edge glows with the color of the player racing toward it.
  for (let p = 0; p < game.players.length; p++) {
    const side = goalSide(p);
    const color = PLAYER_COLORS[p];
    const depth = cell * 1.0;
    let grad: CanvasGradient;
    if (side === 'top') grad = ctx.createLinearGradient(0, px(0), 0, px(0) + depth);
    else if (side === 'bottom') grad = ctx.createLinearGradient(0, px(size), 0, px(size) - depth);
    else if (side === 'left') grad = ctx.createLinearGradient(px(0), 0, px(0) + depth, 0);
    else grad = ctx.createLinearGradient(px(size), 0, px(size) - depth, 0);
    grad.addColorStop(0, color + '30');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    if (side === 'top') ctx.fillRect(px(0), px(0), size * cell, depth);
    else if (side === 'bottom') ctx.fillRect(px(0), px(size) - depth, size * cell, depth);
    else if (side === 'left') ctx.fillRect(px(0), px(0), depth, size * cell);
    else ctx.fillRect(px(size) - depth, px(0), depth, size * cell);
  }

  // Grid.
  ctx.strokeStyle = GRID_LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < size; i++) {
    ctx.moveTo(px(i), px(0));
    ctx.lineTo(px(i), px(size));
    ctx.moveTo(px(0), px(i));
    ctx.lineTo(px(size), px(i));
  }
  ctx.stroke();
  ctx.strokeStyle = EDGE_LINE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px(0), px(0), size * cell, size * cell);

  // Legal-move highlights for the current player (hidden while dragging a wall).
  if (!hideMoves && !over) {
    const color = PLAYER_COLORS[game.current];
    for (const m of legalMoves) {
      const inset = cell * 0.16;
      ctx.fillStyle = color + '24';
      ctx.beginPath();
      ctx.roundRect(px(m.c) + inset, px(m.r) + inset, cell - 2 * inset, cell - 2 * inset, cell * 0.16);
      ctx.fill();
      ctx.fillStyle = color + 'cc';
      ctx.beginPath();
      ctx.arc(px(m.c) + cell / 2, px(m.r) + cell / 2, cell * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Placed walls, colored by owner. Two passes: dark base, then the lacquer.
  const wallWidth = cell * 0.22;
  const drawSegment = (
    kind: 'h' | 'v',
    r: number,
    c: number,
    color: string,
    alpha = 1,
  ) => {
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    // h(r,c) lies along y = r+1 from x=c to c+1; v(r,c) along x = c+1 from y=r to r+1.
    const [x1, y1, x2, y2] =
      kind === 'h'
        ? [px(c), px(r + 1), px(c + 1), px(r + 1)]
        : [px(c + 1), px(r), px(c + 1), px(r + 1)];
    ctx.strokeStyle = PAGE_BG;
    ctx.lineWidth = wallWidth + 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = wallWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  for (const [key, owner] of Object.entries(game.hWalls)) {
    const [r, c] = key.split(',').map(Number);
    drawSegment('h', r, c, PLAYER_COLORS[owner]);
  }
  for (const [key, owner] of Object.entries(game.vWalls)) {
    const [r, c] = key.split(',').map(Number);
    drawSegment('v', r, c, PLAYER_COLORS[owner]);
  }

  // Preview of the wall being dragged.
  if (wallDraft && !over) {
    const color = draftValid ? PLAYER_COLORS[game.current] : INVALID;
    const segs = wallSegments(wallDraft.anchor, wallDraft.rotation);
    for (const s of segs.h) drawSegment('h', s.r, s.c, color, 0.65);
    for (const s of segs.v) drawSegment('v', s.r, s.c, color, 0.65);
    // Grip dot at the wall's center vertex.
    ctx.fillStyle = color;
    ctx.strokeStyle = PAGE_BG;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px(wallDraft.anchor.vc), px(wallDraft.anchor.vr), cell * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Pawns. Finished pawns stay visible on their goal edge, but dimmed.
  for (let p = 0; p < game.players.length; p++) {
    const { pos } = game.players[p];
    const cx = px(pos.c) + cell / 2;
    const cy = px(pos.r) + cell / 2;
    const isActive = !over && p === game.current;
    const isWinner = game.winner === p;
    if (game.finished.includes(p) && !isWinner) ctx.globalAlpha = 0.55;
    if (isActive || isWinner) {
      ctx.strokeStyle = PLAYER_COLORS[p] + (isWinner ? 'ff' : 'aa');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.43, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = PLAYER_COLORS[p];
    ctx.strokeStyle = PAGE_BG;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // A small matte core gives the pawn a "piece" feel.
    ctx.fillStyle = PAGE_BG + '55';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function BoardCanvas() {
  const game = useGameStore((s) => s.game);
  const wallDraft = useGameStore((s) => s.wallDraft);
  const movePawn = useGameStore((s) => s.movePawn);
  const setWallDraft = useGameStore((s) => s.setWallDraft);
  const clearWallDraft = useGameStore((s) => s.clearWallDraft);
  const confirmWall = useGameStore((s) => s.confirmWall);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState(0);
  /** Orientation of the tray piece being dragged, if a drag is underway. */
  const [dragging, setDragging] = useState<Rotation | null>(null);

  const legalMoves = useMemo(
    () => (game && !isGameOver(game) ? getLegalMoves(game) : []),
    [game],
  );
  const draftValid = useMemo(
    () =>
      game && wallDraft
        ? validateWallPlacement(game, wallDraft.anchor, wallDraft.rotation).ok
        : false,
    [game, wallDraft],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setBox(Math.floor(el.getBoundingClientRect().width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !game || box === 0) return;
    canvas.style.width = `${box}px`;
    canvas.style.height = `${box}px`;
    draw(
      canvas,
      box,
      game,
      wallDraft,
      dragging !== null || wallDraft !== null,
      legalMoves,
      draftValid,
    );
  }, [game, wallDraft, dragging, legalMoves, draftValid, box]);

  /** Snap a pointer position to the nearest interior grid vertex, or null when off the board. */
  function vertexAt(clientX: number, clientY: number): Vertex | null {
    const canvas = canvasRef.current;
    if (!canvas || !game || box === 0) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > box || y > box) return null;
    const { pad, cell } = boardMetrics(box, game.size);
    const clamp = (n: number) =>
      Math.min(game!.size - 1, Math.max(1, Math.round(n)));
    return { vr: clamp((y - pad) / cell), vc: clamp((x - pad) / cell) };
  }

  function handleBoardPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!game || isGameOver(game) || box === 0 || dragging !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { pad, cell } = boardMetrics(box, game.size);
    const to = {
      r: Math.floor((e.clientY - rect.top - pad) / cell),
      c: Math.floor((e.clientX - rect.left - pad) / cell),
    };
    if (legalMoves.some((m) => m.r === to.r && m.c === to.c)) {
      movePawn(to);
    }
  }

  const startDrag =
    (rotation: Rotation) => (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!game || isGameOver(game)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(rotation);
      const v = vertexAt(e.clientX, e.clientY);
      if (v) setWallDraft(v, rotation);
    };

  function handleDragMove(e: React.PointerEvent<HTMLButtonElement>) {
    if (dragging === null) return;
    const v = vertexAt(e.clientX, e.clientY);
    if (v) setWallDraft(v, dragging);
    else clearWallDraft();
  }

  function handleDragEnd() {
    if (dragging === null) return;
    setDragging(null);
    // Dropped on the board: place it (the engine gives the reason if not).
    if (useGameStore.getState().wallDraft) confirmWall();
    else clearWallDraft();
  }

  function handleDragCancel() {
    if (dragging === null) return;
    setDragging(null);
    clearWallDraft();
  }

  if (!game) return null;

  const over = isGameOver(game);
  const color = PLAYER_COLORS[game.current];
  const wallsLeft = game.players[game.current].wallsLeft;
  const canDrag = !over && wallsLeft > 0;

  const chipClass = (rotation: Rotation) =>
    `flex h-14 w-14 touch-none select-none items-center justify-center rounded-xl border transition ${
      dragging === rotation
        ? 'border-transparent bg-stone-800'
        : 'border-stone-700 bg-stone-900/60 hover:bg-stone-800'
    } disabled:cursor-not-allowed disabled:opacity-30`;

  return (
    <div ref={containerRef} className="w-full">
      <canvas
        ref={canvasRef}
        onPointerDown={handleBoardPointerDown}
        className="block touch-none select-none rounded-2xl"
        aria-label="Game board"
      />
      {!over && (
        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="text-xs text-stone-500">
            {canDrag ? 'Drag a wall onto the board' : 'No walls left'}
          </span>
          <button
            className={chipClass(0)}
            style={dragging === 0 ? { boxShadow: `0 0 0 2px ${color}` } : undefined}
            disabled={!canDrag}
            onPointerDown={startDrag(0)}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragCancel}
            aria-label="Drag to place a horizontal wall"
          >
            <span
              className="block h-1.5 w-9 rounded-full"
              style={{ background: canDrag ? color : '#57534e' }}
              aria-hidden
            />
          </button>
          <button
            className={chipClass(1)}
            style={dragging === 1 ? { boxShadow: `0 0 0 2px ${color}` } : undefined}
            disabled={!canDrag}
            onPointerDown={startDrag(1)}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragCancel}
            aria-label="Drag to place a vertical wall"
          >
            <span
              className="block h-9 w-1.5 rounded-full"
              style={{ background: canDrag ? color : '#57534e' }}
              aria-hidden
            />
          </button>
        </div>
      )}
    </div>
  );
}

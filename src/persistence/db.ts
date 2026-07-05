import Dexie, { type EntityTable } from 'dexie';
import type { Move } from '../engine';

/**
 * Summary of a completed match, kept in IndexedDB for the history screen.
 * The full move list is stored too so finished games can be replayed later.
 */
export interface MatchRecord {
  id: number;
  date: number;
  winner: number;
  playerNames: string[];
  moveCount: number;
  durationMs: number;
  wallsPerPlayer: number;
  timerSeconds: number;
  /** Board side length; absent on records from before it was configurable. */
  boardSize?: number;
  moves: Move[];
}

const db = new Dexie('blockade') as Dexie & {
  matches: EntityTable<MatchRecord, 'id'>;
};

db.version(1).stores({
  matches: '++id, date',
});

export async function saveMatch(record: Omit<MatchRecord, 'id'>): Promise<void> {
  await db.matches.add(record as MatchRecord);
}

export async function listMatches(): Promise<MatchRecord[]> {
  return db.matches.orderBy('date').reverse().toArray();
}

export async function clearMatches(): Promise<void> {
  await db.matches.clear();
}

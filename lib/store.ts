import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cardsLeft, createGame, publicCards } from './game.ts';
import type { Card, Game, PublicCard, Team } from './game.ts';

export interface Room {
  /** Known only to the TV: allows making moves. */
  id: string;
  /** Goes into the captains' links: allows seeing the colors. */
  key: string;
  version: number;
  usedWords: string[];
  game: Game;
  updatedAt: number;
  captainSeenAt: Record<Team, number>;
}

interface BaseView {
  version: number;
  turn: Team;
  winner: Team | null;
  left: Record<Team, number>;
}

export interface TvView extends BaseView {
  id: string;
  key: string;
  cards: PublicCard[];
  captains: Record<Team, boolean>;
}

export interface CaptainView extends BaseView {
  cards: Card[];
}

const FILE = path.join(process.cwd(), 'data', 'rooms.json');
const MAX_ROOMS = 200;
const CAPTAIN_ONLINE_MS = 8000;
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

// Next.js bundles every API route separately, so the shared state has to live on globalThis.
const shared = globalThis as typeof globalThis & { codenamesRooms?: Map<string, Room> };

function load(): Map<string, Room> {
  try {
    const saved: Room[] = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return new Map(saved.map((room) => [room.id, room]));
  } catch {
    return new Map();
  }
}

function rooms(): Map<string, Room> {
  if (!shared.codenamesRooms) shared.codenamesRooms = load();
  return shared.codenamesRooms;
}

/** Keeps games alive across restarts. The game still works if the disk is read-only. */
function save(): void {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(Array.from(rooms().values())));
    fs.renameSync(`${FILE}.tmp`, FILE);
  } catch (error) {
    console.error('Could not save rooms:', error);
  }
}

function randomCode(length: number): string {
  let code = '';
  while (code.length < length) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

export function createRoom(): Room {
  const all = rooms();
  if (all.size >= MAX_ROOMS) {
    const oldest = Array.from(all.values()).sort((a, b) => a.updatedAt - b.updatedAt)[0];
    all.delete(oldest.id);
  }
  const game = createGame();
  const room: Room = {
    id: randomCode(20),
    key: randomCode(8),
    version: 1,
    usedWords: game.cards.map((card) => card.word),
    game,
    updatedAt: Date.now(),
    captainSeenAt: { red: 0, blue: 0 },
  };
  all.set(room.id, room);
  save();
  return room;
}

export function findRoom(id: string): Room | undefined {
  return rooms().get(id);
}

export function findRoomByKey(key: string): Room | undefined {
  return Array.from(rooms().values()).find((room) => room.key === key);
}

/** Call after every change of `room.game`. */
export function commit(room: Room): void {
  room.version++;
  room.updatedAt = Date.now();
  save();
}

/** Starts the next game in the same room, so the captains' links keep working. */
export function restart(room: Room): void {
  room.game = createGame(room.usedWords);
  const words = room.game.cards.map((card) => card.word);
  const repeated = words.some((word) => room.usedWords.includes(word));
  room.usedWords = repeated ? words : room.usedWords.concat(words);
  commit(room);
}

function baseView(room: Room): BaseView {
  const { game, version } = room;
  return {
    version,
    turn: game.turn,
    winner: game.winner,
    left: { red: cardsLeft(game, 'red'), blue: cardsLeft(game, 'blue') },
  };
}

export function tvView(room: Room): TvView {
  const online = (team: Team) => Date.now() - room.captainSeenAt[team] < CAPTAIN_ONLINE_MS;
  return {
    ...baseView(room),
    id: room.id,
    key: room.key,
    cards: publicCards(room.game),
    captains: { red: online('red'), blue: online('blue') },
  };
}

export function captainView(room: Room): CaptainView {
  return { ...baseView(room), cards: room.game.cards };
}

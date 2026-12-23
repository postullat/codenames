import { randomInt } from 'node:crypto';
import { WORDS } from './words.ts';

export type Team = 'red' | 'blue';
export type Color = Team | 'neutral' | 'assassin';

export interface Card {
  word: string;
  color: Color;
  revealed: boolean;
}

export interface Game {
  cards: Card[];
  turn: Team;
  winner: Team | null;
}

/** A card as the TV sees it: `color` is null until the card may be shown. */
export interface PublicCard {
  word: string;
  color: Color | null;
  revealed: boolean;
}

export const BOARD_SIZE = 25;

export function otherTeam(team: Team): Team {
  return team === 'red' ? 'blue' : 'red';
}

function shuffle<T>(items: T[]): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Deals a new board, avoiding `usedWords` while enough fresh words remain. */
export function createGame(usedWords: string[] = []): Game {
  const used = new Set(usedWords);
  const fresh = WORDS.filter((word) => !used.has(word));
  const words = shuffle(fresh.length >= BOARD_SIZE ? fresh : WORDS).slice(0, BOARD_SIZE);

  const first: Team = randomInt(2) === 0 ? 'red' : 'blue';
  const colors = shuffle<Color>([
    ...Array<Color>(9).fill(first),
    ...Array<Color>(8).fill(otherTeam(first)),
    ...Array<Color>(7).fill('neutral'),
    'assassin',
  ]);

  return {
    cards: words.map((word, i) => ({ word, color: colors[i], revealed: false })),
    turn: first,
    winner: null,
  };
}

export function cardsLeft(game: Game, team: Team): number {
  return game.cards.filter((card) => card.color === team && !card.revealed).length;
}

/** Opens a card. Returns false when the move is not possible. */
export function reveal(game: Game, index: number): boolean {
  const card = game.cards[index];
  if (!card || card.revealed || game.winner) return false;

  card.revealed = true;

  if (card.color === 'assassin') {
    game.winner = otherTeam(game.turn);
  } else if (cardsLeft(game, 'red') === 0) {
    game.winner = 'red';
  } else if (cardsLeft(game, 'blue') === 0) {
    game.winner = 'blue';
  } else if (card.color !== game.turn) {
    game.turn = otherTeam(game.turn);
  }
  return true;
}

export function endTurn(game: Game): boolean {
  if (game.winner) return false;
  game.turn = otherTeam(game.turn);
  return true;
}

/** Strips the colors that players must not see yet. */
export function publicCards(game: Game): PublicCard[] {
  return game.cards.map(({ word, color, revealed }) => ({
    word,
    color: revealed || game.winner ? color : null,
    revealed,
  }));
}

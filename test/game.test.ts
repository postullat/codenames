import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsLeft, createGame, endTurn, otherTeam, publicCards, reveal } from '../lib/game.ts';
import type { Color, Game } from '../lib/game.ts';
import { WORDS } from '../lib/words.ts';

function closedCard(game: Game, color: Color): number {
  return game.cards.findIndex((card) => card.color === color && !card.revealed);
}

test('word list is clean', () => {
  const duplicates = WORDS.filter((word, i) => WORDS.indexOf(word) !== i);
  assert.deepEqual(duplicates, []);
  assert.deepEqual(WORDS.filter((word) => !/^[абвгґдеєжзиіїйклмнопрстуфхцчшщьюя']+$/.test(word)), []);
  assert.deepEqual(WORDS.filter((word) => word.length > 12), []);
  assert.ok(WORDS.length >= 400, `only ${WORDS.length} words`);
});

test('deals 25 unique words as 9/8/7/1, the bigger team starts', () => {
  const game = createGame();
  assert.equal(new Set(game.cards.map((card) => card.word)).size, 25);
  assert.equal(cardsLeft(game, game.turn), 9);
  assert.equal(cardsLeft(game, otherTeam(game.turn)), 8);
  assert.equal(game.cards.filter((card) => card.color === 'neutral').length, 7);
  assert.equal(game.cards.filter((card) => card.color === 'assassin').length, 1);
});

test('avoids words from previous games', () => {
  const used = WORDS.slice(0, WORDS.length - 25);
  const game = createGame(used);
  assert.ok(game.cards.every((card) => !used.includes(card.word)));
});

test('a right guess keeps the turn, a wrong one passes it', () => {
  const game = createGame();
  const first = game.turn;
  reveal(game, closedCard(game, first));
  assert.equal(game.turn, first);
  reveal(game, closedCard(game, 'neutral'));
  assert.equal(game.turn, otherTeam(first));
  reveal(game, closedCard(game, first));
  assert.equal(game.turn, first);
});

test('the assassin loses the game', () => {
  const game = createGame();
  const first = game.turn;
  reveal(game, closedCard(game, 'assassin'));
  assert.equal(game.winner, otherTeam(first));
  assert.equal(reveal(game, closedCard(game, first)), false);
  assert.equal(endTurn(game), false);
});

test('opening all words of a team wins, even when the opponent opens the last one', () => {
  const game = createGame();
  const first = game.turn;
  while (cardsLeft(game, first) > 1) reveal(game, closedCard(game, first));
  endTurn(game);
  reveal(game, closedCard(game, first));
  assert.equal(game.winner, first);
});

test('the TV never receives hidden colors', () => {
  const game = createGame();
  reveal(game, closedCard(game, game.turn));
  const visible = publicCards(game).filter((card) => card.color !== null);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].revealed, true);
});

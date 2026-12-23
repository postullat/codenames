import assert from 'node:assert/strict';
import { test } from 'node:test';
import { soundFor } from '../lib/sounds.ts';

test('every kind of card has its own sound', () => {
  assert.equal(soundFor('red', 'red', null), 'right');
  assert.equal(soundFor('blue', 'blue', null), 'right');
  assert.equal(soundFor('blue', 'red', null), 'opponent');
  assert.equal(soundFor('red', 'blue', null), 'opponent');
  assert.equal(soundFor('neutral', 'red', null), 'neutral');
  assert.equal(soundFor('assassin', 'blue', null), 'assassin');
});

test('the last word plays the victory sound, the assassin keeps its own', () => {
  assert.equal(soundFor('red', 'red', 'red'), 'win');
  assert.equal(soundFor('blue', 'red', 'blue'), 'win');
  assert.equal(soundFor('assassin', 'red', 'blue'), 'assassin');
});

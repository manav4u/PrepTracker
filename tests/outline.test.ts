import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveOutline } from '../lib/outline.ts';

// The contract in lib/outline.ts: split at semicolons, line breaks and sentence ends, never add, drop or
// reorder a word, and never split on a comma. Saved ticks store these exact lines, so these cases are the
// migration boundary as much as they are tests.

const join = (text: string) => deriveOutline(text).join(' ');

test('splits a paragraph at semicolons and keeps every word', () => {
  const text = 'Meaning and scope of accounting; accounting concepts and conventions; preparation of final accounts';
  assert.deepEqual(deriveOutline(text), [
    'Meaning and scope of accounting',
    'accounting concepts and conventions',
    'preparation of final accounts',
  ]);
  assert.equal(join(text), text.replace(/;\s*/g, ' '));
});

test('splits at line breaks and trims the blank space around them', () => {
  assert.deepEqual(deriveOutline('First line\n  Second line  \n\nThird line'), ['First line', 'Second line', 'Third line']);
});

test('splits at a sentence end followed by a capital letter', () => {
  assert.deepEqual(deriveOutline('The water cycle moves water. Evaporation comes first.'), [
    'The water cycle moves water.',
    'Evaporation comes first.',
  ]);
});

test('never splits on a comma', () => {
  const text = 'Costs, revenues, profits and losses, all of them, are recorded.';
  assert.deepEqual(deriveOutline(text), [text]);
});

test('a lower-case word after the full stop does not start a new line', () => {
  assert.deepEqual(deriveOutline('See Fig. 4 for the layout.'), ['See Fig. 4 for the layout.']);
});

test('abbreviations do not end a sentence', () => {
  assert.deepEqual(deriveOutline('Compare A vs. B in the table. Then note the result.'), [
    'Compare A vs. B in the table.',
    'Then note the result.',
  ]);
  assert.deepEqual(deriveOutline('See e.g. the text. Next one.'), ['See e.g. the text.', 'Next one.']);
  assert.deepEqual(deriveOutline('That is i.e. the same thing. Fine.'), ['That is i.e. the same thing.', 'Fine.']);
  assert.deepEqual(deriveOutline('Written by Rao et al. In 1999.'), ['Written by Rao et al. In 1999.']);
});

test('initials in a name do not end a sentence', () => {
  assert.deepEqual(deriveOutline('M. K. Gandhi led the movement. It changed history.'), [
    'M. K. Gandhi led the movement.',
    'It changed history.',
  ]);
});

test('an acronym at the end of a sentence still ends the sentence', () => {
  // The guard for the first attempt at the initials fix: a single capital letter is only an initial
  // when it stands alone. "A.M." is an acronym, so the sentence after it starts a new line.
  assert.deepEqual(deriveOutline('Properties of A.M. Median and mode come next.'), [
    'Properties of A.M.',
    'Median and mode come next.',
  ]);
  assert.deepEqual(deriveOutline('Scale and R.F. The next topic is chain surveying.'), [
    'Scale and R.F.',
    'The next topic is chain surveying.',
  ]);
});

test('a decimal number is not a sentence end', () => {
  assert.deepEqual(deriveOutline('It carries 3.5 marks. Answer both parts.'), ['It carries 3.5 marks.', 'Answer both parts.']);
});

test('an empty paragraph has no lines', () => {
  assert.deepEqual(deriveOutline(''), []);
  assert.deepEqual(deriveOutline('   \n  '), []);
});

test('no word is added, dropped or reordered', () => {
  // Semicolons and line breaks are separators, so they are the only characters a split removes.
  const text = 'Unit one covers M. K. Gandhi and the movement. Unit two covers e.g. the salt march. Both matter.';
  const words = (s: string) => s.split(/\s+/).filter(Boolean);
  assert.deepEqual(words(deriveOutline(text).join(' ')), words(text));
  assert.equal(deriveOutline(text).join(' '), text);
});

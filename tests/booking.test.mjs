import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMessage, dateProblem, whatsappHref } from '../src/lib/booking.js';

const today = '2026-12-27';

test('refuses a Monday and says why', () => {
  assert.match(dateProblem('2027-01-04', today), /closed on Mondays/);
});

test('refuses a past date and says why', () => {
  assert.match(dateProblem('2026-12-26', today), /already passed/);
});

test('accepts today, an open day and no date at all', () => {
  assert.equal(dateProblem(today, today), null);
  assert.equal(dateProblem('2027-01-05', today), null);
  assert.equal(dateProblem('', today), null);
});

test('message carries every answer and leaves out what was not filled in', () => {
  const full = buildMessage({
    name: 'Asha', forWhom: 'My child', reason: 'Tooth pain', date: '2027-01-05', time: 'Evening', note: 'Nervous',
  });
  assert.match(full, /Asha/);
  assert.match(full, /My child/);
  assert.match(full, /Tooth pain/);
  assert.match(full, /Tuesday, 5 January 2027/);
  assert.match(full, /Evening/);
  assert.match(full, /Nervous/);
  const short = buildMessage({ name: 'Asha', forWhom: 'Myself', reason: 'Check-up', date: '', time: '', note: '' });
  assert.doesNotMatch(short, /Preferred|Note|undefined/);
});

test('special characters, new lines and Hindi survive the WhatsApp link', () => {
  const message = 'A & B #2 = 100%?\nदाँत में दर्द';
  const link = new URL(whatsappHref('918860133673', message));
  assert.equal(link.origin + link.pathname, 'https://wa.me/918860133673');
  assert.equal(link.searchParams.get('text'), message);
  assert.equal([...link.searchParams.keys()].length, 1);
});

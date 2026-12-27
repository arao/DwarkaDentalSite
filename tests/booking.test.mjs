import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildMessage, dateProblem, hoursOn, timeProblem, whatsappHref } from '../src/lib/booking.js';

const today = '2026-12-27';

const { hours } = JSON.parse(readFileSync(new URL('../src/data/clinic.json', import.meta.url), 'utf8'));
const monday = '2027-01-04';

test('accepts a Monday evening but not a Monday morning', () => {
  assert.equal(dateProblem(monday, today), null);
  assert.equal(timeProblem(monday, 'Afternoon or evening', hours), null);
  assert.match(timeProblem(monday, 'Morning', hours), /Monday.*5\sPM to 8\sPM/);
});

test('accepts mornings on other days, and a time without a day', () => {
  for (const day of ['2027-01-03', '2027-01-05', '2027-01-09', '']) assert.equal(timeProblem(day, 'Morning', hours), null, day);
});

test('knows the hours of every day of the week', () => {
  const week = ['2027-01-03', monday, '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09'];
  const weekday = '10 AM to 2 PM and 4:30 PM to 8:30 PM';
  assert.deepEqual(week.map((day) => hoursOn(day, hours).replace(/\s/g, ' ')), ['10 AM to 6 PM', '5 PM to 8 PM', ...Array(5).fill(weekday)]);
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

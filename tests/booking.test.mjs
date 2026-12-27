import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildMessage, dateProblem, hoursOn, timeProblem, whatsappHref } from '../src/lib/booking.js';

const today = '2026-12-27';
const at = (time) => ({ date: today, time });
const now = at('09:00');

const { hours } = JSON.parse(readFileSync(new URL('../src/data/clinic.json', import.meta.url), 'utf8'));
const monday = '2027-01-04';

test('accepts a Monday evening but not a Monday morning', () => {
  assert.equal(dateProblem(monday, now, hours), null);
  assert.equal(timeProblem(monday, 'Afternoon or evening', now, hours), null);
  assert.match(timeProblem(monday, 'Morning', now, hours), /Monday.*5\sPM to 8\sPM/);
});

test('accepts mornings on other days, and a time without a day', () => {
  for (const day of ['2027-01-03', '2027-01-05', '2027-01-09', '']) assert.equal(timeProblem(day, 'Morning', now, hours), null, day);
});

test('knows the hours of every day of the week', () => {
  const week = ['2027-01-03', monday, '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09'];
  const weekday = '10 AM to 2 PM and 4:30 PM to 8:30 PM';
  assert.deepEqual(week.map((day) => hoursOn(day, hours).replace(/\s/g, ' ')), ['10 AM to 6 PM', '5 PM to 8 PM', ...Array(5).fill(weekday)]);
});

test('stops offering today once the morning or the day is over', () => {
  assert.equal(dateProblem(today, at('17:59'), hours), null);
  assert.match(dateProblem(today, at('18:00'), hours), /closed for today/);
  assert.equal(timeProblem(today, 'Morning', at('11:59'), hours), null);
  assert.match(timeProblem(today, 'Morning', at('12:00'), hours), /morning has passed/);
  assert.equal(timeProblem(today, 'Afternoon or evening', at('15:00'), hours), null);
  assert.equal(timeProblem('2027-01-05', 'Morning', at('15:00'), hours), null);
});

test('refuses a past date and says why', () => {
  assert.match(dateProblem('2026-12-26', now, hours), /already passed/);
});

test('accepts today, an open day and no date at all', () => {
  assert.equal(dateProblem(today, now, hours), null);
  assert.equal(dateProblem('2027-01-05', now, hours), null);
  assert.equal(dateProblem('', now, hours), null);
});

test('message carries every answer and leaves out what was not filled in', () => {
  const full = buildMessage({
    name: 'Asha', forWhom: 'My child', reason: 'Tooth pain', date: '2027-01-05', time: 'Evening', note: 'Nervous',
  });
  assert.match(full, /^Hello Dwarka Dental, Sector 11 /);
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

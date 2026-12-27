export const greeting = 'Hello Dwarka Dental, Sector 11 (Dr. Jaiveer and Dr. Komal).';

const dayName = (isoDate) => new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' });
const sessionsOn = (isoDate, hours) => hours.find(({ days }) => days.includes(dayName(isoDate))).sessions;

const longDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

const lastClosing = (sessions) => sessions.at(-1).closes;

export function dateProblem(isoDate, now, hours) {
  if (!isoDate) return null;
  if (isoDate < now.date) return 'That day has already passed. Please choose another.';
  if (isoDate === now.date && now.time >= lastClosing(sessionsOn(isoDate, hours))) return 'The clinic has closed for today. Please choose another day.';
  return null;
}

export const hoursOn = (isoDate, hours) => sessionsOn(isoDate, hours).map(({ label }) => label).join(' and ');

export function timeProblem(isoDate, time, now, hours) {
  if (!isoDate || time !== 'Morning') return null;
  if (sessionsOn(isoDate, hours).some(({ opens }) => opens < '12:00')) {
    const morningIsOver = isoDate === now.date && now.time >= '12:00';
    return morningIsOver ? 'This morning has passed. Please choose the evening, or another day.' : null;
  }
  return `On ${dayName(isoDate)} the clinic is open ${hoursOn(isoDate, hours)}. Please choose the evening, or another day.`;
}

export function buildMessage({ name, forWhom, reason, date, time, note }) {
  const lines = [
    `${greeting} I would like to book an appointment.`,
    `Name: ${name}`,
    `For: ${forWhom}`,
    `Reason: ${reason}`,
    date && `Preferred day: ${longDate(date)}`,
    time && `Preferred time: ${time}`,
    note && `Note: ${note}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function whatsappHref(number, message) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

const dayName = (isoDate) => new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' });
const sessionsOn = (isoDate, hours) => hours.find(({ days }) => days.includes(dayName(isoDate))).sessions;

const longDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

export function dateProblem(isoDate, todayIso) {
  if (!isoDate) return null;
  if (isoDate < todayIso) return 'That day has already passed. Please choose another.';
  return null;
}

export const hoursOn = (isoDate, hours) => sessionsOn(isoDate, hours).map(({ label }) => label).join(' and ');

export function timeProblem(isoDate, time, hours) {
  if (!isoDate || time !== 'Morning') return null;
  if (sessionsOn(isoDate, hours).some(({ opens }) => opens < '12:00')) return null;
  return `On ${dayName(isoDate)} the clinic is open ${hoursOn(isoDate, hours)}. Please choose the evening, or another day.`;
}

export function buildMessage({ name, forWhom, reason, date, time, note }) {
  const lines = [
    'Hello Dwarka Dental, I would like to book an appointment.',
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

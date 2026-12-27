const weekday = (isoDate) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

const longDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

export function dateProblem(isoDate, todayIso) {
  if (!isoDate) return null;
  if (isoDate < todayIso) return 'That day has already passed. Please choose another.';
  if (weekday(isoDate) === 1) return 'The clinic is closed on Mondays. Please choose another day.';
  return null;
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

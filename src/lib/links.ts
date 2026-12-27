import clinic from '../data/clinic.json';
import { greeting, whatsappHref } from './booking.js';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const href = (path: string) => `${base}${path}`;
export const telHref = (number: string) => `tel:${number}`;
export const whatsappTo = (message: string) => whatsappHref(clinic.whatsapp, message);
export const mapHref = clinic.googleListing;
export const hoursLines = clinic.hours.map(({ label, sessions }) => ({ label, times: sessions.map((session) => session.label).join(' and ') }));
export const hoursText = hoursLines.map(({ label, times }) => `${label} ${times}`).join(', ');
export const isPreview = new URL(import.meta.env.SITE).hostname !== 'dwarkadental.in';
export const defaultMessage = `${greeting} I would like to book an appointment.`;

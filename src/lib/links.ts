import clinic from '../data/clinic.json';
import { whatsappHref } from './booking.js';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const href = (path: string) => `${base}${path}`;
export const telHref = (number: string) => `tel:${number}`;
export const whatsappTo = (message: string) => whatsappHref(clinic.whatsapp, message);
export const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clinic.name}, ${clinic.address.street}, ${clinic.address.city} ${clinic.address.postalCode}`)}`;
export const isPreview = new URL(import.meta.env.SITE).hostname !== 'dwarkadental.in';
export const defaultMessage = 'Hello Dwarka Dental, I would like to book an appointment.';

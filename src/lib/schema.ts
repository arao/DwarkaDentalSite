import clinic from '../data/clinic.json';
import doctors from '../data/doctors.json';
import { href } from './links';

const absolute = (path: string) => new URL(href(path), import.meta.env.SITE).href;
const clinicId = absolute('/') + '#clinic';

type Doctor = (typeof doctors)[keyof typeof doctors];

const allPhones = [clinic.phones.main, clinic.phones.emergency, clinic.phones.landline, ...clinic.phones.others];

export const clinicSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Dentist',
  '@id': clinicId,
  name: clinic.name,
  description: clinic.tagline,
  url: absolute('/'),
  image: absolute('/og.png'),
  telephone: clinic.phones.main.number,
  contactPoint: allPhones.map(({ number }) => ({
    '@type': 'ContactPoint', telephone: number, contactType: number === clinic.phones.emergency.number ? 'emergency' : 'appointments',
  })),
  email: clinic.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: clinic.address.street,
    addressLocality: clinic.address.city,
    postalCode: clinic.address.postalCode,
    addressCountry: 'IN',
  },
  hasMap: clinic.googleListing,
  sameAs: [clinic.instagram.url],
  geo: { '@type': 'GeoCoordinates', ...clinic.position },
  openingHoursSpecification: clinic.hours.flatMap(({ days, sessions }) => sessions.map(({ opens, closes }) => ({
    '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens, closes,
  }))),
  makesOffer: {
    '@type': 'Offer', name: 'Consultation', price: clinic.consultationFee, priceCurrency: 'INR',
  },
  founder: Object.values(doctors).map(({ slug }) => ({ '@id': absolute(`/${slug}/`) + '#person' })),
  employee: Object.values(doctors).map(({ slug, name }) => ({
    '@type': 'Person', '@id': absolute(`/${slug}/`) + '#person', name,
  })),
});

export const doctorSchema = (doctor: Doctor) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': absolute(`/${doctor.slug}/`) + '#person',
  name: doctor.name,
  jobTitle: doctor.role,
  url: absolute(`/${doctor.slug}/`),
  worksFor: { '@id': clinicId },
  identifier: `${doctor.registration.number}, ${doctor.registration.council}`,
});

export const breadcrumbSchema = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(({ name, path }, index) => ({
    '@type': 'ListItem', position: index + 1, name, item: absolute(path),
  })),
});

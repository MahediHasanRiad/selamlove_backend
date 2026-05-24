import { faker } from '@faker-js/faker';
import { Ethnicity, Gender, HeightUnit, RelationshipIntent } from '../generated/prisma';
import bcrypt from 'bcryptjs';
import type { SeedTask } from './types';

export const DEMO_EMAIL_DOMAIN = '@demo.selamlove.dev';
export const DEMO_PASSWORD = 'Demo@123456';

const FEMALE_FIRST_NAMES = [
  'Tigist',
  'Meron',
  'Hana',
  'Selam',
  'Eden',
  'Ruth',
  'Sara',
  'Liya',
  'Bethlehem',
  'Mahlet',
];
const MALE_FIRST_NAMES = [
  'Dawit',
  'Abel',
  'Samuel',
  'Yonas',
  'Daniel',
  'Bereket',
  'Natnael',
  'Biruk',
  'Solomon',
  'Mikias',
];
const LAST_NAMES = [
  'Haile',
  'Tadesse',
  'Bekele',
  'Girma',
  'Tesfaye',
  'Alemu',
  'Mekonnen',
  'Wolde',
  'Assefa',
  'Kebede',
];

const CITIES = [
  { city: 'London', country: 'United Kingdom', lat: 51.5074, lng: -0.1278 },
  { city: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
  { city: 'New York', country: 'United States', lat: 40.7128, lng: -74.006 },
  { city: 'Stockholm', country: 'Sweden', lat: 59.3293, lng: 18.0686 },
  { city: 'Oslo', country: 'Norway', lat: 59.9139, lng: 10.7522 },
  { city: 'Washington DC', country: 'United States', lat: 38.9072, lng: -77.0369 },
  { city: 'Melbourne', country: 'Australia', lat: -37.8136, lng: 144.9631 },
  { city: 'Addis Ababa', country: 'Ethiopia', lat: 9.0054, lng: 38.7636 },
  { city: 'Asmara', country: 'Eritrea', lat: 15.3229, lng: 38.9251 },
  { city: 'Minneapolis', country: 'United States', lat: 44.9778, lng: -93.265 },
];

const RELIGIONS = ['Ethiopian Orthodox', 'Muslim', 'Protestant', 'Catholic', 'Other'];
const LANGUAGES = ['Amharic', 'Tigrinya', 'Amharic & Tigrinya', 'Oromo', 'Amharic'];
const EDUCATIONS = [
  "Bachelor's Degree",
  "Master's Degree",
  'PhD',
  "Master's Degree",
  "Bachelor's Degree",
];
const PROFESSIONS = [
  'Software Engineer',
  'Doctor',
  'Nurse',
  'Teacher',
  'Accountant',
  'Lawyer',
  'Business Owner',
  'Marketing Manager',
  'Designer',
  'Financial Analyst',
];

const INTERESTS_POOL = [
  'Coffee ceremonies',
  'Habesha food',
  'Traditional music',
  'Eskista dancing',
  'Travel',
  'Fitness',
  'Reading',
  'Movies',
  'Hiking',
  'Cooking',
  'Photography',
  'Art',
  'Tech',
  'Fashion',
  'Sports',
  'Yoga',
  'Ethiopian history',
  'Community events',
  'Language learning',
  'Volunteering',
];

const FEMALE_BIOS = [
  'Addis-raised, London-based. Coffee ceremonies and meaningful conversations are my love language. Looking for someone who values family and adventure equally.',
  'Habesha girl with big dreams. I believe in family, faith, and exploring the world. Toronto life has been good but home is always in my heart.',
  'Traditional values, modern mindset. Love cooking injera, hiking trails, and deep conversations. Family is everything to me.',
  'Stockholm life suits me but habesha culture runs deep. Looking for someone who understands the diaspora experience.',
  'Ethiopian at heart, global in spirit. Coffee enthusiast, community builder, and travel addict. Ready for something real.',
  'Oslo life is peaceful but I miss the warmth of home. Looking for a partner who shares my values and makes me laugh.',
  'Professionally driven, culturally grounded. Injera and Netflix is my perfect evening. Looking for genuine love.',
  'Living in the diaspora but keeping my roots alive. I speak Amharic, love Ethiopian history, and cook a mean tibs.',
  'A mix of habesha warmth and western independence. Faith is my anchor. Ready for love and a lifetime of coffee ceremonies.',
  'Minneapolis habesha community keeps me grounded. Yoga, community events, and good food are my world. Looking for my partner.',
];

const MALE_BIOS = [
  'Habesha gentleman looking for a meaningful connection. Coffee, family, and honest conversations are my priorities.',
  'Traditional values with a modern approach. I cook tibs, travel often, and value loyalty above all else.',
  'Ethiopian professional in the diaspora. Faith, family, and ambition — my three pillars. Looking for someone who gets it.',
  'Looking for someone to explore life with. I am honest, caring, and believe every Sunday should start with a coffee ceremony.',
  'Raised with habesha values in Stockholm. Love good food, good music, and genuine people. No games.',
  'Coffee lover, gym enthusiast, community volunteer. Looking for someone who shares my love for culture and growth.',
  'Amharic-speaking, world-traveling, culture-loving guy. My mother makes the best injera and I come close.',
  'Software engineer by day, home chef by night. My doro wot is legendary. Looking for my life partner.',
  'Simple man with a big heart. Faith is my foundation, family is my why. Ready to build something meaningful.',
  'Minneapolis diaspora, community-oriented, and ambitious. Looking for a partner who walks forward with me.',
];

const FEMALE_DOBS = [
  new Date('1996-03-15'),
  new Date('1993-07-22'),
  new Date('1999-11-05'),
  new Date('1991-01-30'),
  new Date('1997-06-18'),
  new Date('2001-09-12'),
  new Date('1989-12-28'),
  new Date('1998-04-07'),
  new Date('1994-08-19'),
  new Date('2002-02-14'),
];

const MALE_DOBS = [
  new Date('1992-05-10'),
  new Date('1997-03-24'),
  new Date('1990-09-15'),
  new Date('1999-01-08'),
  new Date('1993-11-20'),
  new Date('2000-07-04'),
  new Date('1988-06-30'),
  new Date('1996-12-17'),
  new Date('1991-10-22'),
  new Date('1999-05-28'),
];

const ETHNICITIES: Ethnicity[] = [
  Ethnicity.ETHIOPIAN,
  Ethnicity.ERITREAN,
  Ethnicity.ETHIOPIAN,
  Ethnicity.BOTH,
  Ethnicity.ETHIOPIAN,
  Ethnicity.ERITREAN,
  Ethnicity.ETHIOPIAN,
  Ethnicity.BOTH,
  Ethnicity.ETHIOPIAN,
  Ethnicity.OTHER,
];

const RELATIONSHIP_INTENTS: RelationshipIntent[] = [
  RelationshipIntent.LONG_TERM,
  RelationshipIntent.MARRIAGE,
  RelationshipIntent.LONG_TERM,
  RelationshipIntent.MARRIAGE,
  RelationshipIntent.LONG_TERM,
  RelationshipIntent.FRIENDSHIP,
  RelationshipIntent.LONG_TERM,
  RelationshipIntent.MARRIAGE,
  RelationshipIntent.LONG_TERM,
  RelationshipIntent.UNSURE,
];

export const DEMO_FEMALE_EMAILS = FEMALE_FIRST_NAMES.map(
  (n) => `${n.toLowerCase()}${DEMO_EMAIL_DOMAIN}`,
);
export const DEMO_MALE_EMAILS = MALE_FIRST_NAMES.map(
  (n) => `${n.toLowerCase()}${DEMO_EMAIL_DOMAIN}`,
);

export const usersSeeder: SeedTask = {
  name: 'demo-users',
  run: async ({ prisma }) => {
    const existing = await prisma.user.count({
      where: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
    });
    if (existing > 0) return;

    faker.seed(42);
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    for (let i = 0; i < FEMALE_FIRST_NAMES.length; i++) {
      const name = `${FEMALE_FIRST_NAMES[i]} ${LAST_NAMES[i]}`;
      const city = CITIES[i % CITIES.length];

      await prisma.user.create({
        data: {
          name,
          email: DEMO_FEMALE_EMAILS[i],
          password: passwordHash,
          isEmailVerified: true,
          isActive: true,
          lastActiveAt: faker.date.recent({ days: 7 }),
          profile: {
            create: {
              name,
              gender: Gender.WOMAN,
              dateOfBirth: FEMALE_DOBS[i],
              bio: FEMALE_BIOS[i],
              interests: faker.helpers.arrayElements(
                INTERESTS_POOL,
                faker.number.int({ min: 4, max: 7 }),
              ),
              ethnicity: ETHNICITIES[i],
              religion: RELIGIONS[i % RELIGIONS.length],
              languages: LANGUAGES[i % LANGUAGES.length],
              education: EDUCATIONS[i % EDUCATIONS.length],
              profession: PROFESSIONS[i % PROFESSIONS.length],
              relationshipIntent: RELATIONSHIP_INTENTS[i],
              city: city.city,
              country: city.country,
              locationLat:
                city.lat + faker.number.float({ min: -0.05, max: 0.05, fractionDigits: 4 }),
              locationLng:
                city.lng + faker.number.float({ min: -0.05, max: 0.05, fractionDigits: 4 }),
              height: faker.number.float({ min: 155, max: 175, fractionDigits: 1 }),
              heightUnit: HeightUnit.CM,
              prefGenders: Gender.MAN,
              prefAgeMin: 25,
              prefAgeMax: 45,
              prefMaxDistanceKm: 100,
              onboardingComplete: true,
              profileCompleteness: faker.number.int({ min: 80, max: 100 }),
              avatarUrl: `https://randomuser.me/api/portraits/women/${i + 1}.jpg`,
            },
          },
          notificationPreferences: { create: {} },
        },
      });
    }

    for (let i = 0; i < MALE_FIRST_NAMES.length; i++) {
      const name = `${MALE_FIRST_NAMES[i]} ${LAST_NAMES[(i + 5) % LAST_NAMES.length]}`;
      const city = CITIES[(i + 3) % CITIES.length];

      await prisma.user.create({
        data: {
          name,
          email: DEMO_MALE_EMAILS[i],
          password: passwordHash,
          isEmailVerified: true,
          isActive: true,
          lastActiveAt: faker.date.recent({ days: 7 }),
          profile: {
            create: {
              name,
              gender: Gender.MAN,
              dateOfBirth: MALE_DOBS[i],
              bio: MALE_BIOS[i],
              interests: faker.helpers.arrayElements(
                INTERESTS_POOL,
                faker.number.int({ min: 4, max: 7 }),
              ),
              ethnicity: ETHNICITIES[(i + 3) % ETHNICITIES.length],
              religion: RELIGIONS[(i + 2) % RELIGIONS.length],
              languages: LANGUAGES[(i + 1) % LANGUAGES.length],
              education: EDUCATIONS[(i + 2) % EDUCATIONS.length],
              profession: PROFESSIONS[(i + 5) % PROFESSIONS.length],
              relationshipIntent: RELATIONSHIP_INTENTS[(i + 2) % RELATIONSHIP_INTENTS.length],
              city: city.city,
              country: city.country,
              locationLat:
                city.lat + faker.number.float({ min: -0.05, max: 0.05, fractionDigits: 4 }),
              locationLng:
                city.lng + faker.number.float({ min: -0.05, max: 0.05, fractionDigits: 4 }),
              height: faker.number.float({ min: 170, max: 193, fractionDigits: 1 }),
              heightUnit: HeightUnit.CM,
              prefGenders: Gender.WOMAN,
              prefAgeMin: 22,
              prefAgeMax: 40,
              prefMaxDistanceKm: 100,
              onboardingComplete: true,
              profileCompleteness: faker.number.int({ min: 75, max: 100 }),
              avatarUrl: `https://randomuser.me/api/portraits/men/${i + 1}.jpg`,
            },
          },
          notificationPreferences: { create: {} },
        },
      });
    }
  },
};

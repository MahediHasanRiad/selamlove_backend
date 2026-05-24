import { z } from 'zod';

const GenderEnum = z.enum(['MAN', 'WOMAN', 'OTHER']);
const EthnicityEnum = z.enum(['ETHIOPIAN', 'ERITREAN', 'BOTH', 'OTHER']);
const RelationshipIntentEnum = z.enum([
  'LONG_TERM',
  'SHORT_TERM',
  'MARRIAGE',
  'FRIENDSHIP',
  'UNSURE',
]);
const HeightUnitEnum = z.enum(['CM', 'INCH']);

export const updateProfileSchema = z
  .object({
    // Basic info
    name: z.string().min(2).max(60).optional(),
    dateOfBirth: z.string().date().optional(), // ISO date: "YYYY-MM-DD"
    gender: GenderEnum.optional(),
    bio: z.string().max(500).optional(),

    // Physical
    height: z.number().min(50).max(300).optional(),
    heightUnit: HeightUnitEnum.optional(),

    // Habesha-specific
    ethnicity: EthnicityEnum.optional(),
    religion: z.string().max(60).optional(),
    languages: z.string().min(1).max(100).optional(),
    education: z.string().max(100).optional(),
    profession: z.string().max(100).optional(),
    relationshipIntent: RelationshipIntentEnum.optional(),

    // Location
    city: z.string().max(100).optional(),
    country: z.string().max(100).optional(),
    locationLng: z.number().min(-180).max(180).optional(),
    locationLat: z.number().min(-90).max(90).optional(),

    // Interests
    interests: z.array(z.string().min(1)).optional(),

    // Discovery preferences
    prefAgeMin: z.number().int().min(18).max(100).optional(),
    prefAgeMax: z.number().int().min(18).max(100).optional(),
    prefGenders: GenderEnum.optional(),
    prefMaxDistanceKm: z.number().int().min(1).max(20000).optional(),
    prefCountries: z.array(z.string()).optional(),
    prefEthnicities: EthnicityEnum.optional(),
    prefOnlyVerified: z.boolean().optional(),
  })
  .refine(
    (d) => {
      if (d.prefAgeMin !== undefined && d.prefAgeMax !== undefined) {
        return d.prefAgeMin <= d.prefAgeMax;
      }
      return true;
    },
    { message: 'prefAgeMin must be less than or equal to prefAgeMax', path: ['prefAgeMin'] },
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

import { z } from 'zod';

const genderEnum = z.enum(['MAN', 'WOMAN', 'OTHER']);
const ethnicityEnum = z.enum(['ETHIOPIAN', 'ERITREAN', 'BOTH', 'OTHER']);

export const updateFiltersSchema = z.object({
  prefAgeMin: z.number().int().min(18).max(100).optional(),
  prefAgeMax: z.number().int().min(18).max(100).optional(),
  prefGenders: genderEnum.optional(),
  prefEthnicities: ethnicityEnum.optional(),
  prefCountries: z.array(z.string().min(1)).optional(),
  prefMaxDistanceKm: z.number().int().min(1).max(20000).optional(),
  prefOnlyVerified: z.boolean().optional(),
});

export type UpdateFiltersInput = z.infer<typeof updateFiltersSchema>;

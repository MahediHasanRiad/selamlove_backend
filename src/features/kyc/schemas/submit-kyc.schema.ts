import { z } from 'zod';

export const submitKycSchema = z.object({
  documentType: z.enum(['NID', 'PASSPORT', 'DRIVERS_LICENSE']),
});

export type SubmitKycInput = z.infer<typeof submitKycSchema>;

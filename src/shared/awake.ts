import { z } from 'zod';

/** Projects whose work does not keep this computer awake. Every other project does. */
export const awakeSettingsSchema = z.object({ projectsOff: z.array(z.string()) });
export type AwakeSettings = z.infer<typeof awakeSettingsSchema>;

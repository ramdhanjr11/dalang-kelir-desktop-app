import { z } from 'zod';

/** What the user answers when the window closes while agents work. */
export const closeChoiceSchema = z.object({
  keepWorking: z.boolean(),
  language: z.enum(['en', 'id']),
});
export type CloseChoice = z.infer<typeof closeChoiceSchema>;

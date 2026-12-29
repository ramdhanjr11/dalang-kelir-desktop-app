import { z } from 'zod';

/** What a notification of Windows can be about. */
export const noticeKinds = ['waiting', 'done', 'failed'] as const;
export type NoticeKind = (typeof noticeKinds)[number];

const kindsSchema = z.record(z.enum(noticeKinds), z.boolean());
export type NoticeChoice = z.infer<typeof kindsSchema>;
export { kindsSchema as noticeChoiceSchema };

export const noticeSettingsSchema = z.object({
  language: z.enum(['en', 'id']),
  kinds: kindsSchema,
});
export type NoticeSettings = z.infer<typeof noticeSettingsSchema>;

/** Where a click leads. Null is the Inbox, for more than one task. */
export type NoticeTarget = { projectId: string; taskId: string } | null;

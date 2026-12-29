import { z } from 'zod';
import { awakeSettingsSchema } from './awake';
import { closeChoiceSchema } from './closing';
import { noticeSettingsSchema } from './notice';

/** What is about the app itself and not about a project. */
export const appRequests = {
  signInToClaude: z.undefined(),
  closeApp: closeChoiceSchema,
  setNotices: noticeSettingsSchema,
  setAwake: awakeSettingsSchema,
  countUnreadable: z.undefined(),
};

export interface AppResponses {
  /** Answers once the window of the sign-in is closed. */
  signInToClaude: null;
  closeApp: null;
  setNotices: null;
  setAwake: null;
  /** How many saved events were left out, because they are damaged or from a newer version. */
  countUnreadable: number;
}

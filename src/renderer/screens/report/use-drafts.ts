import { useState } from 'react';

type Drafts = Record<string, string>;

/** What was typed into the text of each project. It belongs to one day and one language. */
export function useDrafts(scope: string) {
  const [state, setState] = useState<{ scope: string; drafts: Drafts }>({ scope, drafts: {} });
  const drafts = state.scope === scope ? state.drafts : {};
  return {
    drafts,
    setDraft: (projectId: string, draft: string) => {
      setState({ scope, drafts: { ...drafts, [projectId]: draft } });
    },
    /** For new texts, which have nothing to do with what was typed before. */
    dropDrafts: () => {
      setState({ scope, drafts: {} });
    },
  };
}

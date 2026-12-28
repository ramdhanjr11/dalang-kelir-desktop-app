/** Texts of the daily report, on screen and as copied text. */
export const report = {
  open: 'Report',
  title: 'Daily report',
  help: 'The main work from every project, taken from what the app saved. It is never sent by itself.',
  statuses: { done: 'Done', running: 'In progress', needs_you: 'Needs you', todo: 'Next' },
  steps: (done: number, total: number) => `${String(done)} of ${String(total)} steps`,
  finishedSteps: (steps: string) => `Finished: ${steps}`,
  currentStep: (step: string) => `Now: ${step}`,
  otherWork: 'Other work',
  empty: 'Nothing was saved on this day.',
  previousDay: 'Previous day',
  nextDay: 'Next day',
  leaveOut: (text: string) => `Leave out ${text}`,
  restore: (count: number) =>
    count === 1 ? 'Show the line that is left out' : `Show the ${String(count)} lines left out`,
  copy: 'Copy report',
  copied: 'The report is copied. You can paste it anywhere.',
  add: 'Add',
  ownWork: 'Something you did yourself',
  project: 'Project',
};

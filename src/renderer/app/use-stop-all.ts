import { useReport } from './use-note';

/** `before` takes back an answer that is still held, so it does not start an agent again. */
export function useStopAll(before: () => void) {
  const report = useReport();
  return async () => {
    before();
    report(await window.dalang.stopAll(), (texts) => texts.board.stoppedAll);
  };
}

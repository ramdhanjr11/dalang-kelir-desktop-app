/** Whoever asks for something that is already going on gets the result of that. */
export function shareRunning<Value>() {
  const running = new Map<string, Promise<Value>>();
  return (key: string, run: () => Promise<Value>): Promise<Value> => {
    const going = running.get(key);
    if (going) return going;
    const started = run().finally(() => running.delete(key));
    running.set(key, started);
    return started;
  };
}

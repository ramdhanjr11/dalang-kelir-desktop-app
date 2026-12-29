import type { EventBus } from '../../platform/event-bus';
import { findConflicts } from './find-conflicts';
import type { SharedLog } from './shared-log';

/** Takes in what is new elsewhere and then shares what is new here. */
export async function exchangeEvents(
  log: SharedLog,
  bus: EventBus,
): Promise<{ hasNewer: boolean }> {
  const { deviceId, count, readPart } = bus.saved;
  const start = await log.countSent(deviceId);
  const { events, hasNewer } = await log.download(bus.saved);
  // Nobody else knew these when the new events were made, and the other way round.
  const unknown = readPart(deviceId, { start, size: count(deviceId) - start });
  const conflicts = findConflicts(
    unknown,
    events.filter((event) => event.deviceId !== deviceId),
  );
  bus.merge(events);
  if (conflicts.length > 0) bus.record(...conflicts);
  await log.upload(bus.saved);
  return { hasNewer };
}

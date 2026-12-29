import { expect, it } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';

it('keeps the whole chat and gives the newest part of it', () => {
  const setup = createAgentSetup();
  for (let count = 1; count <= 400; count += 1) {
    const payload = { text: String(count) };
    setup.bus.record({ type: 'chat.you_said', version: 1, projectId: setup.projectId, payload });
  }
  const part = setup.dalang.read(setup.projectId, 2);
  expect(part).toMatchObject({ hasOlder: true, messages: [{ text: '399' }, { text: '400' }] });
  expect(setup.dalang.read(setup.projectId).messages).toHaveLength(400);
  expect(setup.dalang.read(setup.projectId).hasOlder).toBe(false);
});

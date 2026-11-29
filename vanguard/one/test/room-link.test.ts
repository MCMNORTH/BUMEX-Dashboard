import { describe, expect, it } from 'vitest';

import { roomOfLink } from '../room-link';
import { canOpenMyWork } from '../one-role';

describe('a link into Vanguard', () => {
  it("opens a board's settings (BUMEX One's /projects/<id>/workflow) as the Tasks room's « Statuts et règles », on the mission's floor", () => {
    expect(roomOfLink('missions', 'mission:p-1:rules')).toEqual({ room: 'tasks', tab: 'rules', projectId: 'p-1' });
  });

  it('opens everything else as it says', () => {
    expect(roomOfLink('missions', 'mission:p-1')).toEqual({ room: 'missions', tab: 'mission:p-1' });
    expect(roomOfLink('tasks', 'board')).toEqual({ room: 'tasks', tab: 'board' });
    expect(roomOfLink('tasks', 'rules')).toEqual({ room: 'tasks', tab: 'rules' });
    expect(roomOfLink('mywork', null)).toEqual({ room: 'mywork', tab: null });
  });
});

describe('My work', () => {
  it("is everyone's but a shareholder's (BUMEX One's my-work route); a role not known keeps it", () => {
    for (const role of ['admin', 'manager', 'supervisor', 'employee'] as const) expect(canOpenMyWork(role)).toBe(true);
    expect(canOpenMyWork('shareholder')).toBe(false);
    expect(canOpenMyWork(null)).toBe(true);
  });
});

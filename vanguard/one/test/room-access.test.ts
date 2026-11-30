import { describe, expect, it } from 'vitest';

import { buildDemo, entityByCode, type State } from '@/lib/erp/engine';
import { roomClosed } from '../room-access';
import { knownTab } from '../tabs';

const base = buildDemo('2026-11-29');
const AUD = entityByCode(base, 'AUD').id;
const SA = entityByCode(base, 'SA').id;
const HOLD = entityByCode(base, 'HOLD').id;
const as = (role: State['session']['role'], modules: string[] | '*', entityIds: string[] | '*' = [AUD]): State => ({ ...base, session: { ...base.session, role, modules, entityIds, entityModules: undefined } });

describe('a room reached by a link, the search or a notification (one/room-access.ts)', () => {
  it("is closed as the rail greys it out: an intern's archives, a staff member's clients", () => {
    const intern = as('intern', ['missions', 'tasks']);
    expect(roomClosed(intern, AUD, 'archives')).toBe(true);
    expect(roomClosed(intern, AUD, 'clients')).toBe(true);
    expect(roomClosed(intern, AUD, 'missions')).toBe(false);
    const staff = as('staff', ['archives', 'missions', 'tasks']);
    expect(roomClosed(staff, AUD, 'clients')).toBe(true);
    expect(roomClosed(staff, AUD, 'accounting')).toBe(true);
    expect(roomClosed(staff, AUD, 'archives')).toBe(false);
  });

  it('follows the floor: a module open on one floor is closed on a floor the person does not see', () => {
    const manager = as('manager', ['clients', 'missions', 'archives']);
    expect(roomClosed(manager, AUD, 'clients')).toBe(false);
    expect(roomClosed(manager, SA, 'clients')).toBe(true);
    expect(roomClosed(manager, SA, 'missions')).toBe(true);
  });

  it("keeps HR's People tab open to whoever sees the floor, and the archives closed on the holding floor", () => {
    expect(roomClosed(as('intern', []), AUD, 'hr')).toBe(false);
    expect(roomClosed(as('intern', []), SA, 'hr')).toBe(true);
    expect(roomClosed(base, HOLD, 'archives')).toBe(true);
    expect(roomClosed(base, AUD, 'archives')).toBe(false);
    expect(roomClosed(base, HOLD, 'penthouse')).toBe(false);
    expect(roomClosed(as('manager', '*', '*'), HOLD, 'penthouse')).toBe(true);
  });

  it("never closes everyone's rooms", () => {
    const intern = as('intern', []);
    for (const room of ['overview', 'myday', 'mywork', 'tasks', 'time', 'inbox', 'reports', 'settings', 'docs'] as const) expect(roomClosed(intern, AUD, room)).toBe(false);
  });
});

describe("a room's tab asked by a link (one/tabs.ts)", () => {
  const TABS = ['board', 'week', 'calendar'] as const;
  it('is one the room has, or a detail page of the room', () => {
    expect(knownTab('week', TABS)).toBe('week');
    expect(knownTab('mission:p-1', TABS, /^mission:[^:]+$/)).toBe('mission:p-1');
    expect(knownTab('client:c-1', TABS, /^(client|contract):.+$/)).toBe('client:c-1');
  });
  it('is null for an unknown one (?tab=foo), so the room opens on its default tab', () => {
    expect(knownTab('foo', TABS)).toBeNull();
    expect(knownTab('mission:p-1', TABS)).toBeNull();
    expect(knownTab('mission:p-1:rules', TABS, /^mission:[^:]+$/)).toBeNull();
    expect(knownTab(null, TABS)).toBeNull();
    expect(knownTab('', TABS)).toBeNull();
  });
});

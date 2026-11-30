import { canOpenRoom } from '@/lib/erp/vanguard/domain'; // @bumex/domain (tsconfig paths), by its path for the tests
import type { Id, State } from '@/lib/erp/engine';
import { ROOM_KEYS, type Room } from '../i18n';

// [bumex-one] Whether a room is closed to the person on the floor shown (2026-11-29, the documentation's findings): as the
// rail greys it out (ui/Sidebar.tsx), whichever way it is reached — a link, the search, a notification, Back. A closed
// room shows why (one/RoomClosed.tsx), never its screen; the server refuses its changes anyway (lib/erp/vanguard/replay.ts).
// - the modules (accounting, bank, clients, missions, suppliers, assets, hr, tax), the archives and the holding's
//   consolidated view: the person's modules on that floor (canOpenRoom; HR's People tab is everyone's who sees the floor);
// - the archives: never on the holding floor (the rail greys them out there);
// - the others are everyone's: overview, my day, tasks, time, notifications, reports, settings, documentation, and My
//   work, which says itself that it is not a shareholder's (one/MyWork.tsx).

const MODULE_ROOMS: readonly string[] = [...ROOM_KEYS, 'archives', 'penthouse'];

export function roomClosed(state: State, entityId: Id, room: Room): boolean {
  if (!MODULE_ROOMS.includes(room)) return false;
  if (room === 'archives' && state.entities.find((e) => e.id === entityId)?.isHolding) return true;
  return !canOpenRoom(state, entityId, room);
}

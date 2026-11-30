import { canOpenRoom as moduleOn, canUseModule, type Id, type State } from '@/lib/erp/engine'; // the engine's own: HR as a module
import type { Room } from '../i18n';
import { roomClosed } from './room-access';

// The Reports room's management cards (ui/panels/Reports.tsx), 2026-11-30 (the documentation's findings): each card
// opened its room for everyone, and without the module its figure counted nothing (lib/erp/vanguard/visible.ts sends
// only a person's modules' rows) and the click opened « Accès non autorisé ». Now a card:
// - opens its room when that room is open to the person on the floor (HR's tabs but People need the HR module; the
//   consolidated dashboard needs the holding's view, and is reached on the holding floor);
// - is read only when the person reads every module of the floor without the room: the Reports module and the
//   consolidation receive every module's rows but pay, so their figures are true (not the pay card, nor the holding's);
// - is not shown otherwise.

export type CardAccess = 'open' | 'read' | 'hidden';

export function reportCardAccess(state: State, entityId: Id, room: Room, tab?: string): CardAccess {
  const entity = state.entities.find((e) => e.id === entityId);
  if (room === 'penthouse') {
    const hold = state.entities.find((e) => e.isHolding);
    return hold && !roomClosed(state, hold.id, 'penthouse') ? 'open' : 'hidden';
  }
  const pay = room === 'hr' && tab !== 'people';
  if (!roomClosed(state, entityId, room) && (!pay || moduleOn(state, entityId, 'hr'))) return 'open';
  const mods = state.session.entityModules?.[entityId] ?? state.session.modules;
  const readsAll = mods === '*' || mods.includes('reports') || canUseModule(state, 'penthouse');
  if (readsAll && room !== 'hr' && !(room === 'archives' && entity?.isHolding)) return 'read';
  return 'hidden';
}

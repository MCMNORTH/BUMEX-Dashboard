import { useMemo } from 'react';
import { canOpenRoom, canUseModule } from '@bumex/domain';
import { useStore } from '../../store';
import type { Reader } from './index';

/** What the person may read in the documentation (mayRead): the Documentation room and the room header's "?"
 *  (one/Docs.tsx, one/PageRefresh.tsx; 2026-11-30). */
export function useDocReader(): Reader {
  const state = useStore((s) => s.state);
  return useMemo(() => ({
    admin: state.session.role === 'admin',
    managesAccess: state.session.managesAccess === true,
    // the HR room opens to whoever sees a floor (its People tab): an HR article needs the HR module itself
    canOpen: (room: string) => (room === 'hr' ? canUseModule(state, 'hr') : state.entities.some((e) => canOpenRoom(state, e.id, room))),
  }), [state]);
}

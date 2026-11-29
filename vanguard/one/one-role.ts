import { createContext, useContext } from 'react';
import { canRoleAccessRoute } from '@/lib/auth/permissions';
import type { AppRole } from '@/types/auth';

// [bumex-one] The person's BUMEX One role (admin, manager, supervisor, employee, shareholder), given by the frame
// (app/(app)/layout.tsx → components/vanguard/vanguard-shell.tsx). Vanguard's session carries their ERP role only; the
// rooms built on BUMEX One's routes follow BUMEX One's (lib/auth/permissions.ts routeAccess). null: not known.
export const OneRoleContext = createContext<AppRole | null>(null);

export const useOneRole = () => useContext(OneRoleContext);

/** My work is BUMEX One's "my-work" route: not a shareholder's (its action would send them to My day). */
export const canOpenMyWork = (role: AppRole | null) => role === null || canRoleAccessRoute(role, 'my-work');

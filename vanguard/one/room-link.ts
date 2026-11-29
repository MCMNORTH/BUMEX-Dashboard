// [bumex-one] Where a link opens (components/vanguard/vanguard-shell.tsx: /vanguard?room=…&tab=…, BUMEX One's old
// addresses redirected there by next.config.ts). Most open as they say; BUMEX One's board settings of a project
// (/projects/<id>/workflow → room=missions&tab=mission:<id>:rules) are the Tasks room's "Statuts et règles" now, on that
// mission's floor (the boards are the floors': 0014).

export type RoomLink = { room: string; tab: string | null; projectId?: string };

export function roomOfLink(room: string, tab: string | null): RoomLink {
  const rules = room === 'missions' && tab ? /^mission:([^:]+):rules$/.exec(tab) : null;
  if (rules) return { room: 'tasks', tab: 'rules', projectId: rules[1] };
  return { room, tab };
}

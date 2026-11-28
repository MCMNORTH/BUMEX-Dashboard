import { canOpenRoom, fmt, type FloorSignals } from '@bumex/domain';
import { useStore } from '../store';
import { Lamp } from '../ui/common';
import { useSay } from './say';

// [bumex-one] A floor's four lamps (the floor list, the building's panel, the group report). Each says on hover what it
// measures and the floor's figure (asked on 2026-11-24), and is shown only to whoever may open its room on that floor
// (Réglages › Permissions): T the treasury (bank), C/R the receivables (clients), M/E the engagements (missions), É/J
// the accounting (drafts, statement lines to reconcile). The colours' rules are the engine's (signals.ts floorSignals).
export function FloorLamps({ f }: { f: FloorSignals }) {
  const { state } = useStore();
  const say = useSay();
  const cur = f.entity.functionalCurrency;
  const may = (room: string) => canOpenRoom(state, f.entity.id, room);
  const lamps = [
    may('bank') && { kind: f.cashSignal, letter: 'T', title: say(`Trésorerie : ${fmt(f.cash, 0)} ${cur}`, `Treasury: ${fmt(f.cash, 0)} ${cur}`) },
    may('clients') && {
      kind: f.overdueSignal, letter: say('C', 'R'),
      title: say(
        `Créances échues : ${f.overdueCount} facture(s), ${fmt(f.overdue, 0)} ${cur}${f.over90Count ? `, dont ${f.over90Count} à plus de 90 jours` : ''}`,
        `Overdue receivables: ${f.overdueCount} invoice(s), ${fmt(f.overdue, 0)} ${cur}${f.over90Count ? `, ${f.over90Count} over 90 days` : ''}`,
      ),
    },
    may('missions') && { kind: f.engagementSignal, letter: say('M', 'E'), title: say(`Missions en retard : ${f.lateEngagements} sur ${f.engagements} en cours`, `Late engagements: ${f.lateEngagements} of ${f.engagements} active`) },
    may('accounting') && {
      kind: f.draftSignal === 'good' ? ('off' as const) : f.draftSignal, letter: say('É', 'J'),
      title: say(`Écritures à finir : ${f.drafts} brouillon(s), ${f.unmatchedBank} ligne(s) de relevé à rapprocher`, `Journal work to finish: ${f.drafts} draft(s), ${f.unmatchedBank} statement line(s) to reconcile`),
    },
  ].filter((l): l is Exclude<typeof l, false> => !!l);
  if (!lamps.length) return null;
  return <span className="sigs">{lamps.map((l) => <Lamp key={l.letter} kind={l.kind} letter={l.letter} title={l.title} />)}</span>;
}

// A floor's worst signal (the group report's chip). [bumex-one] Moved here from the 3D building (three/Building.tsx),
// retired on 2026-11-28.
export type Worst = 'good' | 'warn' | 'crit' | 'off';
export function worstSignal(f: FloorSignals): Worst {
  if (!f.visible) return 'off';
  const s = [f.cashSignal, f.overdueSignal, f.engagementSignal, f.draftSignal];
  if (s.includes('crit')) return 'crit';
  if (s.includes('warn')) return 'warn';
  return 'good';
}

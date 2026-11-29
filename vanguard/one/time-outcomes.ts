import type { ApproveResult, RemindResult, ReturnResult, ReviewError } from '@/app/(app)/timesheet/actions';

// What the review says after approving, returning or reminding (vanguard/one/Time.tsx, TeamSheet): what the server did,
// not what was asked (asked on 2026-11-29: it said "approved", "returned" or "sent" whatever happened). "info" when
// nothing changed because there was nothing to do.

type Say = (fr: string, en: string) => string;
export type Outcome = { kind: 'ok' | 'info' | 'error'; text: string };

function failed(error: ReviewError, say: Say): Outcome {
  if (error === 'forbidden') return { kind: 'error', text: say('Vous ne validez pas les feuilles de cette personne : rien n’a changé.', "You do not review this person's timesheets: nothing changed.") };
  if (error === 'invalid') return { kind: 'error', text: say('Semaine ou personne non reconnue : rien n’a changé.', 'Unknown week or person: nothing changed.') };
  return { kind: 'error', text: say('L’action n’a pas abouti : rien n’a changé. Réessayez.', 'The action did not go through: nothing changed. Try again.') };
}

export function approveOutcome(result: ApproveResult, say: Say): Outcome {
  if ('error' in result) return failed(result.error, say);
  const { approved, asked } = result;
  if (!approved) {
    return asked > 1
      ? { kind: 'info', text: say('Aucune de ces feuilles n’est plus à valider : rien n’a changé.', 'None of these timesheets is waiting for approval any more: nothing changed.') }
      : { kind: 'info', text: say('Cette feuille n’est plus à valider : rien n’a changé.', 'This timesheet is no longer waiting for approval: nothing changed.') };
  }
  if (asked <= 1) return { kind: 'ok', text: say('Feuille validée', 'Timesheet approved') };
  if (approved < asked) return { kind: 'ok', text: say(`${approved} feuille(s) validée(s) sur ${asked} : les autres n’étaient plus à valider.`, `${approved} of ${asked} timesheet(s) approved: the others were no longer waiting for approval.`) };
  return { kind: 'ok', text: say(`${approved} feuille(s) validée(s)`, `${approved} timesheet(s) approved`) };
}

export function returnOutcome(result: ReturnResult, say: Say): Outcome {
  if (!('error' in result)) {
    return result.reopened
      ? { kind: 'ok', text: say('Feuille validée rouverte et retournée', 'Approved timesheet reopened and returned') }
      : { kind: 'ok', text: say('Feuille retournée', 'Timesheet returned') };
  }
  if (result.error === 'reason') return { kind: 'error', text: say('Indiquez un motif de 3 à 500 caractères.', 'Give a reason of 3 to 500 characters.') };
  if (result.error === 'not_returnable') return { kind: 'info', text: say('Cette feuille n’est ni envoyée ni validée : rien n’a changé.', 'This timesheet is neither submitted nor approved: nothing changed.') };
  return failed(result.error, say);
}

export function remindOutcome(result: RemindResult, say: Say): Outcome {
  if (!('error' in result)) return { kind: 'ok', text: say('Rappel envoyé', 'Reminder sent') };
  if (result.error === 'already') return { kind: 'info', text: say('Déjà relancé aujourd’hui', 'Already reminded today') };
  if (result.error === 'sent') return { kind: 'info', text: say('Cette feuille est déjà envoyée : pas de rappel.', 'This timesheet is already sent: no reminder.') };
  return failed(result.error, say);
}

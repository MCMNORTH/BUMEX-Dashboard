// The floor's alerts (lib/erp/engine/tasks.ts alerts), as the Overview page lists them since the 3D building's command
// bar left (2026-11-28): each in the person's language, with the page where it is handled. The engine words them in
// French; the count and the few values inside are read from it. Pure: tested in vanguard/one/test/alert-text.test.ts.
import type { Alert } from '@bumex/domain';

type Say = (fr: string, en: string) => string;
const s = (n: number) => (n > 1 ? 's' : '');

export function alertText(a: Pick<Alert, 'code' | 'text' | 'count' | 'kind'>, say: Say): string {
  const n = a.count;
  switch (a.code) {
    case 'overdue': {
      const over90 = a.text.match(/(\d+) > 90 j/)?.[1];
      return say(a.text, `${n} overdue invoice${s(n)}${over90 ? ` · ${over90} over 90 days` : ''}`);
    }
    case 'cash': return say(a.text, `Cash below the threshold (${a.text.match(/\((\d+) %\)/)?.[1] ?? '?'} %)`);
    case 'unmatched': return say(a.text, `${n} bank line${s(n)} to reconcile`);
    case 'drafts': return say(a.text, `${n} draft entr${n > 1 ? 'ies' : 'y'}`);
    case 'approvals': return say(a.text, `${n} supplier invoice${s(n)} to approve`);
    case 'late': return say(a.text, `${n} late engagement${s(n)}`);
    case 'soft': return say(a.text, `${n} soft-closed period${s(n)} to lock`);
    case 'tasks': return say(a.text, `${n} overdue task${s(n)}`);
    case 'archive': return say(a.text, `${n} completed file${s(n)} to archive`);
    case 'retention': return say(a.text, `${n} archive box${n > 1 ? 'es' : ''} past retention`);
    case 'instalments': return say(a.text, `${n} loan instalment${s(n)} to record`);
    case 'payroll': return say(a.text, `Payroll ${a.text.match(/(\d{4}-\d{2})/)?.[1] ?? ''} not posted`);
    case 'deletions': return say(a.text, `${n} deletion request${s(n)} to decide`);
    default: return a.text;
  }
}

// where an alert is handled: its room and tab
export const ALERT_PAGE: Record<string, [string, string | null]> = {
  overdue: ['clients', 'invoices'], cash: ['bank', 'accounts'], unmatched: ['bank', 'recon'], drafts: ['accounting', 'journals'],
  approvals: ['suppliers', 'invoices'], late: ['missions', 'board'], soft: ['accounting', 'closing'], tasks: ['tasks', 'overdue'],
  archive: ['archives', null], retention: ['archives', null], instalments: ['bank', 'loans'], payroll: ['hr', 'payroll'], deletions: ['settings', 'deletions'],
};

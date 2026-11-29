import { fmt, fmtDate, type State, type BankTransaction, type JournalLine } from '@bumex/domain';
import { useStore } from '../store';
import { confirmAsk } from './ask';
import { sayNow } from './say';

// [bumex-one] Banque › Rapprochement: an action of one click says what it will post before it posts (asked on
// 2026-11-29, the documentation's findings). The engine runs once on the current state outside apply(), so nothing is
// recorded nor sent (lib/erp/vanguard/record.ts), and the entries it would add are read back: their date, journal,
// each account debited or credited with its amount and third party. A change the engine refuses asks nothing: apply()
// then says why.

export function lineText(state: State, txn: BankTransaction): string {
  const cur = state.bankAccounts.find((b) => b.id === txn.bankAccountId)?.currency ?? '';
  return sayNow(`Ligne du relevé : ${fmtDate(txn.date)} · ${txn.description} · ${fmt(txn.amount)} ${cur}`, `Statement line: ${fmtDate(txn.date)} · ${txn.description} · ${fmt(txn.amount)} ${cur}`);
}

function lineOf(state: State, l: JournalLine, functional: string): string {
  const a = state.accounts.find((x) => x.id === l.accountId);
  const own = l.debitTxn || l.creditTxn;
  const debit = own ? l.debitTxn > 0 : l.debit > 0;
  const amount = own ? l.debitTxn || l.creditTxn : l.debit || l.credit;
  const party = l.customerId ? state.customers.find((c) => c.id === l.customerId)?.name
    : l.supplierId ? state.suppliers.find((c) => c.id === l.supplierId)?.name
    : l.employeeId ? (() => { const e = state.employees.find((c) => c.id === l.employeeId); return e ? `${e.lastName} ${e.firstName}` : undefined; })()
    : undefined;
  return `${debit ? sayNow('D', 'Dr') : sayNow('C', 'Cr')} ${a ? `${a.code} ${a.nameFr}` : '?'}${party ? ` (${party})` : ''} · ${fmt(amount)} ${own ? l.currency : functional}`;
}

// the entries `after` has that `before` has not, line by line
export function entriesText(before: State, after: State): string[] {
  const had = new Set(before.entries.map((e) => e.id));
  return after.entries.filter((e) => !had.has(e.id)).flatMap((e) => {
    const journal = after.journals.find((j) => j.id === e.journalId);
    const functional = after.entities.find((x) => x.id === e.entityId)?.functionalCurrency ?? '';
    return [
      sayNow(`Écriture du ${fmtDate(e.date)} · journal ${journal?.code ?? ''} · ${e.description} :`, `Entry of ${fmtDate(e.date)} · journal ${journal?.code ?? ''} · ${e.description}:`),
      ...e.lines.map((l) => lineOf(after, l, functional)),
    ];
  });
}

// runs `run` on the current state without recording it; null when the engine refuses
export function dryRun(run: (s: State) => State | [State, unknown]): { before: State; after: State } | null {
  const before = useStore.getState().state;
  try {
    const r = run(before);
    return { before, after: Array.isArray(r) ? r[0] : r };
  } catch {
    return null;
  }
}

// asks before posting: the lines given first (the statement line, the document), then what would be posted
export async function confirmPosting(o: { title: string; lead?: string[]; run: (s: State) => State | [State, unknown]; confirm: string; nothingPosted?: string; tail?: string[] }): Promise<boolean> {
  const done = dryRun(o.run);
  if (!done) return true; // refused: apply() says why
  const posted = entriesText(done.before, done.after);
  const body = [...(o.lead ?? []), ...(posted.length ? posted : o.nothingPosted ? [o.nothingPosted] : []), ...(o.tail ?? [])];
  return confirmAsk({ title: o.title, message: body.join('\n'), confirm: o.confirm });
}

import { describe, it, expect } from 'vitest';
import {
  buildDemo, entityByCode, accountByCode, createInvoice, postInvoice, recordPayment, createDraft, postEntry, reverseEntry, deleteJournal, updateJournal,
  addJournal, moduleCorrection, DomainError, type State, type Id,
} from '..';

// [bumex-one] The accounting fixes of 2026-11-28: a reversal asked from the Journals tab leaves to the module the entries
// whose document it corrects itself; the entity keeps a miscellaneous journal (the entry form and the revaluation need it).
const TODAY = '2026-10-14';
const base = buildDemo(TODAY);
const AUD = entityByCode(base, 'AUD').id;
const code = (s: State, c: string) => accountByCode(s, AUD, c).id;
const exo = base.taxCodes.find((t) => t.entityId === AUD && t.code === 'EXO')!.id;
const client = base.customers.find((c) => c.entityId === AUD && c.name === 'Hôtel M')!;
const mruBank = base.bankAccounts.find((b) => b.entityId === AUD && b.currency === 'MRU' && !b.isCash)!;
const misc = base.journals.filter((j) => j.entityId === AUD && j.kind === 'misc');
const refused = (f: () => unknown, pattern: RegExp) => {
  try { f(); } catch (err) { expect(err).toBeInstanceOf(DomainError); expect((err as Error).message).toMatch(pattern); return; }
  throw new Error('not refused');
};

function postedInvoice(s: State): [State, Id] {
  const [s1, inv] = createInvoice(s, { entityId: AUD, customerId: client.id, date: '2026-10-01', currency: 'MRU', lines: [{ description: 'Mission', quantity: 1, unitPrice: 100000, serviceCategory: 'AUDIT', taxCodeId: exo }] });
  const [s2, posted] = postInvoice(s1, inv.id);
  return [s2, posted.journalEntryId!];
}

describe('reversing from the Journals tab', () => {
  it("refuses an invoice's entry (a credit note corrects it) but the module itself may still reverse", () => {
    const [s1, entryId] = postedInvoice(base);
    refused(() => reverseEntry(s1, entryId, TODAY, 'erreur', { fromJournals: true }), /avoir/);
    const [s2] = reverseEntry(s1, entryId, TODAY, 'erreur'); // the modules' own path (no option)
    expect(s2.entries.find((e) => e.id === entryId)!.status).toBe('reversed');
  });

  it('names the way back for lettering, bank lines and invoices, and leaves the rest to the Journals tab', () => {
    expect(moduleCorrection({ sourceType: 'allocation' })).toMatch(/délettrant/);
    expect(moduleCorrection({ sourceType: 'sales_invoice', postingRule: 'settlement_difference.v1' })).toMatch(/délettrant/);
    expect(moduleCorrection({ sourceType: 'bank_transaction' })).toMatch(/dérapprochant/);
    expect(moduleCorrection({ sourceType: 'sales_invoice', postingRule: 'sales_invoice.v1' })).toMatch(/avoir/);
    for (const sourceType of ['manual', 'reversal', 'fx_revaluation', 'customer_payment']) expect(moduleCorrection({ sourceType })).toBeNull();
    expect(moduleCorrection({ sourceType: 'payroll' })).toMatch(/RH › Paie/); // 0023
    expect(moduleCorrection({ sourceType: 'depreciation' })).toMatch(/Immobilisations › Dotations/);
    expect(moduleCorrection({ sourceType: 'asset_disposal' })).toMatch(/fiche de l'immobilisation/);
  });

  it('reverses a manual entry and a receipt from the Journals tab as before', () => {
    const [s1, draft] = createDraft(base, { entityId: AUD, journalId: misc[0].id, date: '2026-10-05', description: 'Test', currency: 'MRU', sourceType: 'manual', lines: [{ accountId: code(base, '633100'), debitTxn: 5000 }, { accountId: code(base, '408000'), creditTxn: 5000 }] });
    const [s2] = postEntry(s1, draft.id);
    const [s3] = reverseEntry(s2, draft.id, TODAY, 'erreur', { fromJournals: true });
    expect(s3.entries.find((e) => e.id === draft.id)!.status).toBe('reversed');
    const [s4, pay] = recordPayment(base, { entityId: AUD, customerId: client.id, date: '2026-10-05', currency: 'MRU', amountTxn: 1000, bankAccountId: mruBank.id });
    const [s5] = reverseEntry(s4, pay.journalEntryId!, TODAY, 'erreur', { fromJournals: true });
    expect(s5.entries.find((e) => e.id === pay.journalEntryId)!.status).toBe('reversed');
  });
});

describe('the miscellaneous journal', () => {
  it('cannot be deleted or retyped while it is the last one, and can once another exists', () => {
    // the demo's misc journals, all but one deleted when unused
    let s = base;
    for (const j of misc.slice(1)) s = { ...s, journals: s.journals.filter((x) => x.id !== j.id) };
    const last = misc[0];
    const unused = { ...s, entries: s.entries.filter((e) => e.journalId !== last.id), bankAccounts: s.bankAccounts.filter((b) => b.journalId !== last.id), loans: s.loans.filter((l) => l.journalId !== last.id) };
    refused(() => deleteJournal(unused, last.id), /dernier journal d'opérations diverses/);
    refused(() => updateJournal(unused, last.id, { kind: 'sales' }), /dernier journal d'opérations diverses/);
    const [withOther] = addJournal(unused, { entityId: AUD, code: 'OD2', name: 'OD bis', kind: 'misc' });
    expect(deleteJournal(withOther, last.id).journals.some((j) => j.id === last.id)).toBe(false);
  });
});

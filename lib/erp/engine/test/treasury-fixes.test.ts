import { describe, it, expect } from 'vitest';
import {
  buildDemo, entityByCode, accountByCode, mapped, createInvoice, postInvoice, createSupplierInvoice, paySupplierInvoice, payInstalment, loanSchedule,
  importStatement, readStatementCsv, parseStatementCsv, checkStatementImport, suggestFor, partyNamed, assignStatementLine, applyBankRules, addBankRule,
  matchToSupplierPayment, matchToLoanPayment, matchToPayment, recordPayment, unmatchStatementLine, setCashThreshold, waitingSupplierPayments, waitingLoanPayments,
  accountBalance, r2, DomainError, type State, type Id,
} from '..';

// [bumex-one] The treasury's fixes of 2026-11-29 (found while documenting the module): the same amount proposed for the
// client the line names, a line matched to a supplier payment or a loan instalment already posted (never posted twice),
// the statement import's report and closing balance, the cash threshold.
const TODAY = '2026-10-14';
const base = buildDemo(TODAY);
const AUD = entityByCode(base, 'AUD').id;
const bank = base.bankAccounts.find((b) => b.entityId === AUD && b.currency === 'MRU' && !b.isCash)!;
const usd = base.bankAccounts.find((b) => b.entityId === AUD && b.currency === 'USD')!;
const exo = base.taxCodes.find((t) => t.entityId === AUD && t.code === 'EXO')!.id;
const hotel = base.customers.find((c) => c.entityId === AUD && c.name === 'Hôtel M')!;
const pharmacie = base.customers.find((c) => c.entityId === AUD && c.name === 'Pharmacie N')!;
const supplier = base.suppliers.find((x) => x.entityId === AUD && x.name === 'Cabinet juridique G')!;
const asRole = (s: State, role: State['session']['role']): State => ({ ...s, session: { ...s.session, role } });
const refused = (f: () => unknown, pattern: RegExp) => {
  try { f(); } catch (err) { expect(err).toBeInstanceOf(DomainError); expect((err as Error).message).toMatch(pattern); return; }
  throw new Error('not refused');
};
function invoice(s: State, customerId: Id, amount: number): [State, Id] {
  const [s1, inv] = createInvoice(s, { entityId: AUD, customerId, date: '2026-10-01', currency: 'MRU', lines: [{ description: 'Mission', quantity: 1, unitPrice: amount, serviceCategory: 'AUDIT', taxCodeId: exo }] });
  const [s2, posted] = postInvoice(s1, inv.id);
  return [s2, posted.id];
}
function line(s: State, amount: number, description: string, date = '2026-10-10', bankId = bank.id): [State, Id] {
  const [s1] = importStatement(s, bankId, [{ date, amount, description }]);
  return [s1, s1.bankTransactions.find((t) => t.bankAccountId === bankId && t.description === description && t.date === date)!.id];
}
const txnOf = (s: State, id: Id) => s.bankTransactions.find((t) => t.id === id)!;

describe('1. the same amount, the client the line names', () => {
  const AMOUNT = 123456.78;
  const [s1, forHotel] = invoice(base, hotel.id, AMOUNT);
  const [both, forPharmacie] = invoice(s1, pharmacie.id, AMOUNT);

  it('two clients with an open invoice of the amount: the one the label names is proposed, with its name', () => {
    const [s, id] = line(both, AMOUNT, 'VIR RECU PHARMACIE N OCTOBRE');
    const sg = suggestFor(s, txnOf(s, id));
    expect(sg).toMatchObject({ kind: 'invoice', party: 'Pharmacie N', basis: 'named' });
    if (sg.kind === 'invoice') expect(sg.invoice.id).toBe(forPharmacie);
    expect(partyNamed(txnOf(s, id), pharmacie)).toBe(2);
    expect(partyNamed({ description: 'VIREMENT PHARMACIE' }, pharmacie)).toBe(1); // a word of its name
    expect(partyNamed({ description: 'VIR HOTEL DU PORT' }, hotel)).toBe(0); // "hôtel" alone tells no client apart
  });

  it('two clients and none named: nothing is picked, both are listed to choose from', () => {
    const [s, id] = line(both, AMOUNT, 'VIREMENT RECU REF 99812');
    const sg = suggestFor(s, txnOf(s, id));
    expect(sg.kind).toBe('choose');
    if (sg.kind !== 'choose') return;
    expect(sg.options.map((o) => (o.kind === 'invoice' ? [o.invoice.id, o.party] : null))).toEqual(expect.arrayContaining([[forHotel, 'Hôtel M'], [forPharmacie, 'Pharmacie N']]));
    // the rules leave a line to choose alone
    const [after] = applyBankRules(s, bank.id);
    expect(txnOf(after, id).status).toBe('unmatched');
  });

  it('one client with the amount: proposed by amount, said so; the label naming another client lists it instead', () => {
    const [s, id] = line(s1, AMOUNT, 'VIREMENT RECU REF 99813');
    expect(suggestFor(s, txnOf(s, id))).toMatchObject({ kind: 'invoice', party: 'Hôtel M', basis: 'amount' });
    const [s2, other] = line(s1, AMOUNT, 'VIR RECU PHARMACIE N');
    const sg = suggestFor(s2, txnOf(s2, other));
    expect(sg.kind).toBe('choose');
    if (sg.kind === 'choose') expect(sg.options).toHaveLength(1);
  });

  it('a receipt already recorded: the one of the client named; two clients and none named, to choose', () => {
    const [r1] = recordPayment(base, { entityId: AUD, customerId: hotel.id, date: '2026-10-09', currency: 'MRU', amountTxn: 5555, bankAccountId: bank.id });
    const [r2s] = recordPayment(r1, { entityId: AUD, customerId: pharmacie.id, date: '2026-10-09', currency: 'MRU', amountTxn: 5555, bankAccountId: bank.id });
    const [s, named] = line(r2s, 5555, 'VIR HOTEL M');
    expect(suggestFor(s, txnOf(s, named))).toMatchObject({ kind: 'payment', party: 'Hôtel M', named: true });
    const [s2, anon] = line(r2s, 5555, 'VIR SANS NOM');
    expect(suggestFor(s2, txnOf(s2, anon)).kind).toBe('choose');
    const payment = r2s.customerPayments.find((p) => p.customerId === hotel.id && p.amountTxn === 5555)!;
    const s3 = matchToPayment(s, named, payment.id);
    refused(() => matchToPayment(s3, named, payment.id), /déjà rapprochée/);
  });
});

describe('2. a supplier payment or a loan instalment already posted: matched, never posted twice', () => {
  const expense = accountByCode(base, AUD, '635000').id;
  const [si0, si] = createSupplierInvoice(base, { entityId: AUD, supplierId: supplier.id, supplierRef: 'G-2026-77', date: '2026-10-02', currency: 'MRU', totalHt: 43210, taxCodeId: null, withholdingCodeId: null, expenseAccountId: expense, description: 'Consultation' });
  const [paid, pay] = paySupplierInvoice(si0, { invoiceId: si.id, date: '2026-10-08', bankAccountId: bank.id });

  it('the payment entered in Suppliers is proposed for the statement line, matched without a second entry', () => {
    expect(si).toMatchObject({ status: 'posted', netPayable: 43210 });
    const [s1, id] = line(paid, -43210, 'VIR EMIS CABINET JURIDIQUE G');
    expect(waitingSupplierPayments(s1, bank.id).map((p) => p.id)).toContain(pay.id);
    expect(suggestFor(s1, txnOf(s1, id))).toMatchObject({ kind: 'supplierPayment', party: 'Cabinet juridique G', named: true });
    const books = accountBalance(s1, AUD, bank.glAccountId);
    const s2 = matchToSupplierPayment(s1, id, pay.id);
    expect(txnOf(s2, id)).toMatchObject({ status: 'matched', journalEntryId: pay.journalEntryId });
    expect(s2.entries).toHaveLength(s1.entries.length);
    expect(accountBalance(s2, AUD, bank.glAccountId)).toBe(books);
    expect(waitingSupplierPayments(s2, bank.id)).toHaveLength(waitingSupplierPayments(s1, bank.id).length - 1);
    // a second line of the amount: the payment is taken
    const [s3, again] = line(s2, -43210, 'VIR EMIS DOUBLON', '2026-10-11');
    refused(() => matchToSupplierPayment(s3, again, pay.id), /déjà rapproché/);
    // unmatched: the payment and its entry stay, the line is to process again, the payment proposed again
    const s4 = unmatchStatementLine(s2, id, 'mauvaise ligne');
    expect(txnOf(s4, id).status).toBe('unmatched');
    expect(s4.entries.find((e) => e.id === pay.journalEntryId)!.status).toBe('posted');
    expect(suggestFor(s4, txnOf(s4, id)).kind).toBe('supplierPayment');
  });

  it('putting the line to the supplier, or paying the invoice again from it, is refused while the payment waits', () => {
    const [s1, id] = line(paid, -43210, 'VIR EMIS 0042');
    const ap = mapped(s1, AUD, 'AP_CONTROL').id;
    refused(() => assignStatementLine(s1, id, [{ accountId: ap, amount: 43210, supplierId: supplier.id }]), /Le règlement .* est déjà comptabilisé et attend sa ligne de relevé/);
    const auxiliary = s1.entries.find((e) => e.id === pay.journalEntryId)!.lines.find((l) => !l.bankAccountId)!.accountId;
    refused(() => assignStatementLine(s1, id, [{ accountId: auxiliary, amount: 43210 }]), /attend sa ligne de relevé/);
    // the rules do not post it either: the payment is proposed first
    const [s2] = addBankRule(s1, { entityId: AUD, pattern: 'VIR EMIS', accountId: ap, supplierId: supplier.id });
    expect(suggestFor(s2, txnOf(s2, id)).kind).toBe('supplierPayment');
    expect(txnOf(applyBankRules(s2, bank.id)[0], id).status).toBe('unmatched');
    // another invoice of the supplier, the same amount: paying it from this line is refused too
    const [s3, si2] = createSupplierInvoice(s1, { entityId: AUD, supplierId: supplier.id, supplierRef: 'G-2026-78', date: '2026-10-03', currency: 'MRU', totalHt: 43210, taxCodeId: null, withholdingCodeId: null, expenseAccountId: expense, description: 'Consultation 2' });
    refused(() => paySupplierInvoice(s3, { invoiceId: si2.id, date: '2026-10-10', bankAccountId: bank.id, bankTransactionId: id }), /attend sa ligne de relevé/);
    // an expense of another amount, or another supplier, is not concerned
    const [s4, other] = line(paid, -43000, 'VIR EMIS 0043');
    expect(() => assignStatementLine(s4, other, [{ accountId: ap, amount: 43000, supplierId: supplier.id }])).not.toThrow();
  });

  it('a payment is matched only to an outgoing line of its account and amount', () => {
    const [s1, other] = line(paid, -43211, 'VIR EMIS 0044');
    refused(() => matchToSupplierPayment(s1, other, pay.id), /Montants différents/);
    const [s2, incoming] = line(paid, 43210, 'VIR RECU 0045');
    refused(() => matchToSupplierPayment(s2, incoming, pay.id), /Seule une sortie/);
    const [s3, onUsd] = line(paid, -43210, 'VIR EMIS USD', '2026-10-10', usd.id);
    refused(() => matchToSupplierPayment(s3, onUsd, pay.id), /autre compte/);
  });

  it('a loan instalment paid in Loans: proposed, matched, its account refused; unmatching leaves the instalment and its entry', () => {
    const loan = base.loans.find((l) => l.entityId === AUD && l.status === 'active')!;
    const next = loanSchedule(loan, base.loanPayments).find((i) => !i.paid)!;
    const [s0, lp] = payInstalment(base, { loanId: loan.id, instalmentNo: next.no, date: '2026-10-05' });
    const [s1, id] = line(s0, -lp.total, 'PRLV ECHEANCE PRET');
    expect(waitingLoanPayments(s1, loan.bankAccountId).map((p) => p.id)).toContain(lp.id);
    expect(suggestFor(s1, txnOf(s1, id))).toMatchObject({ kind: 'loanPayment', party: loan.lender });
    const loanAccount = loan.loanAccountId ?? mapped(s1, AUD, 'LOAN_PAYABLE').id;
    refused(() => assignStatementLine(s1, id, [{ accountId: loanAccount, amount: lp.total }]), /L'échéance .* est déjà comptabilisée et attend sa ligne de relevé/);
    const s2 = matchToLoanPayment(s1, id, lp.id);
    expect(txnOf(s2, id)).toMatchObject({ status: 'matched', journalEntryId: lp.journalEntryId });
    expect(s2.entries).toHaveLength(s1.entries.length);
    const s3 = unmatchStatementLine(s2, id, 'mauvaise ligne');
    expect(s3.entries.find((e) => e.id === lp.journalEntryId)!.status).toBe('posted');
    expect(s3.loanPayments.some((p) => p.id === lp.id)).toBe(true);
    expect(txnOf(s3, id).status).toBe('unmatched');
  });

  it('an instalment paid with its statement line matches it at once; a line of another amount is refused', () => {
    const loan = base.loans.find((l) => l.entityId === AUD && l.status === 'active')!;
    const next = loanSchedule(loan, base.loanPayments).find((i) => !i.paid)!;
    const [s1, id] = line(base, -next.total, 'PRLV ECHEANCE');
    const [s2, wrong] = line(s1, -(next.total + 1), 'PRLV AUTRE');
    refused(() => payInstalment(s2, { loanId: loan.id, instalmentNo: next.no, date: '2026-10-10', bankTransactionId: wrong }), /ne fait pas le montant/);
    const [s3, lp] = payInstalment(s2, { loanId: loan.id, instalmentNo: next.no, date: '2026-10-10', bankTransactionId: id });
    expect(txnOf(s3, id)).toMatchObject({ status: 'matched', journalEntryId: lp.journalEntryId });
    expect(waitingLoanPayments(s3, loan.bankAccountId).some((p) => p.id === lp.id)).toBe(false);
  });
});

describe('3. the statement import says what it skipped, and checks the closing balance', () => {
  it('reads what it can and reports the rest with its reason', () => {
    const read = readStatementCsv('﻿Date;Libellé;Montant\n14/10/2026;VIR CLIENT;1.250,50\n13/10/2026;FRAIS\n32-10-2026;MAUVAISE DATE;10\n12/10/2026;SANS MONTANT;\n11/10/2026;TEXTE;abc\n2026-10-10;"AGIOS";(1 500,25)\n\n2026-10-09;NBSP;12 000,00');
    expect(read.lines.map((l) => [l.line, l.date, l.amount])).toEqual([[2, '2026-10-14', 1250.5], [7, '2026-10-10', -1500.25], [9, '2026-10-09', 12000]]);
    expect(read.skipped.map((x) => [x.line, x.reason])).toEqual([[1, 'header'], [3, 'columns'], [4, 'date'], [5, 'amount'], [6, 'amount']]);
    expect(parseStatementCsv('14/10/2026;VIR CLIENT TEST;1 250,50')).toEqual([{ date: '2026-10-14', description: 'VIR CLIENT TEST', amount: 1250.5, reference: undefined }]);
  });

  it('names the lines already imported; a line twice in one file is two operations, both recognised on a second import', () => {
    const lines = [
      { date: '2026-10-12', amount: -500, description: 'COMMISSION' },
      { date: '2026-10-12', amount: -500, description: 'COMMISSION' },
      { date: '2026-10-12', amount: 900, description: 'VIR RECU X' },
    ];
    const first = checkStatementImport(base, bank.id, lines);
    expect(first).toMatchObject({ fresh: [0, 1, 2], duplicates: [], repeated: [1], total: -100 });
    const [s1, n1] = importStatement(base, bank.id, lines);
    expect(n1).toBe(3);
    expect(checkStatementImport(s1, bank.id, lines)).toMatchObject({ fresh: [], duplicates: [0, 1, 2], total: 0 });
    const [, n2] = importStatement(s1, bank.id, [...lines, { date: '2026-10-13', amount: -20, description: 'AGIOS' }]);
    expect(n2).toBe(1);
  });

  it('a closing balance that does not agree with the last one plus the new lines is refused, unless accepted', () => {
    const opening = base.bankAccounts.find((b) => b.id === bank.id)!.statementBalance;
    const lines = [{ date: '2026-10-12', amount: 1000, description: 'VIR RECU Y' }, { date: '2026-10-13', amount: -250, description: 'FRAIS Y' }];
    const [ok] = importStatement(base, bank.id, lines, r2(opening + 750));
    expect(ok.bankAccounts.find((b) => b.id === bank.id)!.statementBalance).toBe(r2(opening + 750));
    refused(() => importStatement(base, bank.id, lines, r2(opening + 700)), new RegExp(`Le solde de clôture \\(${r2(opening + 700)}\\) ne concorde pas : .* écart -50$`));
    const [forced] = importStatement(base, bank.id, lines, r2(opening + 700), { acceptDifference: true });
    expect(forced.bankAccounts.find((b) => b.id === bank.id)!.statementBalance).toBe(r2(opening + 700));
    expect(forced.auditLog.at(-1)!.summary).toContain('écart accepté -50');
    // without a closing balance (or null, as the server receives an empty one): as before
    const [plain] = importStatement(base, bank.id, lines, null);
    expect(plain.bankAccounts.find((b) => b.id === bank.id)!.statementBalance).toBe(r2(opening + 750));
  });
});

describe('4. the cash threshold', () => {
  it('a partner, the finance lead or the administrator sets it, zero or more', () => {
    const s1 = setCashThreshold(asRole(base, 'raf'), AUD, 2500000);
    expect(s1.entities.find((e) => e.id === AUD)!.cashThreshold).toBe(2500000);
    expect(setCashThreshold(asRole(base, 'partner'), AUD, 0).entities.find((e) => e.id === AUD)!.cashThreshold).toBe(0);
    refused(() => setCashThreshold(asRole(base, 'accountant'), AUD, 1000), /seuil de trésorerie/);
    refused(() => setCashThreshold(base, AUD, -1), /positif ou nul/);
    refused(() => setCashThreshold(base, AUD, Number.NaN), /positif ou nul/);
  });
});

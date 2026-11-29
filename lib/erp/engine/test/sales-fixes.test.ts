import { describe, it, expect } from 'vitest';
import {
  buildDemo, entityByCode, createInvoice, postInvoice, recordPayment, letterPayment, paymentRemainder, unletteredPayments, settleInvoiceDifference,
  createCreditNote, planCreditNote, creditableLines, creditedOn, sendDunning, dunningQueue, dunningLevelFor, updateCustomer, accountBalance, trialBalance,
  setFxRate, r2, DomainError, type State, type Id,
} from '..';

// [bumex-one] The sales and receipts fixes of 2026-11-29: reminders whose level follows the lateness, partial credit
// notes capped by what the invoice has left (the excess back to the client's receipts), customers deactivated.
const TODAY = '2026-10-14';
const base = buildDemo(TODAY);
const AUD = entityByCode(base, 'AUD').id;
const exo = base.taxCodes.find((t) => t.entityId === AUD && t.code === 'EXO')!.id;
const ras7 = base.taxCodes.find((t) => t.entityId === AUD && t.code === 'RAS-7')!.id;
const mruBank = base.bankAccounts.find((b) => b.entityId === AUD && b.currency === 'MRU' && !b.isCash)!;
const usdBank = base.bankAccounts.find((b) => b.entityId === AUD && b.currency === 'USD' && !b.isCash)!;
const client = base.customers.find((c) => c.entityId === AUD && c.name === 'Hôtel M')!;
const standard = base.customers.find((c) => c.entityId === AUD && c.regime === 'standard')!;
const refused = (f: () => unknown, pattern: RegExp) => {
  try { f(); } catch (err) { expect(err).toBeInstanceOf(DomainError); expect((err as Error).message).toMatch(pattern); return; }
  throw new Error('not refused');
};
const inv = (s: State, id: Id) => s.salesInvoices.find((i) => i.id === id)!;
const balanced = (s: State) => expect(r2(trialBalance(s, AUD).reduce((a, r) => a + r.balance, 0))).toBe(0);
const clientBalance = (s: State, customerId: Id) => accountBalance(s, AUD, s.customers.find((c) => c.id === customerId)!.arAccountId!);

// an invoice without VAT, posted: its net is its amount
function invoice(s: State, amount: number, date = '2026-10-01', dueDays?: number): [State, Id] {
  const [s1, created] = createInvoice(s, { entityId: AUD, customerId: client.id, date, dueDays, currency: 'MRU', lines: [{ description: 'Mission', quantity: 1, unitPrice: amount, serviceCategory: 'AUDIT', taxCodeId: exo }] });
  const [s2, posted] = postInvoice(s1, created.id);
  return [s2, posted.id];
}

describe('1. reminders: the level follows the lateness', () => {
  it('levels at 15, 45 and 90 days', () => {
    expect(dunningLevelFor(14)).toBeUndefined();
    expect(dunningLevelFor(15)!.level).toBe(1);
    expect(dunningLevelFor(44)!.level).toBe(1);
    expect(dunningLevelFor(45)!.level).toBe(2);
    expect(dunningLevelFor(100)!.level).toBe(3);
  });

  it('an invoice 100 days late goes to level 3 in one reminder; sent again, a new day at the same level; settled, none', () => {
    const [s1, a] = invoice(base, 5000, '2026-10-01', -100); // due 2026-06-23: 113 days late on 2026-10-14
    expect(dunningQueue(s1, AUD).find((r) => r.invoice.id === a)!.nextLevel!.level).toBe(3);
    const s2 = sendDunning(s1, a);
    expect(inv(s2, a)).toMatchObject({ dunningLevel: 3, lastDunningDate: TODAY });
    expect(s2.auditLog.at(-1)!.summary).toMatch(/Relance niveau 3 \(Contentieux\) · 113 j de retard/);
    expect(dunningQueue(s2, AUD).some((r) => r.invoice.id === a)).toBe(false);
    const s3 = sendDunning({ ...s2, today: '2026-10-20' }, a);
    expect(inv(s3, a)).toMatchObject({ dunningLevel: 3, lastDunningDate: '2026-10-20' });
    const [s4] = recordPayment(s3, { entityId: AUD, customerId: client.id, date: TODAY, currency: 'MRU', amountTxn: 5000, bankAccountId: mruBank.id, invoiceId: a });
    refused(() => sendDunning(s4, a), /non soldée/);
  });

  it('20 days late: level 1; 5 days late: no reminder yet', () => {
    const [s1, a] = invoice(base, 5000, '2026-09-24', 0);
    expect(inv(sendDunning(s1, a), a).dunningLevel).toBe(1);
    const [s2, b] = invoice(s1, 5000, '2026-10-09', 0);
    refused(() => sendDunning(s2, b), /Pas encore de relance/);
  });
});

describe('3. credit notes: partial, dated, capped; the excess back to the client', () => {
  // 100 000 at VAT 16 % bearing the WHT 7 %, 20 000 at VAT 16 % without
  function vatInvoice(s: State): [State, Id] {
    const [s1, created] = createInvoice(s, { entityId: AUD, customerId: standard.id, date: '2026-10-01', currency: 'MRU', lines: [
      { description: 'Mission', quantity: 1, unitPrice: 100000, serviceCategory: 'AUDIT', withholdingCodeId: ras7 },
      { description: 'Débours', quantity: 4, unitPrice: 5000, serviceCategory: 'AUDIT' },
    ] });
    const [s2, posted] = postInvoice(s1, created.id);
    return [s2, posted.id];
  }

  it('an amount excl. tax spread pro rata over the lines, their VAT and WHT following; then what is left, never more', () => {
    const [s1, a] = vatInvoice(base);
    expect(inv(s1, a)).toMatchObject({ totalHt: 120000, totalTax: 19200, totalTtc: 139200, withholdingAmount: 7000, netPayable: 132200 });
    const plan = planCreditNote(s1, a, undefined, 30000);
    expect(plan.lines.map((l) => [l.lineNo, l.lineHt, l.taxAmount])).toEqual([[1, 25000, 4000], [2, 5000, 800]]);
    expect(plan).toMatchObject({ totalHt: 30000, totalTax: 4800, totalTtc: 34800, withholding: 1750, net: 33050, open: 132200, excess: 0 });
    const [s2, cn] = createCreditNote(s1, a, 'remise commerciale', '2026-10-10', undefined, undefined, 30000);
    expect(cn).toMatchObject({ date: '2026-10-10', reason: 'remise commerciale', totalHt: 30000, totalTtc: 34800 });
    expect(cn.lines.map((l) => [l.lineNo, l.quantity, l.unitPrice])).toEqual([[1, 1, 25000], [2, 1, 5000]]); // partial lines: 1 × the amount
    expect(s2.entries.find((e) => e.id === cn.journalEntryId)).toMatchObject({ date: '2026-10-10', status: 'posted' });
    expect(inv(s2, a)).toMatchObject({ status: 'posted', amountPaidTxn: 33050 });
    balanced(s2);
    expect(creditableLines(s2, inv(s2, a)).map((c) => [c.leftHt, c.leftTax])).toEqual([[75000, 12000], [15000, 2400]]);
    expect(creditedOn(s2, inv(s2, a))).toMatchObject({ ttc: 34800, net: 33050 });
    // more than what is left: refused; then the rest of the second line alone; then all that is left
    refused(() => createCreditNote(s2, a, 'x', TODAY, undefined, undefined, 90000.01), /dépasse ce qui reste à créditer \(90000 HT\)/);
    const [s3, second] = createCreditNote(s2, a, 'débours non dus', TODAY, [2]);
    expect(second.lines).toMatchObject([{ lineNo: 2, lineHt: 15000, taxAmount: 2400 }]);
    const [s4, last] = createCreditNote(s3, a, 'annulation du solde', TODAY);
    expect(last.lines).toMatchObject([{ lineNo: 1, lineHt: 75000, taxAmount: 12000 }]);
    // the WHT taken back in all: the invoice's, to the cent
    const whtAccount = s4.taxCodes.find((t) => t.id === ras7)!.deductibleAccountId!;
    expect(r2(s4.entries.filter((e) => e.sourceType === 'credit_note').flatMap((e) => e.lines).filter((l) => l.accountId === whtAccount).reduce((x, l) => x + l.credit, 0))).toBe(7000);
    expect(creditedOn(s4, inv(s4, a))).toMatchObject({ ttc: 139200, net: 132200 });
    expect(inv(s4, a)).toMatchObject({ status: 'paid', amountPaidTxn: 132200 });
    refused(() => createCreditNote(s4, a, 'encore', TODAY), /Rien à créditer/);
    balanced(s4);
  });

  it('a reason, a date not before the invoice and in an open period', () => {
    const [s1, a] = invoice(base, 1000);
    refused(() => createCreditNote(s1, a, '  ', TODAY), /motif/);
    refused(() => createCreditNote(s1, a, 'erreur', '2026-09-30'), /avant sa facture/);
    const locked: State = { ...s1, periods: s1.periods.map((p) => (p.entityId === AUD && p.start <= '2026-10-05' && '2026-10-05' <= p.end ? { ...p, status: 'locked' as const } : p)) };
    refused(() => createCreditNote(locked, a, 'erreur', '2026-10-05'), /période ouverte/);
    refused(() => createCreditNote(s1, a, 'erreur', TODAY, undefined, undefined, 0), /positif/);
  });

  it('a partly paid invoice credited in full: the receipt gets back what the invoice no longer owed, to letter elsewhere', () => {
    const [s1, a] = invoice(base, 1000);
    const [s2, pay] = recordPayment(s1, { entityId: AUD, customerId: client.id, date: '2026-10-05', currency: 'MRU', amountTxn: 600, bankAccountId: mruBank.id, invoiceId: a });
    const before = clientBalance(s2, client.id);
    expect(planCreditNote(s2, a)).toMatchObject({ net: 1000, open: 400, excess: 600 });
    const [s3, cn] = createCreditNote(s2, a, 'mission annulée', TODAY);
    expect(inv(s3, a)).toMatchObject({ status: 'paid', amountPaidTxn: 1000 });
    expect(s3.allocations.some((x) => x.invoiceId === a)).toBe(false);
    expect(paymentRemainder(s3, s3.customerPayments.find((p) => p.id === pay.id)!)).toBe(600);
    expect(unletteredPayments(s3, AUD, client.id).find((u) => u.payment.id === pay.id)!.remainder).toBe(600);
    // the books: the client's account down by the whole credit note; what it now shows owed back is the receipt's 600
    expect(r2(clientBalance(s3, client.id) - before)).toBe(-1000);
    expect(s3.auditLog.at(-1)!.summary).toContain(`Avoir ${cn.number}`);
    expect(s3.auditLog.at(-1)!.summary).toContain('600 MRU rendus au client');
    balanced(s3);
    // the 600 lettered on the client's next invoice
    const [s4, b] = invoice(s3, 800);
    const [s5] = letterPayment(s4, pay.id, [{ invoiceId: b, amountTxn: 600 }]);
    expect(inv(s5, b).amountPaidTxn).toBe(600);
    balanced(s5);
  });

  it('a partial credit note above what is still owed: only the excess goes back, the rest stays lettered', () => {
    const [s1, a] = invoice(base, 1000);
    const [s2, pay] = recordPayment(s1, { entityId: AUD, customerId: client.id, date: '2026-10-05', currency: 'MRU', amountTxn: 900, bankAccountId: mruBank.id, invoiceId: a });
    const [s3] = createCreditNote(s2, a, 'remise', TODAY, undefined, undefined, 300);
    expect(inv(s3, a)).toMatchObject({ status: 'paid', amountPaidTxn: 1000 });
    expect(s3.allocations.filter((x) => x.invoiceId === a).map((x) => x.amountTxn)).toEqual([700]);
    expect(paymentRemainder(s3, s3.customerPayments.find((p) => p.id === pay.id)!)).toBe(200);
    balanced(s3);
  });

  it('in USD: the lettering kept has its FX difference booked again on what stays; the books balance', () => {
    const [s0] = setFxRate(base, { date: '2026-10-05', from: 'USD', to: 'MRU', rate: 41, source: 'BCM' });
    const [s1, created] = createInvoice(s0, { entityId: AUD, customerId: client.id, date: '2026-10-01', currency: 'USD', fxRate: 40, bankAccountId: usdBank.id, lines: [{ description: 'Mission', quantity: 1, unitPrice: 1000, serviceCategory: 'AUDIT', taxCodeId: exo }] });
    const [s2, a] = postInvoice(s1, created.id);
    const [s3] = recordPayment(s2, { entityId: AUD, customerId: client.id, date: '2026-10-05', currency: 'USD', amountTxn: 800, bankAccountId: usdBank.id, invoiceId: a.id });
    const lettered = s3.allocations.find((x) => x.invoiceId === a.id)!;
    expect(lettered).toMatchObject({ amountTxn: 800, fxDifference: 800 });
    const [s4] = createCreditNote(s3, a.id, 'remise', TODAY, undefined, undefined, 500);
    const kept = s4.allocations.find((x) => x.invoiceId === a.id)!;
    expect(kept).toMatchObject({ amountTxn: 500, amountAtDocRate: 20000, amountAtPayRate: 20500, fxDifference: 500 });
    expect(kept.journalEntryId).not.toBe(lettered.journalEntryId);
    expect(s4.entries.find((e) => e.id === lettered.journalEntryId)!.status).toBe('reversed');
    expect(inv(s4, a.id)).toMatchObject({ status: 'paid', amountPaidTxn: 1000 });
    balanced(s4);
  });

  it('a small difference written off on the invoice no longer stands once a credit note covers it', () => {
    const [s1, a] = invoice(base, 1000);
    const [s2, pay] = recordPayment(s1, { entityId: AUD, customerId: client.id, date: '2026-10-05', currency: 'MRU', amountTxn: 990, bankAccountId: mruBank.id, invoiceId: a });
    const [s3, lossId] = settleInvoiceDifference(s2, a, { date: '2026-10-05' });
    expect(inv(s3, a)).toMatchObject({ status: 'paid', writeOffTxn: 10 });
    const [s4] = createCreditNote(s3, a, 'mission annulée', TODAY);
    expect(inv(s4, a)).toMatchObject({ status: 'paid', amountPaidTxn: 1000, writeOffTxn: 0 });
    expect(s4.entries.find((e) => e.id === lossId)!.status).toBe('reversed');
    expect(paymentRemainder(s4, s4.customerPayments.find((p) => p.id === pay.id)!)).toBe(990);
    balanced(s4);
  });
});

describe('4. a customer deactivated', () => {
  it('is no longer invoiced; reactivated, it is again; its history says so', () => {
    const [s1, off] = updateCustomer(base, client.id, { active: false });
    expect(off.active).toBe(false);
    expect(s1.auditLog.at(-1)!.summary).toMatch(/désactivé$/);
    refused(() => createInvoice(s1, { entityId: AUD, customerId: client.id, date: TODAY, currency: 'MRU', lines: [{ description: 'x', quantity: 1, unitPrice: 10, serviceCategory: 'AUDIT', taxCodeId: exo }] }), /Client désactivé/);
    const [s2, on] = updateCustomer(s1, client.id, { active: true });
    expect(on.active).toBe(true);
    expect(s2.auditLog.at(-1)!.summary).toMatch(/réactivé$/);
    expect(() => createInvoice(s2, { entityId: AUD, customerId: client.id, date: TODAY, currency: 'MRU', lines: [{ description: 'x', quantity: 1, unitPrice: 10, serviceCategory: 'AUDIT', taxCodeId: exo }] })).not.toThrow();
  });
});

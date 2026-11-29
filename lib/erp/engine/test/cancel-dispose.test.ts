import { describe, it, expect } from 'vitest';
import {
  buildDemo, entityByCode, disposeAsset, cancelDisposal, disposalPreview, postDepreciation, cancelDepreciation, yearDepreciation, cancelPayroll, postPayroll,
  updateAsset, reverseEntry, addEmployee, updateEmployee, simulatePayroll, createSupplierInvoice, rejectSupplierInvoice, setAccountingOptions,
  approvalThresholds, setTaxRule, setPeriodStatus, isLandCategory, DomainError, type State,
} from '..';

// [bumex-one] The fixes of 2026-11-29 (migration 0023): an asset disposed of with its entry, then the disposal cancelled;
// a year's depreciation and a month's payroll cancelled and posted again; the employees' numbers and leave dates; who
// may reject a supplier invoice and the floor's thresholds; a VAT rule removed.
const TODAY = '2026-10-14';
const base = buildDemo(TODAY);
const AUD = entityByCode(base, 'AUD').id;
const refused = (f: () => unknown, pattern: RegExp) => {
  try { f(); } catch (err) { expect(err).toBeInstanceOf(DomainError); expect((err as Error).message).toMatch(pattern); return; }
  throw new Error('not refused');
};
const asRole = (s: State, role: State['session']['role'], actorId = s.session.actorId): State => ({ ...s, session: { ...s.session, role, actorId } });
const balanced = (s: State, entryId: string) => {
  const e = s.entries.find((x) => x.id === entryId)!;
  const d = e.lines.reduce((a, l) => a + (l.debit ?? 0), 0), c = e.lines.reduce((a, l) => a + (l.credit ?? 0), 0);
  expect(Math.round(d * 100)).toBe(Math.round(c * 100));
  return e;
};
const fy2026 = base.fiscalYears.find((f) => f.entityId === AUD && f.label === '2026')!;
const asset = base.assets.find((a) => a.entityId === AUD && a.status === 'in_service' && a.startDate < '2026-01-01' && !isLandCategory(base.assetCategories.find((c) => c.id === a.categoryId)))!;
const bank = base.bankAccounts.find((b) => b.entityId === AUD && b.currency === 'MRU' && !b.isCash)!;

describe('disposing of an asset', () => {
  it('posts the year to the date, takes the asset out, books the price and the gain or loss, then cancels it all', () => {
    const before = asset.accumulated;
    const preview = disposalPreview(base, asset.id, TODAY, 1000);
    expect(preview.complement).toBeGreaterThan(0); // the year 2026 is not posted yet in the demo
    const [s1, d] = disposeAsset(base, { assetId: asset.id, date: TODAY, proceeds: 1000, bankAccountId: bank.id, reason: 'vendu' });
    const e = balanced(s1, d.journalEntryId);
    const cat = s1.assetCategories.find((c) => c.id === asset.categoryId)!;
    expect(e.lines.find((l) => l.accountId === cat.assetAccountId)?.credit).toBe(asset.cost);
    expect(s1.assets.find((a) => a.id === asset.id)).toMatchObject({ status: 'disposed', accumulated: preview.accumulated });
    expect(s1.depreciationRuns.find((r) => r.id === d.runId)?.total).toBe(preview.complement);
    expect(d.nbv).toBe(preview.nbv);
    // the year-end leaves it out, the Journals tab sends to the record, the status no longer changes by hand
    expect(yearDepreciation(s1, AUD, fy2026.id).some((r) => r.asset.id === asset.id)).toBe(false);
    refused(() => reverseEntry(s1, d.journalEntryId, TODAY, 'x', { fromJournals: true }), /fiche de l'immobilisation/);
    refused(() => updateAsset(s1, asset.id, { status: 'in_service' }), /annuler la cession/);
    refused(() => disposeAsset(s1, { assetId: asset.id, date: TODAY }), /déjà sortie/);

    const [s2] = cancelDisposal(s1, d.id, 'erreur');
    expect(s2.assets.find((a) => a.id === asset.id)).toMatchObject({ status: 'in_service', accumulated: before });
    expect(s2.assetDisposals.find((x) => x.id === d.id)?.status).toBe('cancelled');
    expect(s2.depreciationRuns.find((r) => r.id === d.runId)?.status).toBe('cancelled');
    expect(s2.entries.find((x) => x.id === d.journalEntryId)?.status).toBe('reversed');
  });

  it('scraps without a price, refuses a disposal by the status or in the future', () => {
    refused(() => updateAsset(base, asset.id, { status: 'disposed' }), /Céder ou mettre au rebut/);
    refused(() => disposeAsset(base, { assetId: asset.id, date: '2026-12-01' }), /futur/);
    const [s1, d] = disposeAsset(base, { assetId: asset.id, date: TODAY });
    const e = balanced(s1, d.journalEntryId);
    expect(e.description).toMatch(/^Mise au rebut/);
    expect(d.proceeds).toBe(0);
  });
});

describe('cancelling a posted year or month', () => {
  it("cancels a year's depreciation and posts it again", () => {
    const [s1, run] = postDepreciation(base, AUD, fy2026.id);
    expect(yearDepreciation(s1, AUD, fy2026.id).every((r) => r.toPost === 0)).toBe(true);
    refused(() => reverseEntry(s1, run.journalEntryId, TODAY, 'x', { fromJournals: true }), /Immobilisations › Dotations/);
    const [s2] = cancelDepreciation(s1, run.id, 'erreur de date');
    expect(s2.depreciationRuns.find((r) => r.id === run.id)?.status).toBe('cancelled');
    expect(yearDepreciation(s2, AUD, fy2026.id).reduce((a, r) => a + r.toPost, 0)).toBeCloseTo(run.total, 2);
    const [, again] = postDepreciation(s2, AUD, fy2026.id);
    expect(again.total).toBeCloseTo(run.total, 2);
    refused(() => cancelDepreciation(s2, run.id, 'x'), /déjà annulée/);
  });

  it("cancels a month's payroll, then the month posts again", () => {
    const run = base.payrollRuns.find((r) => r.entityId === AUD && r.status === 'posted' && r.month === '2026-09')!;
    const open = base.periods.find((p) => p.entityId === AUD && p.start <= run.date && run.date <= p.end)!;
    const s0 = setPeriodStatus(base, open.id, 'open');
    refused(() => reverseEntry(s0, run.journalEntryId!, TODAY, 'x', { fromJournals: true }), /RH › Paie/);
    refused(() => postPayroll(s0, AUD, '2026-09'), /déjà comptabilisée/);
    refused(() => cancelPayroll(s0, AUD, '2026-09', ' '), /motif/);
    const [s1, cancelled] = cancelPayroll(s0, AUD, '2026-09', 'salaire erroné');
    expect(cancelled.status).toBe('reversed');
    expect(s1.entries.find((e) => e.id === run.journalEntryId)?.status).toBe('reversed');
    const [, again] = postPayroll(s1, AUD, '2026-09');
    expect(again.status).toBe('posted');
  });
});

describe('employees', () => {
  it('numbers after the highest P-number, a leave date to come keeps the person active and paid to then', () => {
    const mine = base.employees.filter((e) => e.entityId === AUD);
    const gone = mine.find((e) => e.code === 'P002')!;
    const s0: State = { ...base, employees: base.employees.filter((e) => e.id !== gone.id) }; // a record deleted
    const [, added] = addEmployee(s0, { entityId: AUD, firstName: 'Awa', lastName: 'Ba', jobTitle: 'Consultante', department: 'Audit', category: 'senior', hireDate: TODAY, grossSalary: 300000 });
    expect(added.code).toBe(`P${String(Math.max(...mine.map((e) => Number(e.code.slice(1)))) + 1).padStart(3, '0')}`);

    const who = mine.find((e) => e.status === 'active')!;
    const [s1, leaving] = updateEmployee(base, who.id, { endDate: '2026-12-31' });
    expect(leaving.status).toBe('active');
    expect(simulatePayroll(s1, AUD, '2026-12').lines.some((l) => l.employeeId === who.id)).toBe(true);
    expect(simulatePayroll(s1, AUD, '2027-01').lines.some((l) => l.employeeId === who.id)).toBe(false);
    const [, left] = updateEmployee(base, who.id, { endDate: '2026-09-30' });
    expect(left.status).toBe('left');
    refused(() => updateEmployee(base, who.id, { endDate: '1990-01-01' }), /sortie ne précède pas/);
  });
});

describe('supplier invoices and VAT rules', () => {
  it("rejects only as who may approve (or who prepared it), on the floor's thresholds", () => {
    const supplier = base.suppliers.find((x) => x.entityId === AUD && x.active)!;
    const expense = base.accounts.find((a) => a.entityId === AUD && a.isPostable && a.kind === 'expense')!;
    const prepared = asRole(base, 'accountant', 'compta-1');
    const [s1, si] = createSupplierInvoice(prepared, { entityId: AUD, supplierId: supplier.id, supplierRef: 'T-0023', date: TODAY, currency: 'MRU', totalHt: 200000, taxCodeId: null, withholdingCodeId: null, expenseAccountId: expense.id, description: 'Test' });
    expect(si.approverRole).toBe('manager');
    refused(() => rejectSupplierInvoice(asRole(s1, 'accountant', 'compta-2'), si.id, 'non'), /réservé à un manager/);
    rejectSupplierInvoice(asRole(s1, 'accountant', 'compta-1'), si.id, 'retirée'); // the preparer withdraws it
    rejectSupplierInvoice(asRole(s1, 'manager', 'mgr-1'), si.id, 'non');

    const s2 = setAccountingOptions(base, AUD, { approvalManager: 250000, approvalPartner: 1000000 });
    expect(approvalThresholds(s2, AUD)).toEqual({ manager: 250000, partner: 1000000 });
    const [, below] = createSupplierInvoice(asRole(s2, 'accountant', 'compta-1'), { entityId: AUD, supplierId: supplier.id, supplierRef: 'T-0024', date: TODAY, currency: 'MRU', totalHt: 200000, taxCodeId: null, withholdingCodeId: null, expenseAccountId: expense.id, description: 'Test' });
    expect(below.approverRole).toBeNull();
    refused(() => setAccountingOptions(base, AUD, { approvalManager: 500000, approvalPartner: 100000 }), /au moins celui du manager/);
  });

  it('removes a VAT rule (the cell inherits again)', () => {
    const vat = base.taxCodes.find((t) => t.entityId === AUD && t.kind === 'vat')!;
    const s1 = setTaxRule(base, { entityId: AUD, regime: 'public', serviceCategory: 'IT', taxCodeId: vat.id });
    expect(s1.taxRules.some((r) => r.entityId === AUD && r.regime === 'public' && r.serviceCategory === 'IT')).toBe(true);
    const s2 = setTaxRule(s1, { entityId: AUD, regime: 'public', serviceCategory: 'IT', taxCodeId: null });
    expect(s2.taxRules.some((r) => r.entityId === AUD && r.regime === 'public' && r.serviceCategory === 'IT')).toBe(false);
  });
});

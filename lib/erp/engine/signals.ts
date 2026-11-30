import type { State, Id, Entity, Currency, ISODate, SalesInvoice } from './types'; // [bumex-one] Currency, ISODate, SalesInvoice: the group's figures converted
import { r2, sum } from './money';
import { cashPosition } from './bank';
import { aging } from './sales';
import { balanceByPrefix } from './ledger';
import { canSee } from './core';

export type Signal = 'good' | 'warn' | 'crit' | 'off';

export interface FloorSignals {
  entity: Entity;
  visible: boolean;
  cash: number;
  cashSignal: Signal;
  overdue: number;
  overdueCount: number;
  over90Count: number;
  overdueSignal: Signal;
  lateEngagements: number;
  engagements: number;
  engagementSignal: Signal;
  drafts: number;
  unmatchedBank: number;
  draftSignal: Signal;
  pendingApprovals: number;
  revenue: number; // posted revenue of the current fiscal year, functional currency
  result: number;
  receivables: number;
  payables: number;
}

export function floorSignals(state: State, entityId: Id): FloorSignals {
  const entity = state.entities.find((e) => e.id === entityId)!;
  const visible = canSee(state, entityId);
  const cash = cashPosition(state, entityId);
  const ag = aging(state, entityId);
  const eng = state.engagements.filter((e) => e.entityId === entityId && e.status === 'active');
  const late = eng.filter((e) => e.deadline < state.today).length;
  const drafts = state.entries.filter((e) => e.entityId === entityId && e.status === 'draft').length;
  const unmatchedBank = state.bankTransactions.filter((t) => t.status === 'unmatched' && state.bankAccounts.find((b) => b.id === t.bankAccountId)?.entityId === entityId).length;
  const pendingApprovals = state.supplierInvoices.filter((s) => s.entityId === entityId && s.status === 'pending_approval').length;
  const fy = state.fiscalYears.find((f) => f.entityId === entityId && state.today >= f.start && state.today <= f.end);
  const from = fy?.start;
  const revenue = r2(-balanceByPrefix7(state, entityId, from));
  const expenses = r2(balanceByPrefix(state, entityId, '6'));
  const result = r2(revenue - expenses);
  return {
    entity,
    visible,
    cash,
    cashSignal: !visible ? 'off' : cash >= entity.cashThreshold ? 'good' : cash >= entity.cashThreshold * 0.7 ? 'warn' : 'crit',
    overdue: ag.overdue,
    overdueCount: ag.overdueCount,
    over90Count: ag.over90Count,
    overdueSignal: !visible ? 'off' : ag.overdueCount === 0 ? 'good' : ag.over90Count > 0 || ag.overdueCount > 5 ? 'crit' : 'warn',
    lateEngagements: late,
    engagements: eng.length,
    engagementSignal: !visible ? 'off' : late === 0 ? 'good' : late > 3 ? 'crit' : 'warn',
    drafts,
    unmatchedBank,
    draftSignal: !visible ? 'off' : drafts + unmatchedBank === 0 ? 'good' : drafts + unmatchedBank > 10 ? 'warn' : 'warn',
    pendingApprovals,
    revenue,
    result,
    receivables: ag.total,
    payables: r2(-balanceByPrefix(state, entityId, '40')),
  };
}

function balanceByPrefix7(state: State, entityId: Id, from?: string): number {
  let b = 0;
  for (const e of state.entries) {
    if (e.entityId !== entityId || e.status === 'draft') continue;
    if (from && e.date < from) continue;
    for (const l of e.lines) {
      const a = state.accounts.find((x) => x.id === l.accountId);
      if (a && a.code.startsWith('7')) b = r2(b + l.debit - l.credit);
    }
  }
  return b;
}

export function allFloors(state: State): FloorSignals[] {
  return [...state.entities].sort((a, b) => a.floorOrder - b.floorOrder).map((e) => floorSignals(state, e.id));
}

// [bumex-one] The group's figures in the group's currency (OrgGroup.presentationCurrency, MRU): each floor's are in its
// own (BUMEX Maroc's in MAD), converted at the latest rate of the exchange-rate table on or before today (Réglages ›
// Taux de change), as fxRate reads it (a direct rate first, else the inverse). A floor without a rate, or one the
// person does not see (its rows are not sent: its figures would be zeros), is left out of the totals and said so on
// screen (2026-11-30: the MAD figures were added to the MRU ones as they were).
export interface GroupRate { from: Currency; to: Currency; rate: number; date: ISODate; source: string }

/** The rate fxRate would use from one currency to another on a date, with its date and source; null without one. */
export function fxQuote(state: State, from: Currency, to: Currency, date: ISODate): GroupRate | null {
  if (from === to) return null;
  const latest = <T extends { date: ISODate }>(list: T[]) => list.filter((r) => r.date <= date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const direct = latest(state.fxRates.filter((r) => r.from === from && r.to === to));
  if (direct) return { from, to, rate: direct.rate, date: direct.date, source: direct.source };
  const inverse = latest(state.fxRates.filter((r) => r.from === to && r.to === from));
  if (inverse && inverse.rate) return { from, to, rate: 1 / inverse.rate, date: inverse.date, source: inverse.source };
  return null;
}

export type GroupStanding = 'counted' | 'hidden' | 'no_rate';

export interface GroupFloor extends FloorSignals {
  /** counted in the totals; hidden: not seen by the person; no_rate: no rate to the group's currency */
  standing: GroupStanding;
  /** the rate used (null when the floor's currency is the group's, or without a rate) */
  rate: GroupRate | null;
  /** the floor's figures in the group's currency (null when not counted) */
  inGroup: { revenue: number; result: number; cash: number; overdue: number } | null;
}

export interface GroupFigures {
  floors: GroupFloor[];
  currency: Currency; // [bumex-one] the group's: every total below is in it
  rates: GroupRate[]; // [bumex-one] the rates used, one per currency converted
  sumRevenue: number;
  intercompanyRevenue: number;
  consolidatedRevenue: number;
  result: number;
  cash: number;
  overdue: number;
  overdueCount: number;
}

/** [bumex-one] The posted (or paid) sales invoices of a floor of the group to another (its customer is a group entity), the test floor's apart. */
export function intercompanyInvoices(state: State): SalesInvoice[] {
  const test = new Set(state.entities.filter((e) => e.isTest).map((e) => e.id));
  return state.salesInvoices.filter((i) => (i.status === 'posted' || i.status === 'paid') && !test.has(i.entityId) && !!state.customers.find((c) => c.id === i.customerId)?.groupEntityId);
}

export function groupFigures(state: State): GroupFigures {
  // [bumex-one] the test floor is no part of the group
  const currency: Currency = state.group?.presentationCurrency ?? 'MRU';
  const floors: GroupFloor[] = allFloors(state).filter((f) => !f.entity.isTest).map((f) => {
    const own = f.entity.functionalCurrency;
    const rate = fxQuote(state, own, currency, state.today);
    const standing: GroupStanding = !f.visible ? 'hidden' : own !== currency && !rate ? 'no_rate' : 'counted';
    const k = rate?.rate ?? 1;
    return { ...f, standing, rate: own === currency ? null : rate, inGroup: standing === 'counted' ? { revenue: r2(f.revenue * k), result: r2(f.result * k), cash: r2(f.cash * k), overdue: r2(f.overdue * k) } : null };
  });
  const counted = floors.filter((f) => f.standing === 'counted');
  const byId = new Map(counted.map((f) => [f.entity.id, f]));
  // an intercompany invoice's revenue (excl. tax, in its floor's currency at its own rate) comes off in the group's
  // currency, when its floor is counted
  const ic = sum(intercompanyInvoices(state).filter((i) => byId.has(i.entityId)).map((i) => r2(i.totalHt * i.fxRate * (byId.get(i.entityId)!.rate?.rate ?? 1))));
  const sumRevenue = sum(counted.map((f) => f.inGroup!.revenue));
  const rates = counted.map((f) => f.rate).filter((r): r is GroupRate => !!r).filter((r, i, all) => all.findIndex((x) => x.from === r.from) === i);
  return {
    floors, currency, rates, sumRevenue, intercompanyRevenue: ic, consolidatedRevenue: r2(sumRevenue - ic),
    result: sum(counted.map((f) => f.inGroup!.result)), cash: sum(counted.map((f) => f.inGroup!.cash)), overdue: sum(counted.map((f) => f.inGroup!.overdue)),
    overdueCount: counted.reduce((a, f) => a + f.overdueCount, 0),
  };
}

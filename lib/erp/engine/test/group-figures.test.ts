import { describe, it, expect } from 'vitest';
import { buildDemo, entityByCode, floorSignals, fxQuote, groupFigures, intercompanyInvoices, r2, sum, type State } from '..';

// [bumex-one] The holding's figures (Holding · consolidé): each floor's in the group's currency, BUMEX Maroc's MAD
// converted at the exchange-rate table's latest rate, a floor without a rate or not seen left out of the totals
// (audit of 2026-11-30, defects 31 and 34).
const TODAY = '2026-10-14';
const base = buildDemo(TODAY);
const MAR = entityByCode(base, 'MAR').id;
const AUD = entityByCode(base, 'AUD').id;

describe('the group figures', () => {
  it("are in the group's currency: BUMEX Maroc's MAD at the latest MAD → MRU rate", () => {
    const g = groupFigures(base);
    expect(g.currency).toBe('MRU');
    const mar = g.floors.find((f) => f.entity.id === MAR)!;
    expect(mar.standing).toBe('counted');
    expect(mar.rate).toEqual({ from: 'MAD', to: 'MRU', rate: 3.94, date: '2024-01-01', source: 'BAM' });
    const own = floorSignals(base, MAR);
    expect(own.cash).not.toBe(0);
    expect(mar.inGroup!.cash).toBe(r2(own.cash * 3.94));
    expect(mar.inGroup!.revenue).toBe(r2(own.revenue * 3.94));
    expect(g.rates).toEqual([mar.rate]);
    // an MRU floor at 1, no rate said
    const aud = g.floors.find((f) => f.entity.id === AUD)!;
    expect(aud.rate).toBeNull();
    expect(aud.inGroup!.cash).toBe(aud.cash);
    expect(g.cash).toBe(sum(g.floors.map((f) => f.inGroup!.cash)));
    expect(g.consolidatedRevenue).toBe(r2(g.sumRevenue - g.intercompanyRevenue));
  });

  it('takes the latest rate on or before today, the inverse one when only that is known', () => {
    const later: State = { ...base, fxRates: [...base.fxRates, { date: '2026-10-01', from: 'MAD', to: 'MRU', rate: 4, source: 'BAM' }, { date: '2026-12-01', from: 'MAD', to: 'MRU', rate: 9, source: 'BAM' }] };
    expect(fxQuote(later, 'MAD', 'MRU', TODAY)).toMatchObject({ rate: 4, date: '2026-10-01' });
    const inverse: State = { ...base, fxRates: [{ date: '2026-01-01', from: 'MRU', to: 'MAD', rate: 0.25, source: 'BCM' }] };
    expect(fxQuote(inverse, 'MAD', 'MRU', TODAY)).toMatchObject({ rate: 4, date: '2026-01-01', source: 'BCM' });
    expect(fxQuote(base, 'MRU', 'MRU', TODAY)).toBeNull();
  });

  it('leaves a floor without a rate out of the totals, never adding its MAD as MRU', () => {
    const none: State = { ...base, fxRates: base.fxRates.filter((r) => r.from !== 'MAD' && r.to !== 'MAD') };
    const g = groupFigures(none);
    const mar = g.floors.find((f) => f.entity.id === MAR)!;
    expect(mar.standing).toBe('no_rate');
    expect(mar.inGroup).toBeNull();
    const withRate = groupFigures(base);
    expect(g.cash).toBe(r2(withRate.cash - withRate.floors.find((f) => f.entity.id === MAR)!.inGroup!.cash));
    expect(g.rates).toEqual([]);
  });

  it('leaves the floors the person does not see out of the totals', () => {
    const scoped: State = { ...base, session: { ...base.session, role: 'accountant', entityIds: [AUD] } };
    const g = groupFigures(scoped);
    expect(g.floors.filter((f) => f.standing === 'counted').map((f) => f.entity.id)).toEqual([AUD]);
    expect(g.floors.filter((f) => f.standing === 'hidden').length).toBe(g.floors.length - 1);
    expect(g.cash).toBe(floorSignals(scoped, AUD).cash);
  });

  it('eliminates the intercompany revenue of the floors counted', () => {
    const g = groupFigures(base);
    expect(g.intercompanyRevenue).toBe(sum(intercompanyInvoices(base).map((i) => r2(i.totalHt * i.fxRate))));
    expect(intercompanyInvoices(base).length).toBeGreaterThan(0);
  });
});

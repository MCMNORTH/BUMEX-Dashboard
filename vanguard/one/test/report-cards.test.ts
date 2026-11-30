import { describe, expect, it } from 'vitest';

import { buildDemo, entityByCode, type State } from '@/lib/erp/engine';
import { reportCardAccess } from '../report-cards';

const base = buildDemo('2026-11-30');
const AUD = entityByCode(base, 'AUD').id;
const HOLD = entityByCode(base, 'HOLD').id;
const as = (role: State['session']['role'], modules: string[] | '*', entityIds: string[] | '*' = [AUD]): State => ({ ...base, session: { ...base.session, role, modules, entityIds, entityModules: undefined } });

describe("the Reports room's management cards (one/report-cards.ts)", () => {
  it('open the rooms open to the person, and hide the others (no figure counted from rows never sent)', () => {
    const staff = as('staff', ['clients', 'missions', 'tasks']);
    expect(reportCardAccess(staff, AUD, 'clients', 'aging')).toBe('open');
    expect(reportCardAccess(staff, AUD, 'missions', 'billing')).toBe('open');
    expect(reportCardAccess(staff, AUD, 'settings', 'history')).toBe('open');
    expect(reportCardAccess(staff, AUD, 'accounting', 'tb')).toBe('hidden');
    expect(reportCardAccess(staff, AUD, 'bank', 'forecast')).toBe('hidden');
    expect(reportCardAccess(staff, AUD, 'hr', 'statements')).toBe('hidden');
  });

  it('keep the pay card for the HR module (the People tab is everyone’s)', () => {
    expect(reportCardAccess(as('staff', ['hr', 'missions']), AUD, 'hr', 'statements')).toBe('open');
    expect(reportCardAccess(as('staff', ['missions']), AUD, 'hr', 'people')).toBe('open');
  });

  it('show the Reports module the figures, read only, but never the pay', () => {
    const reports = as('staff', ['reports', 'missions', 'tasks'], '*');
    expect(reportCardAccess(reports, AUD, 'accounting', 'tb')).toBe('read');
    expect(reportCardAccess(reports, AUD, 'tax', 'summary')).toBe('read');
    expect(reportCardAccess(reports, AUD, 'hr', 'statements')).toBe('hidden');
  });

  it('show the consolidated dashboard only to who may open the holding’s view', () => {
    expect(reportCardAccess(base, AUD, 'penthouse')).toBe('open');
    expect(reportCardAccess(base, HOLD, 'penthouse')).toBe('open');
    expect(reportCardAccess(as('manager', '*', '*'), AUD, 'penthouse')).toBe('hidden');
    expect(reportCardAccess(as('staff', ['reports'], '*'), HOLD, 'penthouse')).toBe('hidden');
  });
});

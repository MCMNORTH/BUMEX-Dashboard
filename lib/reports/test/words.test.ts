import { describe, expect, it } from 'vitest';

import {
  addDays, dayOf, defaultRange, formatDay, formatMoment, healthLabel, inPeriod, isDay, REPORT_TITLES, reportProblem, safeTimeZone, sayIn, textReport,
} from '../words';

const fr = sayIn('fr');
const en = sayIn('en');

describe("the activity reports' dates (lib/reports/words.ts)", () => {
  it('say a day as the person reads it: 30/11/2026, "30 Nov 2026"', () => {
    expect(formatDay('2026-11-30', 'fr')).toBe('30/11/2026');
    expect(formatDay('2026-11-03', 'en')).toBe('3 Nov 2026');
    expect(formatDay(null, 'fr')).toBe('—');
    expect(formatDay('not a date', 'en')).toBe('—');
  });

  it("take a moment's day and time in the person's time zone, not UTC's", () => {
    expect(dayOf('2026-11-29T23:30:00Z', 'Africa/Casablanca')).toBe('2026-11-30');
    expect(dayOf('2026-11-29T23:30:00Z', 'Africa/Nouakchott')).toBe('2026-11-29');
    expect(formatMoment('2026-11-30T13:05:00Z', 'fr', 'Africa/Casablanca')).toBe('30/11/2026 à 14:05');
    expect(formatMoment('2026-11-30T13:05:00Z', 'en', 'Africa/Nouakchott')).toBe('30 Nov 2026, 13:05');
    expect(inPeriod('2026-11-29T23:30:00Z', '2026-11-30', '2026-11-30', 'Africa/Casablanca')).toBe(true);
    expect(inPeriod('2026-11-29T23:30:00Z', '2026-11-30', '2026-11-30', 'Africa/Nouakchott')).toBe(false);
    expect(inPeriod('2026-11-30', '2026-11-24', '2026-11-30')).toBe(true);
  });

  it("fill a template's natural period on the calendar, with no time zone shift", () => {
    expect(defaultRange('daily_individual', '2026-11-30')).toEqual({ startDate: '2026-11-30', endDate: '2026-11-30' });
    expect(defaultRange('weekly_team', '2026-11-30')).toEqual({ startDate: '2026-11-24', endDate: '2026-11-30' });
    expect(defaultRange('project_progress', '2026-03-05')).toEqual({ startDate: '2026-02-20', endDate: '2026-03-05' });
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('know a real day and a real time zone', () => {
    expect(isDay('2026-02-29')).toBe(false);
    expect(isDay('2028-02-29')).toBe(true);
    expect(safeTimeZone('Africa/Casablanca')).toBe('Africa/Casablanca');
    expect(safeTimeZone('Mars/Olympus')).toBeUndefined();
  });
});

describe('what a report needs before it is generated', () => {
  const ok = { type: 'project_status' as const, startDate: '2026-11-24', endDate: '2026-11-30', projectId: 'p', clientId: '' };
  it('says what is missing, in the person’s language', () => {
    expect(reportProblem(ok, fr)).toBeNull();
    expect(reportProblem({ ...ok, projectId: '' }, fr)).toBe('Choisissez une mission.');
    expect(reportProblem({ ...ok, type: 'client_relationship', projectId: '' }, en)).toBe('Choose a client.');
    expect(reportProblem({ ...ok, startDate: '2026-12-01' }, en)).toBe('The start date is after the end date.');
    expect(reportProblem({ ...ok, endDate: '' }, fr)).toBe('Indiquez les dates du rapport.');
    expect(reportProblem({ ...ok, type: '' }, fr)).toBe('Choisissez un modèle.');
  });
});

describe("a report's words", () => {
  it('say « mission », never "project"', () => {
    for (const [frTitle, enTitle] of Object.values(REPORT_TITLES)) {
      expect(frTitle).not.toMatch(/projet/i);
      expect(enTitle).not.toMatch(/project/i);
    }
  });

  it('name the health, not its code', () => {
    expect(healthLabel('at_risk', fr)).toBe('À risque');
    expect(healthLabel('attention_needed', en)).toBe('Needs attention');
  });

  it('copy as text in the person’s language, with a readable "generated" time', () => {
    const doc = { type: 'weekly_team' as const, title: 'Rapport d’équipe hebdomadaire', subtitle: 'Du 24/11/2026 au 30/11/2026', scopeLabel: 'L’équipe visible', generatedAt: '2026-11-30T13:05:00Z', summary: '2 éléments terminés.', sections: [{ key: 'blockers' as const, title: 'Blocages', items: [] }] };
    const text = textReport(doc, 'fr', 'Africa/Nouakchott');
    expect(text).toContain('Périmètre : L’équipe visible');
    expect(text).toContain('Généré le 30/11/2026 à 13:05');
    expect(text).toContain('- Rien à signaler dans cette section.');
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
    expect(textReport({ ...doc, sections: [] }, 'en', 'Africa/Nouakchott')).toContain('Generated 30 Nov 2026, 13:05');
  });
});

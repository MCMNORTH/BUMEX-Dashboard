import { describe, expect, it } from 'vitest';

import { alerts, buildDemo } from '@/lib/erp/engine';
import { ALERT_PAGE, alertText } from '../alert-text';

const fr = (a: string) => a;
const en = (_: string, b: string) => b;

describe("the floor's alerts on the Overview page", () => {
  it('says every alert the engine raises in English, and knows where each is handled', () => {
    const state = buildDemo('2026-10-14');
    const all = alerts(state);
    expect(all.length).toBeGreaterThan(3);
    for (const a of all) {
      expect(alertText(a, fr)).toBe(a.text);
      const english = alertText(a, en);
      expect(english).not.toBe(a.text);
      expect(english).not.toMatch(/[éèà]|factures?|écritures?|à /);
      expect(ALERT_PAGE[a.code]).toBeDefined();
    }
  });

  it('keeps the figures inside', () => {
    expect(alertText({ code: 'overdue', text: '7 factures en retard · 2 > 90 j', count: 7, kind: 'crit' }, en)).toBe('7 overdue invoices · 2 over 90 days');
    expect(alertText({ code: 'cash', text: 'Trésorerie sous le seuil (64 %)', count: 1, kind: 'crit' }, en)).toBe('Cash below the threshold (64 %)');
    expect(alertText({ code: 'payroll', text: 'Paie 2026-09 non comptabilisée', count: 1, kind: 'warn' }, en)).toBe('Payroll 2026-09 not posted');
    expect(alertText({ code: 'drafts', text: '1 écriture en brouillon', count: 1, kind: 'warn' }, en)).toBe('1 draft entry');
  });
});

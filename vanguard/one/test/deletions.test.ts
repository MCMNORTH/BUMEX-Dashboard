import { describe, expect, it } from 'vitest';
import { deciderName, decisionNote, deletionWhen } from '../deletions';
import { tableLabel, valueLabel } from '../labels';
import { makeT } from '../../i18n';
import { erpRoleLabels } from '@/lib/erp/config';

const fr = (a: string) => a;
const en = (_: string, b: string) => b;

// Settings › Deletion requests (2026-11-30, finding 45): no raw table, date, id or engine note
describe('a deletion request for people', () => {
  it('says a moment as people read it, in their language and time zone', () => {
    expect(deletionWhen('2026-11-29T09:05:00Z', 'fr', 'Europe/Paris')).toBe('29 nov. 2026, 10:05');
    expect(deletionWhen('2026-11-29T09:05:00Z', 'en', 'UTC')).toBe('29 Nov 2026, 09:05');
    expect(deletionWhen('2026-11-29', 'fr')).toBe('29 nov. 2026');
    expect(deletionWhen(undefined, 'fr')).toBe('');
    expect(deletionWhen('not a date', 'en')).toBe('');
  });

  it("names the table, the decider and the engine's notes", () => {
    expect(tableLabel('sales_invoice', fr)).toBe('Facture');
    expect(tableLabel('supplier', en)).toBe('Supplier');
    const me = { id: 'u-me', name: 'Awa Sy' };
    expect(deciderName({ decidedBy: 'u-2', decidedByName: 'Sidi Ba' }, me)).toBe('Sidi Ba');
    expect(deciderName({ decidedBy: 'u-me' }, me)).toBe('Awa Sy');
    expect(deciderName({ decidedBy: '3f0e2a8c-0000-4000-8000-000000000000' }, me)).toBe('');
    expect(decisionNote('supprimé directement', en)).toBe('deleted directly');
    expect(decisionNote('délettrage', fr)).toBe('délettrage');
    expect(decisionNote('doublon', en)).toBe('doublon');
  });
});

// finding 44: one dictionary of the roles' names, wherever a role is shown
describe("the roles' names", () => {
  it('are the same in Settings, Permissions and History', () => {
    for (const lang of ['fr', 'en'] as const) {
      const t = makeT(lang);
      const say = lang === 'fr' ? fr : en;
      for (const [role, name] of Object.entries(erpRoleLabels)) {
        expect(t(role)).toBe(name[lang]);
        expect(valueLabel('role', role, say)).toBe(name[lang]);
      }
    }
    expect(makeT('fr')('admin')).toBe('Administrateur');
    expect(makeT('en')('raf')).toBe('Finance & administration lead');
  });
});

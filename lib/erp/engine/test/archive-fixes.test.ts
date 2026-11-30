import { describe, it, expect } from 'vitest';
import {
  buildDemo, entityByCode, archiveRows, archiveStatus, archiveQueue, archiveEngagement, retrieveArchive, returnArchive, destroyArchive, addDays, DomainError, type State,
} from '..';

// [bumex-one] The archives' fixes of 2026-11-29 (audit, part 14): a box left on the rack past its retention is « Fin de
// conservation » by its date (defect 43), and a partner, an administrator or the finance lead may destroy it (defect 44);
// archiving records its kind, number of boxes, retention and notes, within what the database keeps (defect 48).
const TODAY = '2026-10-14';
const base = buildDemo(TODAY);
const AUD = entityByCode(base, 'AUD').id;
const refused = (f: () => unknown, pattern: RegExp) => {
  try { f(); } catch (err) { expect(err).toBeInstanceOf(DomainError); expect((err as Error).message).toMatch(pattern); return; }
  throw new Error('not refused');
};
const asRole = (s: State, role: State['session']['role']): State => ({ ...s, session: { ...s.session, role } });
// a day after every archived box's retention date but the destroyed ones: the rack as it stands years later
const archived = archiveRows(base, AUD, { status: 'archived' });
const box = archived[0].record;
const later = (s: State, days: number): State => ({ ...s, today: addDays(box.retentionUntil, days) });

describe('a box past its retention, on the rack', () => {
  it('reads as « Fin de conservation » from its retention date, though its row still says archived', () => {
    expect(box.status).toBe('archived');
    expect(archiveStatus(box, addDays(box.retentionUntil, -1))).toBe('archived');
    expect(archiveStatus(box, box.retentionUntil)).toBe('pending_destruction');
    expect(archiveStatus({ ...box, status: 'retrieved' }, box.retentionUntil)).toBe('retrieved');
    expect(archiveStatus({ ...box, status: 'destroyed' }, box.retentionUntil)).toBe('destroyed');
    // a row marked pending whose date has not come is still archived: the date decides, both ways
    expect(archiveStatus({ ...box, status: 'pending_destruction' }, addDays(box.retentionUntil, -1))).toBe('archived');
  });

  it('is listed under « Fin de conservation », not « Archivé », with its status on the row', () => {
    const s = later(base, 0);
    const pending = archiveRows(s, AUD, { status: 'pending_destruction' });
    expect(pending.map((r) => r.record.id)).toContain(box.id);
    expect(pending.every((r) => r.status === 'pending_destruction')).toBe(true);
    expect(archiveRows(s, AUD, { status: 'archived' }).map((r) => r.record.id)).not.toContain(box.id);
    // still on the rack (the default list), and before its date where it was
    expect(archiveRows(s, AUD).find((r) => r.record.id === box.id)?.status).toBe('pending_destruction');
    expect(archiveRows(base, AUD).find((r) => r.record.id === box.id)?.status).toBe('archived');
  });

  it('may be destroyed by a partner, an administrator or the finance lead, and by no one else', () => {
    const s = later(base, 1);
    for (const role of ['partner', 'admin', 'raf'] as const) {
      const [s1, gone] = destroyArchive(asRole(s, role), box.id);
      expect(gone.status).toBe('destroyed');
      expect(s1.engagements.find((e) => e.id === box.engagementId)?.archiveId).toBeUndefined();
    }
    for (const role of ['manager', 'accountant', 'staff'] as const) refused(() => destroyArchive(asRole(s, role), box.id), /associé/);
    refused(() => destroyArchive(asRole(base, 'partner'), box.id), /Conservation en cours/);
  });

  it('is destroyed only while on the rack: a box taken out is put back first, a destroyed one stays destroyed', () => {
    const s = asRole(later(base, 1), 'partner');
    const [out] = retrieveArchive(s, box.id, 'M.K.');
    refused(() => destroyArchive(out, box.id), /pas sur le rayonnage/);
    const [back, rec] = returnArchive(out, box.id);
    expect(rec.status).toBe('pending_destruction');
    const [gone] = destroyArchive(back, box.id);
    refused(() => destroyArchive(gone, box.id), /pas sur le rayonnage/);
  });
});

describe('archiving a file', () => {
  const engagement = archiveQueue(base, AUD)[0];

  it('records its kind, its number of boxes, its retention and its notes', () => {
    const [, rec] = archiveEngagement(base, { engagementId: engagement.id, kind: 'box', boxCount: 3, retentionYears: 5, notes: '  Liasse fiscale, confirmations  ' });
    expect(rec).toMatchObject({ kind: 'box', boxCount: 3, notes: 'Liasse fiscale, confirmations', retentionUntil: addDays(TODAY, Math.round(5 * 365.25)) });
    const [, binder] = archiveEngagement(base, { engagementId: engagement.id, kind: 'binder', notes: '   ' });
    expect(binder).toMatchObject({ kind: 'binder', boxCount: 1, notes: undefined, retentionUntil: addDays(TODAY, Math.round(10 * 365.25)) });
  });

  it('refuses what the database would not keep', () => {
    for (const boxCount of [0, -1, 1.5, 100]) refused(() => archiveEngagement(base, { engagementId: engagement.id, boxCount }), /Nombre de boîtes/);
    for (const retentionYears of [0, 2.5, 100]) refused(() => archiveEngagement(base, { engagementId: engagement.id, retentionYears }), /Durée de conservation/);
    refused(() => archiveEngagement(base, { engagementId: engagement.id, notes: 'x'.repeat(2001) }), /Notes/);
  });
});

import type { State, Id, ISODate, ArchiveRecord, ArchiveKind, ArchiveStatus, Engagement, Customer } from './types';
import { DomainError } from './types';
import { nextId, nextNumber, audit, PARTNER_ROLES } from './core';
import { addDays } from './money';

// The archive rack of the clients room is a physical interface to these records: every box or binder on it
// is one ArchiveRecord, placed by (bay, shelf, slot). The geometry below is shared with the 3D scene.
export const RACK = { bays: 3, shelves: 5, slotsPerShelf: 4 } as const;
export const RACK_CAPACITY = RACK.bays * RACK.shelves * RACK.slotsPerShelf;

export interface ArchiveInput {
  engagementId: Id;
  date?: ISODate;
  kind?: ArchiveKind;
  boxCount?: number;
  retentionYears?: number; // 10 by default: statutory retention of accounting records in Mauritania and Morocco
  notes?: string;
  label?: string;
  status?: ArchiveStatus;
  retrievedBy?: string;
  retrievedAt?: ISODate;
}

export function slotKey(bay: number, shelf: number, slot: number): string {
  return `${bay}-${shelf}-${slot}`;
}

// Fill order reads like a page: top shelf of bay A left → right, then bay B, bay C, then the next shelf down.
// Boxes therefore sit in archive-date order; destroyed boxes free their slot for the next file.
export function nextFreeSlot(state: State, entityId: Id): { bay: number; shelf: number; slot: number } | null {
  const used = new Set(state.archives.filter((a) => a.entityId === entityId && a.status !== 'destroyed').map((a) => slotKey(a.bay, a.shelf, a.slot)));
  for (let shelf = 1; shelf <= RACK.shelves; shelf++)
    for (let bay = 1; bay <= RACK.bays; bay++)
      for (let slot = 1; slot <= RACK.slotsPerShelf; slot++) if (!used.has(slotKey(bay, shelf, slot))) return { bay, shelf, slot };
  return null;
}

export function archiveEngagement(state: State, input: ArchiveInput): [State, ArchiveRecord] {
  const eng = state.engagements.find((e) => e.id === input.engagementId);
  if (!eng) throw new DomainError('engagement_missing', 'Mission inconnue');
  if (eng.status !== 'completed') throw new DomainError('not_completed', 'Seule une mission terminée peut être archivée');
  if (eng.archiveId && state.archives.some((a) => a.id === eng.archiveId && a.status !== 'destroyed')) throw new DomainError('already_archived', 'Cette mission est déjà sur le rayonnage');
  // [bumex-one] what the archiving form records (audit 2026-11-29, defect 48): within what the database keeps
  // (erp.archive_record: box_count > 0, retention_until > archived_at)
  const boxCount = input.boxCount ?? 1;
  if (!Number.isInteger(boxCount) || boxCount < 1 || boxCount > 99) throw new DomainError('archive_boxes', 'Nombre de boîtes : un entier de 1 à 99');
  const retentionYears = input.retentionYears ?? 10;
  if (!Number.isInteger(retentionYears) || retentionYears < 1 || retentionYears > 99) throw new DomainError('archive_retention', 'Durée de conservation : un nombre entier de 1 à 99 ans');
  const notes = input.notes?.trim() || undefined;
  if (notes && notes.length > 2000) throw new DomainError('archive_notes', 'Notes : 2000 caractères au plus');
  const place = nextFreeSlot(state, eng.entityId);
  if (!place) throw new DomainError('rack_full', 'Rayonnage complet : détruire des boîtes en fin de conservation ou ajouter une baie');
  const date = input.date ?? state.today;
  const [s1, reference] = nextNumber(state, eng.entityId, 'archive', '', date, 'ARC-{YYYY}-{SEQ4}', 'year');
  const [s2, id] = nextId(s1, 'arc');
  const customer = s2.customers.find((c) => c.id === eng.customerId);
  const record: ArchiveRecord = {
    id,
    entityId: eng.entityId,
    engagementId: eng.id,
    reference,
    archivedAt: date,
    retentionUntil: addDays(date, Math.round(retentionYears * 365.25)), // [bumex-one] checked above
    status: input.status ?? 'archived',
    ...place,
    kind: input.kind ?? 'box',
    label: input.label ?? `${eng.code} · ${customer?.name ?? ''}`.trim(),
    boxCount, // [bumex-one] checked above
    notes, // [bumex-one] trimmed, none when blank
    retrievedBy: input.retrievedBy,
    retrievedAt: input.retrievedAt,
  };
  const s3: State = { ...s2, archives: [...s2.archives, record], engagements: s2.engagements.map((e) => (e.id === eng.id ? { ...e, archiveId: id } : e)) };
  return [audit(s3, 'archive', id, 'I', `Dossier archivé · ${reference} · ${eng.name}`, eng.entityId), record];
}

function patchArchive(state: State, id: Id, patch: Partial<ArchiveRecord>, summary: string): [State, ArchiveRecord] {
  const a = state.archives.find((x) => x.id === id);
  if (!a) throw new DomainError('archive_missing', 'Boîte d\'archives inconnue');
  const next = { ...a, ...patch };
  return [audit({ ...state, archives: state.archives.map((x) => (x.id === id ? next : x)) }, 'archive', id, 'U', summary, a.entityId), next];
}

// A box taken off the rack for consultation: it keeps its slot, the slot shows as empty with a tag.
export function retrieveArchive(state: State, id: Id, by?: string): [State, ArchiveRecord] {
  const a = state.archives.find((x) => x.id === id);
  if (!a) throw new DomainError('archive_missing', 'Boîte d\'archives inconnue');
  if (a.status !== 'archived' && a.status !== 'pending_destruction') throw new DomainError('archive_state', 'Cette boîte n\'est pas sur le rayonnage');
  return patchArchive(state, id, { status: 'retrieved', retrievedBy: by ?? state.session.actorName, retrievedAt: state.today }, `Boîte sortie · ${a.reference}`);
}

export function returnArchive(state: State, id: Id): [State, ArchiveRecord] {
  const a = state.archives.find((x) => x.id === id);
  if (!a) throw new DomainError('archive_missing', 'Boîte d\'archives inconnue');
  if (a.status !== 'retrieved') throw new DomainError('archive_state', 'Cette boîte n\'est pas sortie');
  const status: ArchiveStatus = a.retentionUntil <= state.today ? 'pending_destruction' : 'archived';
  return patchArchive(state, id, { status, retrievedBy: undefined, retrievedAt: undefined }, `Boîte remise en place · ${a.reference}`);
}

export function destroyArchive(state: State, id: Id): [State, ArchiveRecord] {
  const a = state.archives.find((x) => x.id === id);
  if (!a) throw new DomainError('archive_missing', 'Boîte d\'archives inconnue');
  // [bumex-one] only a box on the rack (a box taken out is put back first; a destroyed one is gone), as the screen offers it
  if (a.status === 'retrieved' || a.status === 'destroyed') throw new DomainError('archive_state', 'Cette boîte n\'est pas sur le rayonnage');
  if (a.retentionUntil > state.today) throw new DomainError('retention', `Conservation en cours jusqu'au ${a.retentionUntil}`);
  if (!PARTNER_ROLES.includes(state.session.role)) throw new DomainError('forbidden', "Seul un associé, le RAF ou l'administrateur peut autoriser une destruction"); // [bumex-one] PARTNER_ROLES, as the button
  const [s, rec] = patchArchive(state, id, { status: 'destroyed' }, `Boîte détruite · ${a.reference}`);
  return [{ ...s, engagements: s.engagements.map((e) => (e.id === a.engagementId ? { ...e, archiveId: undefined } : e)) }, rec];
}

// [bumex-one] A box's status as of `today` (audit 2026-11-29, defect 43): a box on the rack is « Fin de conservation »
// (pending_destruction) once its retention date has come, « Archivé » before, whatever its row says (nothing moves the
// row on that day; only putting a box back did). The list, its filters, the « Détruire » button and destroyArchive
// all go by the date.
export function archiveStatus(record: Pick<ArchiveRecord, 'status' | 'retentionUntil'>, today: ISODate): ArchiveStatus {
  if (record.status !== 'archived' && record.status !== 'pending_destruction') return record.status;
  return record.retentionUntil <= today ? 'pending_destruction' : 'archived';
}

export interface ArchiveRow {
  record: ArchiveRecord;
  status: ArchiveStatus; // [bumex-one] archiveStatus(record, today)
  engagement: Engagement;
  customer?: Customer;
  year: string;
}

export interface ArchiveFilter {
  q?: string;
  status?: ArchiveStatus | 'all';
  year?: string;
  kind?: ArchiveKind | 'all';
  customerId?: Id;
}

export function archiveRows(state: State, entityId: Id, filter: ArchiveFilter = {}): ArchiveRow[] {
  const q = (filter.q ?? '').trim().toLowerCase();
  const rows: ArchiveRow[] = [];
  for (const record of state.archives) {
    if (record.entityId !== entityId) continue;
    const status = archiveStatus(record, state.today); // [bumex-one] by the retention date
    if (filter.status && filter.status !== 'all' && status !== filter.status) continue;
    if (!filter.status && status === 'destroyed') continue;
    if (filter.kind && filter.kind !== 'all' && record.kind !== filter.kind) continue;
    const engagement = state.engagements.find((e) => e.id === record.engagementId);
    if (!engagement) continue;
    if (filter.customerId && engagement.customerId !== filter.customerId) continue;
    const customer = state.customers.find((c) => c.id === engagement.customerId);
    const year = record.archivedAt.slice(0, 4);
    if (filter.year && year !== filter.year) continue;
    if (q) {
      // [bumex-one] the kind in both languages (engagement.kind is the database's French text)
      const kindEn = ({ client_mission: 'client mission', institutional_partnership: 'institutional partnership', internal_product: 'internal product', internal_tool: 'internal tool' } as Record<string, string>)[(engagement as { projectKind?: string }).projectKind ?? ''] ?? '';
      const hay = `${record.reference} ${record.label} ${engagement.code} ${engagement.name} ${engagement.kind} ${kindEn} ${customer?.name ?? ''} ${record.notes ?? ''}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    rows.push({ record, status, engagement, customer, year }); // [bumex-one] status
  }
  return rows.sort((a, b) => a.record.bay - b.record.bay || a.record.shelf - b.record.shelf || a.record.slot - b.record.slot);
}

export interface RackLayout {
  bays: number;
  shelves: number;
  slotsPerShelf: number;
  capacity: number;
  used: number;
  items: ArchiveRow[]; // everything physically on the rack (retrieved boxes keep their slot and are drawn as a tag)
  years: string[];
}

export function rackLayout(state: State, entityId: Id): RackLayout {
  const items = archiveRows(state, entityId).filter((r) => r.record.status !== 'destroyed');
  return {
    ...RACK,
    capacity: RACK_CAPACITY,
    used: items.length,
    items,
    years: [...new Set(items.map((r) => r.year))].sort(),
  };
}

// Engagements that are finished and still on a desk: the "à archiver" queue.
export function archiveQueue(state: State, entityId: Id): Engagement[] {
  return state.engagements.filter((e) => e.entityId === entityId && e.status === 'completed' && !e.archiveId);
}

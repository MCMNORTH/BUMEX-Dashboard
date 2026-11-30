import { useMemo, useState, type KeyboardEvent } from 'react'; // [bumex-one] KeyboardEvent
import { archiveRows, archiveQueue, rackLayout, retrieveArchive, returnArchive, destroyArchive, fmtDate, fmt, RACK_CAPACITY, PARTNER_ROLES, type Id, type ArchiveStatus, type ArchiveKind, type Engagement } from '@bumex/domain'; // [bumex-one] PARTNER_ROLES, Engagement; archiveEngagement is the dialog's
import { useStore } from '../../store';
import { Chip, Icon, Tabs } from '../common'; // [bumex-one] Tabs
import { confirmAsk } from '../../one/ask'; // [bumex-one] Fluent's dialog, not the browser's (2026-11-20)
import { DocumentsTab } from '../../one/Documents'; // [bumex-one] BUMEX One's documents
import { useSay } from '../../one/say'; // [bumex-one]
import { ArchiveDialog, boxesText } from '../../one/ArchiveBox'; // [bumex-one] archiving with its kind, boxes, retention and notes (2026-11-29)
import { kindLabel, type Mission } from '../../one/Missions'; // [bumex-one] the mission's kind, in the person's language
import { useBackLayer } from '../../one/back'; // [bumex-one] Escape and Back close the open box
import { useRoomTab } from '../../one/room-tab'; // [bumex-one] a part picked is the room's tab, ui.tab (2026-11-30)
// [bumex-one] bilingual: every text follows the person's language, say('français', 'English') (vanguard/one/say.ts, 2026-11-21)

// The archive module: the boxes on the rack, as a list. Selecting a row (click, or Enter on it) shows its box at the
// side; Escape or Back closes it. Actions change the records, so the rack's count changes too.
// [bumex-one] the 3D rack this list mirrored is retired (2026-11-28): the list is the rack now

const STATUS_KIND: Record<ArchiveStatus, 'good' | 'warn' | 'crit' | 'dim'> = { archived: 'good', retrieved: 'warn', pending_destruction: 'crit', destroyed: 'dim' };
import { Select } from '../Select';
import { PageRefresh } from '../../one/PageRefresh'; // [bumex-one] ↻ at the right of the header (2026-11-22)

const ARCHIVES_TABS = ['boxes', 'documents'] as const; // [bumex-one] the parts a link may ask for (2026-11-30)

export function ArchivesPanel({ entityId, compact = false, initialTab }: { entityId: Id; compact?: boolean; initialTab?: string | null }) { // [bumex-one] initialTab
  const { state, t, apply, ui, setUi, openRoom, openArchive } = useStore();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<ArchiveStatus | 'all' | ''>('');
  const [year, setYear] = useState('');
  const [kind, setKind] = useState<ArchiveKind | 'all'>('all');
  const [archiving, setArchiving] = useState<Engagement | null>(null); // [bumex-one] the file being archived (ArchiveDialog), each its own kind
  const rows = useMemo(() => archiveRows(state, entityId, { q, status: status === '' ? undefined : status, year: year || undefined, kind }), [state, entityId, q, status, year, kind]);
  const layout = useMemo(() => rackLayout(state, entityId), [state, entityId]);
  const queue = useMemo(() => archiveQueue(state, entityId), [state, entityId]);
  const years = useMemo(() => [...new Set(archiveRows(state, entityId, { status: 'all' }).map((r) => r.year))].sort().reverse(), [state, entityId]);
  const sel = rows.find((r) => r.record.id === ui.archiveId) ?? archiveRows(state, entityId, { status: 'all' }).find((r) => r.record.id === ui.archiveId) ?? null;
  const statusLabel = (s: ArchiveStatus) => t(`arc_${s === 'archived' ? 'archived' : s === 'retrieved' ? 'retrieved' : s === 'pending_destruction' ? 'pending' : 'destroyed'}`);
  const place = (r: { bay: number; shelf: number; slot: number }) => `${r.bay}·${r.shelf}·${r.slot}`;
  const isPartner = PARTNER_ROLES.includes(state.session.role); // [bumex-one] as destroyArchive: admin, partner and raf
  const openEngagement = (id: Id) => { setUi({ focusEngagementId: id }); openRoom('missions'); };
  // [bumex-one] two parts: the boxes, as delivered, and BUMEX One's documents (vanguard/one/Documents.tsx)
  const say = useSay();
  const [part, setPart] = useRoomTab<'boxes' | 'documents'>('archives', initialTab, ARCHIVES_TABS, 'boxes'); // [bumex-one] ?tab=boxes too; a part picked is the room's (ui.tab, 2026-11-30)
  // [bumex-one] an open box is a layer: Escape (ui/Header.tsx) and Back close it, the room stays (one/back.ts)
  useBackLayer(Boolean(sel) && part === 'boxes', () => openArchive(null));
  const pick = (id: Id) => (e: KeyboardEvent) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openArchive(id); } }; // [bumex-one] rows from the keyboard
  const parts = compact ? null : <Tabs tabs={[{ id: 'boxes' as const, label: say('Boîtes', 'Boxes') }, { id: 'documents' as const, label: 'Documents' }]} value={part} onChange={setPart} />;
  if (part === 'documents' && !compact) return (<><div className="sheet-head"><h1>{t('arc_title')}</h1>{parts}<PageRefresh /></div><div className="sheet-body"><DocumentsTab /></div></>);
  return (
    <>
      <div className="sheet-head">
        <h1>{t('arc_title')}</h1>
        {parts}
        <span className="muted small">{layout.used} / {RACK_CAPACITY} {t('arc_used')}</span>
        <PageRefresh />
      </div>
      <div className="sheet-body">
        <div className="toolbar">
          <div className="search" style={{ maxWidth: 360, flex: '1 1 220px' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.3-4.3" /></svg>
            <input className="in" style={{ paddingLeft: 32, background: 'var(--paper)', color: 'var(--ink)', border: '1px solid var(--border)' }} placeholder={t('arc_search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('arc_search')} />
          </div>
          <div className="pill-list">
            {([['', t('arc_on_rack')], ['archived', t('arc_archived')], ['retrieved', t('arc_retrieved')], ['pending_destruction', t('arc_pending')], ['all', t('arc_all')]] as [ArchiveStatus | 'all' | '', string][]).map(([s, l]) => (
              <button key={s} className={`pill ${status === s ? 'on' : ''}`} onClick={() => setStatus(s)}>{l}</button>
            ))}
          </div>
          <Select className="in" style={{ width: 'auto' }} value={year} onChange={(e) => setYear(e.target.value)} aria-label={t('arc_date')}><option value="">{t('arc_all')} · {t('arc_date').toLowerCase()}</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</Select>
          <Select className="in" style={{ width: 'auto' }} value={kind} onChange={(e) => setKind(e.target.value as ArchiveKind | 'all')} aria-label="Type"><option value="all">{t('arc_box')} + {t('arc_binder')}</option><option value="box">{t('arc_box')}</option><option value="binder">{t('arc_binder')}</option></Select>
        </div>
        {queue.length > 0 && (
          <div className="card" style={{ borderColor: 'var(--gold)' }}>
            <h2>{t('arc_queue')} · {queue.length}</h2>
            {queue.map((e) => (
              <div key={e.id} className="row arc-q" style={{ borderTopColor: 'var(--line)', color: 'var(--ink)' }}>
                <span><b>{e.code}</b> · {e.name} <span className="muted small">· {state.customers.find((c) => c.id === e.customerId)?.name}</span></span>
                <span className="toolbar">
                  {/* [bumex-one] a dialog per file: its kind, boxes, retention and notes; the toast names the box (« Dossier archivé · ARC-… ») */}
                  <button className="btn sm primary" onClick={() => setArchiving(e)}>{t('arc_archive_now')}</button>
                </span>
              </div>
            ))}
          </div>
        )}
        {archiving && <ArchiveDialog engagement={archiving} onClose={() => setArchiving(null)} onArchived={(id) => openArchive(id)} />}
        <div className={compact ? '' : 'cols'}>
          <div className={compact ? '' : 'grow'}>
            <div className="card flush">
              <table>
                <thead><tr><th>{t('arc_ref')}</th><th>{t('tsk_engagement')}</th>{!compact && <th>{t('customer')}</th>}{!compact && <th>{t('arc_date')}</th>}{!compact && <th>{t('arc_place')}</th>}<th>{t('status')}</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.record.id} className={`click ${sel?.record.id === r.record.id ? 'sel' : ''}`} onClick={() => openArchive(r.record.id)} tabIndex={0} onKeyDown={pick(r.record.id)} aria-selected={sel?.record.id === r.record.id}>
                      <td className="mono" style={{ whiteSpace: 'nowrap' }}><b>{r.record.reference}</b><div className="small muted">{r.record.kind === 'box' ? boxesText(r.record.boxCount, say) : t('arc_binder')}{compact ? ` · ${place(r.record)} · ${fmtDate(r.record.archivedAt)}` : ''}</div></td>
                      <td>{r.engagement.name}<div className="small muted">{r.engagement.code}{compact && r.customer ? ` · ${r.customer.name}` : ''}</div></td>
                      {!compact && <td>{r.customer?.name ?? '—'}</td>}
                      {!compact && <td className="mono" style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.record.archivedAt)}</td>}
                      {!compact && <td className="small">{place(r.record)}</td>}
                      <td><Chip kind={STATUS_KIND[r.status]}>{statusLabel(r.status)}</Chip></td>{/* [bumex-one] r.status: by the retention date */}
                    </tr>
                  ))}
                  {!rows.length && <tr><td colSpan={6} className="muted" style={{ padding: 18 }}>{t('arc_empty')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className={compact ? '' : 'side'} style={compact ? { marginTop: 14 } : undefined}>
            {sel ? (
              <div className="card arc-detail" style={{ borderColor: 'var(--blue)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ margin: 0 }} className="mono">{sel.record.reference}</h2>
                  <button className="btn sm ghost" onClick={() => openArchive(null)} aria-label={t('close')}><Icon name="close" size={16} /></button>
                </div>
                <p style={{ fontSize: 15, fontWeight: 600, margin: '8px 0 10px' }}>{sel.engagement.name}</p>
                <div className="kv">
                  <span className="k">{t('customer')}</span><span>{sel.customer?.name ?? '—'}</span>
                  <span className="k">{t('tsk_engagement')}</span><span className="mono">{sel.engagement.code}{(sel.engagement as Mission).projectKind ? ` · ${kindLabel((sel.engagement as Mission).projectKind, say)}` : ''}</span>{/* [bumex-one] the kind in the person's language */}
                  <span className="k">{t('arc_date')}</span><span className="mono">{fmtDate(sel.record.archivedAt)}</span>
                  <span className="k">{t('arc_retention')}</span><span className="mono" style={{ color: sel.record.retentionUntil <= state.today ? 'var(--crit)' : undefined }}>{fmtDate(sel.record.retentionUntil)}</span>
                  <span className="k">{t('status')}</span><span><Chip kind={STATUS_KIND[sel.status]}>{statusLabel(sel.status)}</Chip></span>
                  <span className="k">{t('arc_place')}</span><span>{t('arc_bay')} {sel.record.bay} · {t('arc_shelf')} {sel.record.shelf} · {t('arc_slot')} {sel.record.slot}</span>
                  <span className="k">{t('arc_box')}</span><span>{sel.record.kind === 'box' ? boxesText(sel.record.boxCount, say) : t('arc_binder')}</span>{/* [bumex-one] 1 boîte, 2 boîtes */}
                  <span className="k">{say('Honoraires', 'Fees')}</span><span className="mono">{fmt(sel.engagement.fixedFee ?? 0, 0)} {sel.engagement.currency}</span>
                  <span className="k">{say('Heures', 'Hours')}</span><span className="mono">{sel.engagement.actualHours} h</span>
                  <span className="k">{say('Équipe', 'Team')}</span><span>{sel.engagement.staff.join(', ')}</span>
                  {sel.record.retrievedBy && <><span className="k">{t('arc_retrieved')}</span><span>{t('arc_by')} {sel.record.retrievedBy} · {sel.record.retrievedAt ? fmtDate(sel.record.retrievedAt) : ''}</span></>}
                </div>
                {sel.record.notes && <div className="banner info" style={{ marginTop: 10 }}>{sel.record.notes}</div>}
                <div className="actions" style={{ marginTop: 12 }}>
                  <button className="btn sm" onClick={() => openEngagement(sel.engagement.id)}>{t('arc_open_eng')}</button>
                  {(sel.status === 'archived' || sel.status === 'pending_destruction') && <button className="btn sm" onClick={() => apply((s) => retrieveArchive(s, sel.record.id), `${t('arc_retrieved')} · ${sel.record.reference}`)}>{t('arc_retrieve')}</button>}
                  {sel.record.status === 'retrieved' && <button className="btn sm primary" onClick={() => apply((s) => returnArchive(s, sel.record.id), `${t('arc_archived')} · ${sel.record.reference}`)}>{t('arc_return')}</button>}
                  {sel.status === 'pending_destruction' && isPartner && <button className="btn sm danger" onClick={() => { const { id, reference } = sel.record; void confirmAsk({ title: say(`${t('arc_destroy')} ${reference} ?`, `${t('arc_destroy')} ${reference}?`), confirm: t('arc_destroy'), danger: true }).then((ok) => { if (ok) apply((s) => destroyArchive(s, id), `${t('arc_destroyed')} · ${reference}`); }); }}>{t('arc_destroy')}</button>}
                </div>
              </div>
            ) : (
              <div className="card"><div className="muted small">{t('arc_select')}</div></div>
            )}
            <div className="card" style={{ marginTop: 14 }}>
              <h2>{t('rack_view')}</h2>
              <div className="kv">
                <span className="k">{t('arc_bay')} 1</span><span>{layout.items.filter((r) => r.record.bay === 1).length} / 20</span>
                <span className="k">{t('arc_bay')} 2</span><span>{layout.items.filter((r) => r.record.bay === 2).length} / 20</span>
                <span className="k">{t('arc_bay')} 3</span><span>{layout.items.filter((r) => r.record.bay === 3).length} / 20</span>
              </div>
              <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${(layout.used / RACK_CAPACITY) * 100}%` }} /></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

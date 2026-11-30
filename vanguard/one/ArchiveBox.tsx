import { useState } from 'react';
import { addDays, archiveEngagement, fmtDate, nextFreeSlot, type ArchiveKind, type Engagement, type Id } from '@bumex/domain';
import { useStore } from '../store';
import { Field } from '../ui/common';
import { Select } from '../ui/Select';
import { useSay } from './say';
import { Dialog } from './work-ui';

// Archiving a finished mission's file on the rack (the Archives room's « À archiver » list, ui/panels/Archives.tsx):
// each file its own kind, number of boxes, retention and notes (audit 2026-11-29, defects 42 and 48), then the toast
// names the box it became (defect 28). The engine checks the same limits (lib/erp/engine/archive.ts).

/** « 1 boîte », « 3 boîtes » / "1 box", "3 boxes". */
export const boxesText = (count: number, say: (fr: string, en: string) => string) =>
  say(`${count} ${count > 1 ? 'boîtes' : 'boîte'}`, `${count} ${count > 1 ? 'boxes' : 'box'}`);

const whole = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN);

export function ArchiveDialog({ engagement, onClose, onArchived }: { engagement: Engagement; onClose: () => void; onArchived?: (id: Id) => void }) {
  const say = useSay();
  const { state, apply, t } = useStore();
  const [kind, setKind] = useState<ArchiveKind>('box');
  const [boxes, setBoxes] = useState('1');
  const [years, setYears] = useState('10');
  const [notes, setNotes] = useState('');
  const customer = state.customers.find((c) => c.id === engagement.customerId);
  const place = nextFreeSlot(state, engagement.entityId);
  const boxCount = kind === 'box' ? whole(boxes) : 1;
  const retentionYears = whole(years);
  const boxesOk = Number.isInteger(boxCount) && boxCount >= 1 && boxCount <= 99;
  const yearsOk = Number.isInteger(retentionYears) && retentionYears >= 1 && retentionYears <= 99;
  const until = yearsOk ? fmtDate(addDays(state.today, Math.round(retentionYears * 365.25))) : null;

  const archive = () => {
    const made: { id?: Id; reference?: string } = {};
    const ok = apply((s) => {
      const [s1, rec] = archiveEngagement(s, { engagementId: engagement.id, kind, boxCount, retentionYears, notes: notes.trim() || undefined });
      made.id = rec.id;
      made.reference = rec.reference;
      return s1;
    }, () => say(`Dossier archivé · ${made.reference}`, `File archived · ${made.reference}`)); // said once the server has accepted it
    if (!ok || !made.id) return;
    onClose();
    onArchived?.(made.id);
  };

  return (
    <Dialog title={say(`Archiver · ${engagement.code}`, `Archive · ${engagement.code}`)} onClose={onClose}>
      <div className="small muted">{engagement.name}{customer ? ` · ${customer.name}` : ''}</div>
      <div className="grid2">
        <Field label="Type">
          <Select className="in" value={kind} onChange={(e) => setKind(e.target.value as ArchiveKind)} aria-label="Type">
            <option value="box">{t('arc_box')}</option>
            <option value="binder">{t('arc_binder')}</option>
          </Select>
        </Field>
        {kind === 'box' && (
          <Field label={say('Nombre de boîtes', 'Number of boxes')}>
            <input className="in num" type="number" min={1} max={99} step={1} value={boxes} onChange={(e) => setBoxes(e.target.value)} aria-label={say('Nombre de boîtes', 'Number of boxes')} aria-invalid={!boxesOk} />
          </Field>
        )}
        <Field label={say('Conservation (ans)', 'Retention (years)')}>
          <input className="in num" type="number" min={1} max={99} step={1} value={years} onChange={(e) => setYears(e.target.value)} aria-label={say('Conservation (ans)', 'Retention (years)')} aria-invalid={!yearsOk} />
        </Field>
        <div className="field">
          <label>{t('arc_retention')}</label>
          <span className="mono" style={{ lineHeight: '30px' }}>{until ?? '—'}</span>
        </div>
      </div>
      <Field label={t('arc_notes')}>
        <textarea className="in" style={{ height: 64, padding: 8 }} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label={t('arc_notes')}
          placeholder={say('Contenu, accès, remarques… (facultatif)', 'Contents, access, remarks… (optional)')} />
      </Field>
      {place ? (
        <div className="small muted">{say('Emplacement : ', 'Location: ')}{t('arc_bay')} {place.bay} · {t('arc_shelf')} {place.shelf} · {t('arc_slot')} {place.slot}</div>
      ) : (
        <div className="banner warn" role="alert">{say('Rayonnage complet : détruire des boîtes en fin de conservation ou ajouter une baie', 'Rack full: destroy boxes past their retention or add a bay')}</div>
      )}
      {(!boxesOk || !yearsOk) && <div className="small" role="alert" style={{ color: 'var(--crit)' }}>{!boxesOk ? say('Nombre de boîtes : un entier de 1 à 99', 'Number of boxes: a whole number from 1 to 99') : say('Durée de conservation : un nombre entier de 1 à 99 ans', 'Retention: a whole number of years from 1 to 99')}</div>}
      <div className="actions">
        <button className="btn sm" onClick={onClose}>{say('Annuler', 'Cancel')}</button>
        <button className="btn sm primary" disabled={!place || !boxesOk || !yearsOk} onClick={archive}>{t('arc_archive_now')}</button>
      </div>
    </Dialog>
  );
}

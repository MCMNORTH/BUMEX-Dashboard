import { useState } from 'react';
import { activityReportAction, activityReportOptionsAction } from '@/lib/erp/vanguard/report-actions';
import { defaultRange, localToday, MISSION_REPORTS, PERSON_REPORTS, reportProblem, reportTitle } from '@/lib/reports/words';
import type { ReportBuilderData, ReportDocument, ReportType } from '@/types/report';
import { useStore } from '../store';
import { Field } from '../ui/common';
import { useSay } from './say';
import { Select } from '../ui/Select';
import { Loading, SkForm } from './skeleton';
import { useCached } from './cache';
import { POLICY } from './policies';

// The Reports room's second part: BUMEX One's activity reports (daily, weekly, team, mission, client, executive),
// next to Vanguard's financial reports (ui/panels/Reports.tsx).

type Options = ReportBuilderData & { me: string; canChoosePerson: boolean };

export function ActivityReports() {
  const { toast } = useStore();
  const say = useSay();
  // the templates, people, missions and clients offered, kept between visits (one/policies.ts)
  const offered = useCached<Options>(['report-options'], () => activityReportOptionsAction(), POLICY.reportOptions);
  const options = offered.data ?? null;
  const [type, setType] = useState<ReportType | ''>('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [userId, setUserId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [clientId, setClientId] = useState('');
  const [report, setReport] = useState<ReportDocument | null>(null);
  const [busy, setBusy] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const label = (t: ReportType) => reportTitle(t, say);
  // each template has its own natural period (a day, a week, two weeks), put in the dates when the template changes (a
  // date typed afterwards stays); on the person's own calendar, not the server's UTC (2026-11-30)
  const pick = (next: ReportType) => {
    setType(next);
    const range = defaultRange(next, localToday());
    setStart(range.startDate);
    setEnd(range.endDate);
  };

  // the form starts on the person, the first mission, client and template, once the choices are read
  if (options && !seeded) {
    setSeeded(true);
    setUserId(options.me);
    setProjectId(options.projects[0]?.id ?? '');
    setClientId(options.clients[0]?.id ?? '');
    if (options.allowedTypes[0]) pick(options.allowedTypes[0]);
  }

  // [2026-11-30] a failed read says so, with « Réessayer » (the skeleton stayed for ever)
  if (!options && offered.error && !offered.loading) return <div className="banner warn" role="alert">{say('Les modèles de rapport n’ont pas pu être lus.', 'The report templates could not be read.')} <button className="btn sm" onClick={() => void offered.refresh()}>{say('Réessayer', 'Try again')}</button></div>;
  if (!options) return <Loading><div className="card sk-card"><SkForm fields={4} cols={2} /></div></Loading>;
  if (!options.allowedTypes.length) return <div className="banner info">{say('Aucun rapport d’activité n’est ouvert à votre accès.', 'No activity report is open to your access.')}</div>;
  // what is missing before « Générer » (a mission, a client, dates in order), said under the form, the button off
  const problem = reportProblem({ type, startDate: start, endDate: end, projectId, clientId }, say);
  // generated on the button only (the press asks for it now), so read each time and not kept
  const generate = async () => {
    if (!type || problem) return;
    setBusy(true);
    try {
      const timeZone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } })();
      const result = await activityReportAction({ type, startDate: start, endDate: end, userId, projectId, clientId, timeZone });
      if ('error' in result) toast('error', result.error);
      else setReport(result);
    } catch {
      toast('error', say('Le rapport n\'a pas pu être généré.', 'The report could not be generated.'));
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    if (!report) return;
    try { await navigator.clipboard.writeText(report.text); toast('ok', say('Rapport copié', 'Report copied')); } catch { toast('info', say('Copie impossible dans ce navigateur', 'Copy unavailable in this browser')); }
  };
  const needsProject = type !== '' && MISSION_REPORTS.includes(type);
  const choosesPerson = options.canChoosePerson && type !== '' && PERSON_REPORTS.includes(type); // only the templates about one person

  return (
    <>
      <div className="card">
        <div className="grid4">
          <Field label={say('Modèle', 'Template')} style={{ gridColumn: 'span 2' }}><Select className="in" value={type} onChange={(e) => { pick(e.target.value as ReportType); setReport(null); }}>{options.allowedTypes.map((t) => <option key={t} value={t}>{label(t)}</option>)}</Select></Field>
          <Field label={say('Du', 'From')}><input className="in mono" type="date" value={start} max={end || undefined} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label={say('Au', 'To')}><input className="in mono" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} /></Field>
          {choosesPerson && (
            <Field label={say('Personne', 'Person')} style={{ gridColumn: 'span 2' }}><Select recent="people" className="in" value={userId} onChange={(e) => setUserId(e.target.value)}>{options.users.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</Select></Field>
          )}
          {needsProject && (
            <Field label={say('Mission', 'Mission')} style={{ gridColumn: 'span 2' }}><Select recent="missions" className="in" value={projectId} onChange={(e) => setProjectId(e.target.value)}>{options.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          )}
          {type === 'client_relationship' && (
            <Field label={say('Client', 'Client')} style={{ gridColumn: 'span 2' }}><Select recent="clients" className="in" value={clientId} onChange={(e) => setClientId(e.target.value)}>{options.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          )}
        </div>
        <div className="actions" style={{ marginTop: 10 }}>
          {problem && <span className="small muted" role="status" style={{ marginRight: 'auto' }}>{problem}</span>}
          {report && <button className="btn sm" onClick={copy}>{say('Copier le texte', 'Copy the text')}</button>}
          <button className="btn sm primary" disabled={busy || !!problem} onClick={generate}>{busy ? say('Génération…', 'Generating…') : say('Générer', 'Generate')}</button>
        </div>
      </div>
      {report && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0 }}>{report.title}</h2>
            <div className="small muted">{report.subtitle} · {report.scopeLabel}</div>
          </div>
          {report.summary && <div className="banner info">{report.summary}</div>}
          {report.sections.map((section) => (
            <div key={section.key}>
              <div className="caps muted" style={{ marginBottom: 4 }}>{section.title}</div>
              {section.items.length ? <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>{section.items.map((item, i) => <li key={i}>{item}</li>)}</ul> : <span className="small muted">—</span>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

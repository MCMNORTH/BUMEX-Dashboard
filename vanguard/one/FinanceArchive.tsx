import { useState } from 'react';
import { fmt } from '@bumex/domain';
import { financeArchiveAction, type FinanceArchive as Archive } from '@/lib/erp/vanguard/finance-actions';
import { Chip, D } from '../ui/common';
import { useSay } from './say';
import { Loading, SkTable } from './skeleton';
import { valueLabel } from './labels';
import { useCached } from './cache';
import { POLICY } from './policies';
import { pressable } from './press';

// The Reports room's "Archives financières": BUMEX One's invoices, payments, transfers and bank statements, read-only
// (the ERP keeps the books since 2026-10-24). An approved invoice opens as its PDF.
// 2026-11-30 (the documentation's findings): a failed read is said with « Réessayer », apart from a refusal that names
// the real roles; English headers; an empty table or search says so; rows open from the keyboard; an invoice not yet
// approved is not opened (its PDF is refused) and says why; a transfer or statement without a date shows "—".

type Part = 'invoices' | 'payments' | 'transfers' | 'statements';
const money = (amount: number, currency: string) => `${fmt(amount, 0)} ${currency}`;

export function FinanceArchive() {
  const say = useSay();
  // kept between visits: BUMEX One's records no longer change, read again only with the books or by ↻
  // (one/policies.ts); null: not open to the person's role
  const cached = useCached<Archive>(['finance-archive'], () => financeArchiveAction(), POLICY.financeArchive);
  const data = cached.data;
  const [part, setPart] = useState<Part>('invoices');
  const [q, setQ] = useState('');
  const retry = <button className="btn sm" onClick={() => void cached.refresh()}>{say('Réessayer', 'Try again')}</button>;

  if (data === undefined && cached.error && !cached.loading) return <div className="banner warn" role="alert">{say('Les archives financières n’ont pas pu être lues.', 'The finance archive could not be read.')} {retry}</div>;
  if (data === undefined) return <Loading><SkTable rows={6} cols={5} /></Loading>;
  if (data === null) return <div className="banner warn">{say('Les archives financières sont réservées aux rôles Administrateur, Associé, Responsable administratif et financier et Manager, ainsi qu’aux accès limités au module Rapports.', 'The finance archive is for the Administrator, Partner, Finance & administration lead and Manager roles, and for access limited to the Reports module.')}</div>;
  const s = q.trim().toLowerCase();
  const match = (...values: (string | null | undefined)[]) => !s || values.filter(Boolean).join(' ').toLowerCase().includes(s);
  const partName: Record<Part, [string, string]> = { invoices: ['Factures', 'Invoices'], payments: ['Paiements', 'Payments'], transfers: ['Virements', 'Transfers'], statements: ['Relevés', 'Statements'] };
  // an empty table, or a search with no result, says so
  const empty = (cols: number, none: string) => <tr><td colSpan={cols} className="muted" style={{ padding: 14 }}>{s ? say(`Aucun résultat pour « ${q.trim()} ».`, `No result for “${q.trim()}”.`) : none}</td></tr>;
  const invoices = data.invoices.filter((i) => match(i.number, i.client, i.project));
  const payments = data.payments.filter((p) => match(p.client, p.invoice, p.reference));
  const transfers = data.transfers.filter((t) => match(t.reference, t.beneficiary, t.bank));
  const statements = data.statements.filter((b) => match(b.label, b.account));
  const pdf = (id: string) => window.open(`/api/invoices/${id}/pdf`, '_blank', 'noopener');
  const parts: [Part, string, string, number][] = (['invoices', 'payments', 'transfers', 'statements'] as Part[]).map((k) => [k, partName[k][0], partName[k][1], data[k].length]);

  return (
    <>
      {data.unread.length > 0 && <div className="banner warn" role="alert">{say(`Certaines parties n’ont pas pu être lues : ${data.unread.map((p) => partName[p][0]).join(', ')}.`, `Some parts could not be read: ${data.unread.map((p) => partName[p][1]).join(', ')}.`)} {retry}</div>}
      <div className="banner info">{say("Les dossiers financiers de BUMEX One, en lecture seule : la comptabilité se tient désormais dans l'ERP (salles Clients, Fournisseurs, Trésorerie).", "BUMEX One's finance records, read-only: the books are now kept in the ERP (the Clients, Suppliers and Treasury rooms).")}</div>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <div className="seg strip">{parts.map(([k, fr, en, n]) => <button key={k} className={`btn sm ${part === k ? 'on' : ''}`} onClick={() => setPart(k)}>{say(fr, en)} · {n}</button>)}</div>
        <input className="in" style={{ maxWidth: 260, marginLeft: 'auto' }} placeholder={say('Rechercher…', 'Search…')} aria-label={say('Rechercher dans les archives financières', 'Search the finance archive')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card flush">
        {part === 'invoices' && (
          <table>
            <thead><tr><th>{say('Facture', 'Invoice')}</th><th>Client</th><th>{say('Émise', 'Issued')}</th><th>{say('Échéance', 'Due')}</th><th className="num">{say('HT', 'Excl. tax')}</th><th className="num">{say('TVA', 'VAT')}</th><th className="num">{say('TTC', 'Incl. tax')}</th><th>{say('Statut', 'Status')}</th></tr></thead>
            <tbody>
              {!invoices.length && empty(8, say('Aucune facture dans les archives.', 'No invoice in the archive.'))}
              {invoices.map((i) => (
                <tr key={i.id} {...(i.approved ? { className: 'click', ...pressable(() => pdf(i.id)) } : { title: say('Cette facture attend la validation d’un administrateur : son PDF n’est pas encore disponible.', 'This invoice is awaiting administrator approval: its PDF is not available yet.') })}>
                  <td className="mono"><b>{i.number}</b>{i.project ? <div className="small muted">{i.project}</div> : null}</td><td className="small">{i.client ?? '—'}</td>
                  <td><D iso={i.issued.slice(0, 10)} /></td><td><D iso={i.due.slice(0, 10)} /></td>
                  <td className="num">{money(i.ht, i.currency)}</td><td className="num">{money(i.tax, i.currency)}</td><td className="num"><b>{money(i.ttc, i.currency)}</b></td>
                  <td><Chip kind={i.status === 'paid' ? 'good' : i.status === 'overdue' ? 'crit' : 'dim'}>{valueLabel('invoice', i.status, say)}</Chip>{i.approved ? <> <Chip kind="good">{say('Validée', 'Approved')}</Chip></> : <> <Chip kind="warn">{say('À valider', 'Awaiting approval')}</Chip></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {part === 'payments' && (
          <table>
            <thead><tr><th>Client</th><th>{say('Facture', 'Invoice')}</th><th className="num">{say('Montant', 'Amount')}</th><th>{say('Date', 'Date')}</th><th>{say('Moyen', 'Method')}</th><th>{say('Référence', 'Reference')}</th><th>{say('Statut', 'Status')}</th></tr></thead>
            <tbody>
              {!payments.length && empty(7, say('Aucun paiement dans les archives.', 'No payment in the archive.'))}
              {payments.map((p) => (
                <tr key={p.id}><td className="small">{p.client ?? '—'}</td><td className="mono small">{p.invoice ?? '—'}</td><td className="num"><b>{money(p.amount, p.currency)}</b></td><td><D iso={(p.date ?? p.due)?.slice(0, 10)} /></td><td className="small">{valueLabel('method', p.method, say)}</td><td className="mono small">{p.reference ?? '—'}</td><td><Chip kind={p.status === 'received' || p.status === 'reconciled' ? 'good' : p.status === 'late' ? 'crit' : 'dim'}>{valueLabel('payment', p.status, say)}</Chip></td></tr>
              ))}
            </tbody>
          </table>
        )}
        {part === 'transfers' && (
          <table>
            <thead><tr><th>{say('Référence', 'Reference')}</th><th>{say('Bénéficiaire', 'Beneficiary')}</th><th className="num">{say('Montant', 'Amount')}</th><th>{say('Date', 'Date')}</th><th>{say('Catégorie', 'Category')}</th><th>{say('Statut', 'Status')}</th></tr></thead>
            <tbody>
              {!transfers.length && empty(6, say('Aucun virement dans les archives.', 'No transfer in the archive.'))}
              {transfers.map((t) => (
                <tr key={t.id}><td className="mono small">{t.reference}</td><td><b>{t.beneficiary}</b>{t.bank ? <div className="small muted">{t.bank}</div> : null}</td><td className="num"><b>{money(t.amount, t.currency)}</b></td><td><D iso={t.date?.slice(0, 10)} /></td><td className="small">{valueLabel('category', t.category, say)}</td><td><Chip kind={t.status === 'confirmed' || t.status === 'sent' ? 'good' : t.status === 'failed' ? 'crit' : 'dim'}>{valueLabel('transfer', t.status, say)}</Chip></td></tr>
              ))}
            </tbody>
          </table>
        )}
        {part === 'statements' && (
          <table>
            <thead><tr><th>{say('Relevé', 'Statement')}</th><th>{say('Compte', 'Account')}</th><th>{say('Date', 'Date')}</th><th className="num">{say('Lignes', 'Lines')}</th></tr></thead>
            <tbody>
              {!statements.length && empty(4, say('Aucun relevé dans les archives.', 'No statement in the archive.'))}
              {statements.map((b) => <tr key={b.id}><td><b>{b.label}</b></td><td className="small">{[b.account, b.currency].filter(Boolean).join(' · ') || '—'}</td><td><D iso={b.date?.slice(0, 10)} /></td><td className="num">{b.lines}</td></tr>)}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

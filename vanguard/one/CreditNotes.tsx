import { useMemo, useState } from 'react';
import {
  createCreditNote, planCreditNote, creditableLines, creditedOn, fmt, r2, parseAmount, DomainError,
  type Id, type SalesInvoice,
} from '@bumex/domain';
import { useStore } from '../store';
import { Chip, D, Field } from '../ui/common';
import { Dialog } from './work-ui';
import { useSay, sayNow } from './say';
import { englishMessage } from './engine-messages';

// [bumex-one] Credit notes, Clients › Factures and Clients › Avoirs (2026-11-29; a credit note always cancelled the whole
// invoice, dated today, with no list, and could exceed what a partly paid invoice still owed):
// - the lines chosen and an amount excl. tax, spread over them pro rata (each line's VAT and WHT following), never more
//   than what the invoice has left to credit (lib/erp/engine/sales.ts, planCreditNote);
// - a reason and a date (today by default, not before the invoice, in an open period);
// - beyond what the invoice still owed, a clear warning: the excess goes back to the client, on its receipts (Clients ›
//   Encaissements › Non lettrés), to letter on another invoice, refund or settle;
// - the list of the floor's credit notes: number, date, invoice, client, amounts, reason.

const errorOf = (err: unknown) => (err instanceof DomainError ? err.message : String(err));

// Whether an invoice can still be credited: posted (or paid) and something left on its lines.
export function creditable(state: Parameters<typeof creditableLines>[0], inv: SalesInvoice): boolean {
  if (inv.status !== 'posted' && inv.status !== 'paid') return false;
  return creditableLines(state, inv).some((c) => c.leftHt > 0.004 || c.leftTax > 0.004);
}

export function CreditNoteDialog({ invoice, onClose }: { invoice: SalesInvoice; onClose: () => void }) {
  const { state, apply } = useStore();
  const say = useSay();
  const inv = state.salesInvoices.find((i) => i.id === invoice.id) ?? invoice;
  const customer = state.customers.find((c) => c.id === inv.customerId);
  const lines = useMemo(() => creditableLines(state, inv), [state, inv]);
  const open = lines.filter((c) => c.leftHt > 0.004 || c.leftTax > 0.004);
  const [checked, setChecked] = useState<number[]>(() => open.map((c) => c.line.lineNo));
  const leftOf = (nos: number[]) => r2(lines.filter((c) => nos.includes(c.line.lineNo)).reduce((a, c) => a + c.leftHt, 0));
  const [amount, setAmount] = useState(() => String(leftOf(open.map((c) => c.line.lineNo))));
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(state.today);
  const [number, setNumber] = useState('');
  const credited = creditedOn(state, inv);
  const owed = r2(inv.netPayable - inv.amountPaidTxn);
  const amountHt = parseAmount(amount);
  const toggle = (no: number) => {
    const next = checked.includes(no) ? checked.filter((x) => x !== no) : [...checked, no].sort((a, b) => a - b);
    setChecked(next);
    setAmount(String(leftOf(next)));
  };
  const plan = useMemo(() => {
    if (!checked.length || amountHt === null) return null;
    try { return planCreditNote(state, inv.id, checked, amountHt); } catch { return null; }
  }, [state, inv.id, checked, amountHt]);
  const check = useMemo(() => {
    if (!checked.length) return say('Cochez au moins une ligne', 'Tick at least one line');
    if (amountHt === null) return say('Montant HT à créditer requis', 'Amount excl. tax to credit required');
    if (!reason.trim()) return say("Indiquez le motif de l'avoir", 'Enter the reason for the credit note');
    try { createCreditNote(state, inv.id, reason, date, checked, number || undefined, amountHt); return null; } catch (err) { return sayNow(errorOf(err), englishMessage(errorOf(err))); }
  }, [state, inv.id, checked, amountHt, reason, date, number, say]);
  const cur = inv.currency;
  const issue = () => {
    const back = plan?.excess ?? 0;
    const ok = apply(
      (s) => createCreditNote(s, inv.id, reason, date, checked, number || undefined, amountHt ?? undefined),
      back > 0.004
        ? say(`Avoir émis et comptabilisé ; ${fmt(back)} ${cur} rendus au client (Encaissements › Non lettrés)`, `Credit note issued and posted; ${fmt(back)} ${cur} given back to the client (Receipts › Not lettered)`)
        : say('Avoir émis et comptabilisé', 'Credit note issued and posted'),
    );
    if (ok) onClose();
  };
  return (
    <Dialog title={say(`Émettre un avoir · ${inv.number ?? ''}`, `Issue a credit note · ${inv.number ?? ''}`)} onClose={onClose} wide>
      <div className="small muted">
        {customer?.name} · {say('TTC', 'Incl. tax')} {cur} {fmt(inv.totalTtc)} · {say('déjà crédité', 'already credited')} {fmt(credited.ttc)} · {say('reste dû', 'still owed')} {fmt(Math.max(0, owed))}
      </div>
      <div style={{ overflowX: 'auto', border: '1px solid var(--stroke)', borderRadius: 2 }}>
        <table>
          <thead><tr><th></th><th>{say('Désignation', 'Description')}</th><th className="num">{say('HT facturé', 'Invoiced excl. tax')}</th><th className="num">{say('Déjà crédité HT', 'Credited excl. tax')}</th><th className="num">{say('Reste HT', 'Left excl. tax')}</th></tr></thead>
          <tbody>
            {lines.map((c) => {
              const left = c.leftHt > 0.004 || c.leftTax > 0.004;
              return (
                <tr key={c.line.lineNo}>
                  <td><input type="checkbox" disabled={!left} checked={left && checked.includes(c.line.lineNo)} onChange={() => toggle(c.line.lineNo)} aria-label={say(`Créditer la ligne ${c.line.lineNo}`, `Credit line ${c.line.lineNo}`)} /></td>
                  <td>{c.line.description}</td><td className="num">{fmt(c.line.lineHt)}</td><td className="num">{c.creditedHt ? fmt(c.creditedHt) : '—'}</td><td className="num">{left ? fmt(c.leftHt) : <Chip kind="dim">{say('crédité', 'credited')}</Chip>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid2">
        <Field label={say(`Montant HT à créditer (${cur})`, `Amount excl. tax to credit (${cur})`)}><input className="in num" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label={say("Date de l'avoir", 'Credit note date')}><input className="in mono" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label={say("Motif de l'avoir", 'Credit note reason')}><input className="in" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={say('ex. remise commerciale', 'e.g. trade discount')} /></Field>
        <Field label={say("N° de l'avoir", 'Credit note number')}><input className="in mono" value={number} onChange={(e) => setNumber(e.target.value)} placeholder={say('vide : automatique', 'blank: automatic')} /></Field>
      </div>
      <div className="small muted">{say(`Réparti au prorata des lignes cochées, leur TVA et leur WHT suivant ; au plus ${fmt(leftOf(checked))} HT.`, `Spread pro rata over the ticked lines, their VAT and WHT following; at most ${fmt(leftOf(checked))} excl. tax.`)}</div>
      {plan && (
        <div className="kv">
          <span className="k">{say('HT', 'Excl. tax')}</span><span className="mono">{fmt(plan.totalHt)}</span>
          <span className="k">{say('TVA', 'VAT')}</span><span className="mono">{fmt(plan.totalTax)}</span>
          <span className="k">{say('TTC', 'Incl. tax')}</span><span className="mono">{fmt(plan.totalTtc)}</span>
          {plan.withholding > 0 && <><span className="k">{say('WHT reprise', 'WHT reversed')}</span><span className="mono">−{fmt(plan.withholding)}</span></>}
          <span className="k">{say('Déduit de la créance', 'Taken off the receivable')}</span><span className="mono"><b>{cur} {fmt(plan.net)}</b></span>
        </div>
      )}
      {plan && plan.excess > 0.004 && (
        <div className="banner warn" role="alert">
          {say(
            `Cet avoir dépasse de ${fmt(plan.excess)} ${cur} ce que la facture doit encore (${fmt(Math.max(0, plan.open))}). Cet excédent revient au client : ses encaissements sur cette facture sont délettrés d'autant et apparaissent dans Encaissements › Non lettrés, à lettrer sur une autre facture, à rembourser ou à solder.`,
            `This credit note is ${fmt(plan.excess)} ${cur} more than the invoice still owes (${fmt(Math.max(0, plan.open))}). The excess goes back to the client: their receipts on this invoice are unlettered by as much and appear in Receipts › Not lettered, to letter on another invoice, refund or settle.`,
          )}
        </div>
      )}
      {check && <div className="small" style={{ color: 'var(--crit)' }}>{check}</div>}
      <div className="actions">
        <button className="btn" onClick={onClose}>{say('Annuler', 'Cancel')}</button>
        <button className="btn primary" disabled={!!check} onClick={issue}>{say("Émettre l'avoir", 'Issue credit note')}</button>
      </div>
      <div className="small muted">{say("L'avoir est comptabilisé dès son émission.", 'The credit note is posted as soon as it is issued.')}</div>
    </Dialog>
  );
}

// Clients › Avoirs: the floor's credit notes, the latest first.
export function CreditNotesList({ entityId }: { entityId: Id }) {
  const { state } = useStore();
  const say = useSay();
  const [q, setQ] = useState('');
  const all = state.creditNotes.filter((c) => c.entityId === entityId).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.number ?? '').localeCompare(a.number ?? '')));
  const needle = q.trim().toLowerCase();
  const rows = all.filter((c) => {
    if (!needle) return true;
    const inv = state.salesInvoices.find((i) => i.id === c.originalInvoiceId);
    const customer = state.customers.find((x) => x.id === c.customerId);
    return [c.number, inv?.number, customer?.name, c.reason].some((t) => t?.toLowerCase().includes(needle));
  });
  return (
    <div className="card flush">
      <div style={{ display: 'flex', gap: 8, padding: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <input className="in" style={{ maxWidth: 280 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={say('Rechercher (n°, facture, client, motif)', 'Search (no., invoice, client, reason)')} aria-label={say('Rechercher un avoir', 'Search credit notes')} />
        <span className="muted small" style={{ marginLeft: 'auto' }}>{say(`${all.length} avoir(s) · émis depuis Factures › Avoir`, `${all.length} credit note(s) · issued from Invoices › Credit note`)}</span>
      </div>
      <table>
        <thead><tr><th>{say('N°', 'No.')}</th><th>{say('Date', 'Date')}</th><th>{say('Facture', 'Invoice')}</th><th>{say('Client', 'Client')}</th><th className="num">{say('Devise', 'Currency')}</th><th className="num">{say('HT', 'Excl. tax')}</th><th className="num">{say('TVA', 'VAT')}</th><th className="num">{say('TTC', 'Incl. tax')}</th><th>{say('Motif', 'Reason')}</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={9} className="muted small">{say('Aucun avoir', 'No credit notes')}</td></tr>}
          {rows.map((c) => {
            const inv = state.salesInvoices.find((i) => i.id === c.originalInvoiceId);
            return (
              <tr key={c.id}>
                <td className="mono">{c.number ?? '—'}</td><td><D iso={c.date} /></td><td className="mono">{inv?.number ?? '—'}</td><td>{state.customers.find((x) => x.id === c.customerId)?.name}</td>
                <td className="num">{c.currency}</td><td className="num">{fmt(c.totalHt)}</td><td className="num">{fmt(c.totalTax)}</td><td className="num">{fmt(c.totalTtc)}</td><td>{c.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

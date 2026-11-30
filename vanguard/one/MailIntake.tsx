import { useState } from 'react';
import { disconnectMailAction, mailIntakeAction, setMailPausedAction, ticketFromMailAction, type MailIntakeView } from '@/lib/erp/vanguard/mail-actions';
import { useStore } from '../store';
import { Chip } from '../ui/common';
import { ago } from './ticket-history';
import { reasonLabel, reasonNote } from './mail-reason';
import { confirmAsk } from './ask';
import { useSay } from './say';
import { reload } from './Tasks';
import { useCached } from './cache';
import { POLICY } from './policies';

// Settings, My account: "E-mails → tickets" (lib/mail, 0017). The person connects their Outlook inbox; Claude reads
// each new e-mail and makes the tasks tickets assigned to them, with their files, the replies comments. The card says
// what became of each e-mail of the last 30 days, and makes a ticket of a skipped one on request.

type Row = MailIntakeView['messages'][number];

export function MailIntakeCard() {
  const say = useSay();
  const { toast, openRoom } = useStore();
  // kept between visits, read again behind what is shown every minute while open (the e-mails arrive meanwhile) and
  // after each action (one/policies.ts); nothing shown until read
  const cached = useCached<MailIntakeView>(['mail'], () => mailIntakeAction(), POLICY.mail);
  const view = cached.data ?? null;
  const [busy, setBusy] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [now] = useState(Date.now);

  const refresh = cached.refresh;

  if (!view?.enabled) return null;
  const c = view.connection;

  const act = async (key: string, run: () => Promise<{ error?: string }>, done?: string) => {
    setBusy(key);
    try {
      const result = await run().catch(() => ({ error: say('Serveur injoignable.', 'Server unreachable.') }));
      if (result.error) toast('error', result.error);
      else if (done) toast('ok', done);
      await refresh();
    } finally {
      setBusy(null);
    }
  };
  const makeTicket = (row: Row) => act(row.id, async () => {
    const result = await ticketFromMailAction(row.id);
    if (!result.error) {
      toast('ok', result.ticketKey ? say(`Ticket ${result.ticketKey} créé`, `Ticket ${result.ticketKey} created`) : say('Ticket créé', 'Ticket created'));
      // the new ticket reaches the Tasks room, My work… through the store's sync (and makes this card stale with it)
      await reload();
    }
    return { error: result.error };
  });

  // Disconnecting takes Microsoft's sign-in again to undo, and the e-mails not yet read are forgotten: asked first
  // (2026-11-30, finding 56)
  const disconnect = async () => {
    const yes = await confirmAsk({
      title: say('Déconnecter Outlook ?', 'Disconnect Outlook?'),
      message: say(
        'Vanguard ne lira plus votre boîte, et les e-mails pas encore lus ne deviendront pas des tickets. Les tickets déjà créés restent. Pour reprendre, il faudra reconnecter Outlook avec votre compte Microsoft.',
        'Vanguard will no longer read your inbox, and the e-mails not read yet will not become tickets. The tickets already made stay. To start again, you will have to connect Outlook with your Microsoft account.',
      ),
      confirm: say('Déconnecter', 'Disconnect'),
      danger: true,
    });
    if (yes) await act('disconnect', disconnectMailAction, say('Outlook déconnecté', 'Outlook disconnected'));
  };

  const status = c?.status === 'active'
    ? <Chip kind="good">{say('active', 'active')}</Chip>
    : c?.status === 'paused'
      ? <Chip kind="dim">{say('en pause', 'paused')}</Chip>
      : <Chip kind="crit">{say('à reconnecter', 'to reconnect')}</Chip>;
  const rows = all ? view.messages : view.messages.slice(0, 12);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 style={{ margin: 0 }}>{say('E-mails → tickets', 'E-mails → tickets')}</h2>
      {!c ? (
        <>
          <p className="small" style={{ margin: 0 }}>
            {say(
              'Connectez votre boîte Outlook : chaque nouvel e-mail qui demande un travail (d’un client ou d’un collègue) devient un ticket qui vous est assigné, avec ses pièces jointes ; les réponses dans le même fil s’ajoutent en commentaires.',
              'Connect your Outlook inbox: every new e-mail that asks for work (from a client or a colleague) becomes a ticket assigned to you, with its attachments; replies in the same thread are added as comments.',
            )}
          </p>
          <p className="small muted" style={{ margin: 0 }}>
            {say(
              'Vanguard lit votre boîte de réception sans rien envoyer, déplacer ni supprimer, et seulement les e-mails reçus après la connexion. Le texte des e-mails qui ne sont ni automatiques ni des lettres d’information est lu par Claude (Anthropic) pour décider s’il s’agit d’une tâche. Vous pouvez mettre en pause ou déconnecter à tout moment.',
              'Vanguard reads your inbox without sending, moving or deleting anything, and only e-mails received after you connect. The text of e-mails that are not automatic or newsletters is read by Claude (Anthropic) to decide whether it is a task. You can pause or disconnect at any time.',
            )}
          </p>
          <div className="actions"><a className="btn sm primary" href="/api/mail/microsoft/connect">{say('Connecter Outlook', 'Connect Outlook')}</a></div>
        </>
      ) : (
        <>
          <div className="kv">
            <span className="k">{say('Boîte', 'Inbox')}</span><span>{c.ms_email}</span>
            <span className="k">{say('État', 'Status')}</span><span>{status}</span>
            <span className="k">{say('Dernière lecture', 'Last checked')}</span><span>{c.last_sync_at ? ago(c.last_sync_at, now, say) : say('pas encore', 'not yet')}</span>
          </div>
          {c.failing && c.status !== 'reconnect' && (
            <p className="small" style={{ margin: 0, color: 'var(--warn)' }}>
              {say('La dernière lecture de votre boîte a échoué ; Vanguard réessaie à la prochaine lecture. Si cela dure, reconnectez Outlook.', 'The last check of your inbox failed; Vanguard tries again at the next check. If it goes on, reconnect Outlook.')}
            </p>
          )}
          {c.status === 'reconnect' && (
            <p className="small" style={{ margin: 0, color: 'var(--crit)' }}>
              {say('Microsoft ne laisse plus Vanguard lire votre boîte (mot de passe changé, accès retiré…). Reconnectez-la.', 'Microsoft no longer lets Vanguard read your inbox (password changed, access removed…). Reconnect it.')}
            </p>
          )}
          <div className="actions">
            {c.status === 'reconnect'
              ? <a className="btn sm primary" href="/api/mail/microsoft/connect">{say('Reconnecter Outlook', 'Reconnect Outlook')}</a>
              : <button className="btn sm" disabled={busy !== null} onClick={() => act('pause', () => setMailPausedAction(c.status === 'active'), c.status === 'active' ? say('Mis en pause', 'Paused') : say('Reprise : les e-mails reçus à partir de maintenant', 'Resumed: e-mails received from now on'))}>
                  {c.status === 'active' ? say('Mettre en pause', 'Pause') : say('Reprendre', 'Resume')}
                </button>}
            <button className="btn sm" disabled={busy !== null} onClick={() => void disconnect()}>{say('Déconnecter', 'Disconnect')}</button>
          </div>

          {view.messages.length === 0
            ? <span className="small muted">{say('Aucun e-mail lu ces 30 derniers jours.', 'No e-mail read in the last 30 days.')}</span>
            : (
              <div className="card flush"><table>
                <thead><tr><th>{say('Reçu', 'Received')}</th><th>{say('E-mail', 'E-mail')}</th><th>{say('Résultat', 'Outcome')}</th></tr></thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="small" style={{ whiteSpace: 'nowrap' }}>{row.received_at ? ago(row.received_at, now, say) : ''}</td>
                      <td><b>{row.subject || say('(sans objet)', '(no subject)')}</b><div className="small muted">{row.from_name || row.from_address}</div></td>
                      <td className="small">
                        {(row.status === 'ticket' || row.status === 'comment') && row.ticket_id
                          ? <button className="btn sm ghost" onClick={() => openRoom('tasks', `ticket:${row.ticket_id}`)}>{row.status === 'ticket' ? say('Ticket', 'Ticket') : say('Commentaire sur', 'Comment on')} {row.ticket_key}</button>
                          : row.status === 'skipped' || row.status === 'failed'
                            ? (
                              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                                <span title={reasonNote(row.reason, say)}>
                                  {row.status === 'failed' ? <Chip kind="crit">{say('échec', 'failed')}</Chip> : <Chip kind="dim">{reasonLabel(row.reason, say)}</Chip>}
                                </span>
                                <button className="btn sm" disabled={busy !== null} onClick={() => makeTicket(row)}>{busy === row.id ? say('Création…', 'Creating…') : say('Créer le ticket', 'Create the ticket')}</button>
                              </span>
                            )
                            : <Chip kind="dim">{say('en cours', 'in progress')}</Chip>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          {view.messages.length > 12 && <button className="btn sm ghost" onClick={() => setAll(!all)}>{all ? say('Moins', 'Fewer') : say(`Tout voir (${view.messages.length})`, `See all (${view.messages.length})`)}</button>}
        </>
      )}
    </div>
  );
}

import type { Locale } from "@/lib/i18n/config";
import { Refusal, isRowSecurityRefusal, sqlConstraint, sqlState, tr } from "@/lib/i18n/refusal";
import type { AppRole } from "@/types/auth";

// Who writes a client's relationship record (work.client): one rule for the screens, the server actions and the
// database (work.client's policy "manage", 0008/0011). The administrators (admin, partner, finance lead) create and
// edit any client; a manager the clients they are the account manager of. Employees (accountants, staff, interns),
// supervisors and shareholders read them only: the Clients room shows them no « Nouvelle relation », « Modifier » or
// « Archiver », and a stale screen's save is refused in words, never by a jump to My day.

/** Creates relationship records: the administrators and the managers. */
export const canCreateClients = (role: AppRole | null) => role === "admin" || role === "manager";

/** Edits or archives this client: an administrator, or a manager who is its account manager. */
export function canManageClient(role: AppRole | null, accountManagerId: string | null | undefined, me: string) {
  if (role === "admin") return true;
  return role === "manager" && !!accountManagerId && accountManagerId === me;
}

/** A refusal, in the person's language. */
export const clientRefusals = {
  missingId: (l: Locale) => tr(l, "Identifiant du client manquant.", "Missing client identifier."),
  cannotCreate: (l: Locale) =>
    tr(l, "Votre rôle ne permet pas de créer un client : seuls les administrateurs et les managers le peuvent.", "Your role cannot create clients: only administrators and managers can."),
  cannotEdit: (l: Locale) =>
    tr(l, "Votre rôle ne permet pas de modifier un client : seuls les administrateurs et les managers le peuvent.", "Your role cannot edit clients: only administrators and managers can."),
  cannotEditThis: (l: Locale) =>
    tr(l, "Vous ne pouvez pas modifier ce client : seuls un administrateur et le manager qui en est responsable le peuvent.", "You cannot edit this client: only an administrator or the manager who is its account manager can."),
  cannotArchive: (l: Locale) =>
    tr(l, "Vous ne pouvez pas archiver ce client : seuls un administrateur et le manager qui en est responsable le peuvent.", "You cannot archive this client: only an administrator or the manager who is its account manager can."),
  notOwnCreate: (l: Locale) =>
    tr(l, "Un manager ne crée que les clients dont il est le responsable : choisissez-vous comme responsable.", "Managers can only create clients they are the account manager of: choose yourself as account manager."),
  notOwnEdit: (l: Locale) =>
    tr(l, "Un manager ne modifie que les clients dont il est le responsable, sans confier ce rôle à un autre.", "Managers can only edit clients they are the account manager of, and cannot hand that role to someone else."),
  duplicateName: (l: Locale, name: string) =>
    tr(l, `Un client nommé « ${name} » existe déjà : choisissez un autre nom, ou ouvrez sa fiche.`, `A client named "${name}" already exists: choose another name, or open its page.`),
  notSaved: (l: Locale) => tr(l, "Le client n’a pas pu être enregistré.", "The client could not be saved."),
  notArchived: (l: Locale) => tr(l, "Le client n’a pas pu être archivé.", "The client could not be archived."),
};

/** Why saving a client failed, in the person's language (the database's own English goes to the server's log). */
export function clientSaveFailure(error: unknown, locale: Locale, name: string, editing: boolean) {
  if (error instanceof Refusal) return error.message;
  if (sqlState(error) === "23505" && sqlConstraint(error).startsWith("client_name")) return clientRefusals.duplicateName(locale, name);
  if (isRowSecurityRefusal(error)) return editing ? clientRefusals.notOwnEdit(locale) : clientRefusals.notOwnCreate(locale);
  console.error("[clients]", error instanceof Error ? error.message : error);
  return clientRefusals.notSaved(locale);
}

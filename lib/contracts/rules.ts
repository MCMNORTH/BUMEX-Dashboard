import { parseFormattedNumber } from "@/lib/formatters";
import type { Locale } from "@/lib/i18n/config";
import { Refusal, isRowSecurityRefusal, sqlConstraint, sqlState, tr } from "@/lib/i18n/refusal";
import type { AppRole } from "@/types/auth";
import type { ContractFormValues, ContractRecord, ContractStatus } from "@/types/contract";

// A contract's renewal and who writes contracts: one place for the list, the contract's page, the client's page and the
// server actions (lib/contracts/service.ts, app/(app)/contracts/actions.ts).

/** Days from today to a date (yyyy-mm-dd), in the person's calendar; null without a date. */
export function getDaysUntil(dateValue: string | null | undefined, today: Date = new Date()) {
  if (!dateValue) {
    return null;
  }

  // a calendar date is that day where the person is (new Date("yyyy-mm-dd") would be midnight in London)
  const day = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateValue);
  const date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(dateValue);
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - start.getTime()) / 86400000);
}

// a contract archived or cancelled is over: nothing to renew, whatever its dates
const CLOSED: ContractStatus[] = ["archived", "cancelled"];

/**
 * Where a contract stands for its renewal: its renewal date, else its end date; past → expired, within 30 days →
 * renewing soon. An archived or cancelled one has none (it is not « à renouveler » / to renew, nor « expiré »).
 */
export function getRenewalState(
  contract: { renewal_date?: string | null; end_date?: string | null; status: ContractStatus },
  today: Date = new Date(),
): ContractRecord["renewalState"] {
  if (CLOSED.includes(contract.status)) {
    return "none";
  }

  const days = getDaysUntil(contract.renewal_date ?? contract.end_date ?? null, today);

  if (days === null) {
    return "none";
  }

  if (contract.status === "expired" || days < 0) {
    return "expired";
  }

  if (days <= 30) {
    return "renewing_soon";
  }

  return "scheduled";
}

/** Writes contracts (creates, edits, archives): the administrators and the managers; the database judges which ones. */
export const canEditContracts = (role: AppRole | null) => role === "admin" || role === "manager";

/** A contract's amount as typed, French or plain ("900 000", "1 250,50", "1250.5"); null when it is not a number. */
export function parseContractAmount(value: string) {
  return value.trim() ? parseFormattedNumber(value) : null;
}

/** A refusal, in the person's language. */
export const contractRefusals = {
  missingId: (l: Locale) => tr(l, "Identifiant du contrat manquant.", "Missing contract identifier."),
  required: (l: Locale) =>
    tr(l, "Le titre, le client, le statut, le type de contrat et la devise sont obligatoires.", "Title, client, status, contract type, and currency are required."),
  amount: (l: Locale) =>
    tr(l, "Le montant doit être un nombre positif (par exemple 900 000 ou 1 250,50).", "Amount must be a positive number (for example 900000 or 1250.50)."),
  endBeforeStart: (l: Locale) => tr(l, "La date de fin doit suivre la date de début.", "End date must be after start date."),
  signedAfterStart: (l: Locale) => tr(l, "La date de signature ne peut pas suivre la date de début.", "Signed date should not be after the start date."),
  cannotCreate: (l: Locale) =>
    tr(l, "Votre rôle ne permet pas de créer un contrat : seuls les administrateurs et les managers le peuvent.", "Your role cannot create contracts: only administrators and managers can."),
  cannotEdit: (l: Locale) =>
    tr(l, "Votre rôle ne permet pas de modifier un contrat : seuls les administrateurs et les managers le peuvent.", "Your role cannot edit contracts: only administrators and managers can."),
  cannotArchive: (l: Locale) =>
    tr(l, "Vous ne pouvez pas archiver ce contrat : seuls un administrateur et les managers de son client ou de sa mission le peuvent.", "You cannot archive this contract: only an administrator, or a manager of its client or its mission, can."),
  outOfScope: (l: Locale) =>
    tr(
      l,
      "Un manager ne gère que les contrats de ses clients (dont il est le responsable) ou de ses missions (dont il est responsable ou membre de l’équipe).",
      "Managers can only manage contracts of the clients they are account manager of, or of the missions they lead or staff.",
    ),
  notFound: (l: Locale) => tr(l, "Contrat introuvable : il a peut-être été archivé.", "Contract not found: it may have been archived."),
  duplicateTitle: (l: Locale, title: string) =>
    tr(l, `Ce client a déjà un contrat intitulé « ${title} » : choisissez un autre titre.`, `This client already has a contract titled "${title}": choose another title.`),
  notSaved: (l: Locale) => tr(l, "Le contrat n’a pas pu être enregistré.", "The contract could not be saved."),
  notArchived: (l: Locale) => tr(l, "Le contrat n’a pas pu être archivé.", "The contract could not be archived."),
};

/** What the form holds that the database would refuse, in the person's language; null when it may be saved. */
export function validateContract(values: ContractFormValues, locale: Locale = "en") {
  if (!values.title || !values.client_id || !values.status || !values.contract_type || !values.currency) {
    return contractRefusals.required(locale);
  }

  if (values.amount) {
    const amount = parseContractAmount(values.amount);
    if (amount === null || amount < 0) {
      return contractRefusals.amount(locale);
    }
  }

  if (values.start_date && values.end_date && values.end_date < values.start_date) {
    return contractRefusals.endBeforeStart(locale);
  }

  if (values.signed_date && values.start_date && values.signed_date > values.start_date) {
    return contractRefusals.signedAfterStart(locale);
  }

  return null;
}

/** Why saving a contract failed, in the person's language (the database's own English goes to the server's log). */
export function contractSaveFailure(error: unknown, locale: Locale, title: string) {
  if (error instanceof Refusal) return error.message;
  if (sqlState(error) === "23505" && sqlConstraint(error).startsWith("contract_client_title")) return contractRefusals.duplicateTitle(locale, title);
  if (isRowSecurityRefusal(error)) return contractRefusals.outOfScope(locale);
  console.error("[contracts]", error instanceof Error ? error.message : error);
  return contractRefusals.notSaved(locale);
}

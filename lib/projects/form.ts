import { parseFormattedNumber } from "@/lib/formatters";
import type { Locale } from "@/lib/i18n/config";
import type { ProjectFormValues } from "@/types/project";

// The rules of a mission's form (Vanguard's Missions room: lib/erp/vanguard/mission-actions.ts, vanguard/one/Missions.tsx).
// A refusal names the fields as the form labels them: « Nom de la mission », « Responsable », « Échéance », « Honoraires »…
export function validateProjectValues(values: ProjectFormValues, locale: Locale = "en") {
  const say = (fr: string, en: string) => (locale === "fr" ? fr : en);
  const isInternalProject = values.project_kind === "internal_product" || values.project_kind === "internal_tool";

  if (!values.name || !values.owner_id || !values.status || !values.project_kind) {
    return say("Le nom de la mission, le responsable, le statut et le type sont obligatoires.", "The mission name, the lead, the status and the type are required.");
  }

  if (!isInternalProject && !values.client_id) {
    return say("Choisissez le client de la mission (une mission interne n’en a pas : choisissez alors un type interne).", "Choose the mission’s client (an internal mission has none: choose an internal type then).");
  }

  if (!values.description) {
    return say("Ajoutez une description de la mission : son objet, son périmètre, ses livrables.", "Add a description of the mission: its purpose, scope and deliverables.");
  }

  if (values.start_date && values.end_date && values.end_date < values.start_date) {
    return say("L’échéance doit être après le début.", "The deadline must be after the start.");
  }

  if (values.budget_amount && parseFormattedNumber(values.budget_amount) === null) {
    return say("Les honoraires doivent être un nombre.", "The fee must be a number.");
  }

  if (values.manual_progress) {
    const progress = Number(values.manual_progress);
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
      return say("L’avancement (%) est un nombre entier de 0 à 100.", "The progress (%) is a whole number from 0 to 100.");
    }
  }

  return null;
}

"use server";

import { redirect } from "next/navigation";

import { requireRouteAccess } from "@/lib/auth/server";
import { documentFileProblem } from "@/lib/documents/file-rules";
import {
  createDocument,
  deleteDocument,
  DOCUMENT_NOT_DELETED,
  getDocumentById,
  setDocumentArchiveState,
  updateDocument,
} from "@/lib/documents/service";
import { getCurrentLocale } from "@/lib/i18n/server";
import { asPerson, selectOne } from "@/lib/work/db";
import type { AppRole } from "@/types/auth";
import type {
  DocumentFormValues,
  DocumentRelatedType,
  DocumentType,
  DocumentVisibility,
} from "@/types/document";

export type DocumentActionState = {
  error?: string;
};

type Locale = "en" | "fr";
// a refusal in the person's language (Vanguard's FR/EN switch sets the cookie getCurrentLocale() reads)
const tr = (locale: Locale, fr: string, en: string) => (locale === "fr" ? fr : en);

// what the service refused, in the person's language: its known refusals (English → French); anything else (the
// database's or the storage's own words) said plainly in either language, its detail in the server's log
const SERVICE_REFUSALS: Record<string, string> = {
  "You cannot edit this document.": "Vous ne pouvez pas modifier ce document.",
  "You cannot change this document.": "Vous ne pouvez pas modifier ce document.",
  [DOCUMENT_NOT_DELETED]: "Vous ne pouvez pas supprimer ce document.",
};
function failure(error: unknown, locale: Locale, fr: string, en: string) {
  const message = error instanceof Error ? error.message : null;
  if (message && SERVICE_REFUSALS[message]) return locale === "fr" ? SERVICE_REFUSALS[message] : message;
  if (message) console.error("[documents]", message);
  return tr(locale, fr, en);
}

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseDocumentFormData(formData: FormData): DocumentFormValues {
  return {
    title: getString(formData, "title"),
    description: getString(formData, "description"),
    document_type: getString(formData, "document_type") as DocumentType,
    related_type: getString(formData, "related_type") as DocumentRelatedType,
    related_id: getString(formData, "related_id"),
    visibility: getString(formData, "visibility") as DocumentVisibility,
  };
}

function validate(values: DocumentFormValues, locale: Locale) {
  if (!values.title || !values.document_type || !values.related_type || !values.visibility) {
    return tr(locale, "Le titre, le type de document, le rattachement et la visibilité sont obligatoires.", "Title, document type, related scope, and visibility are required.");
  }

  if (values.related_type !== "archive" && !values.related_id) {
    return tr(locale, "Choisissez l’élément auquel rattacher le document.", "Please choose a linked record for the selected relation.");
  }

  return null;
}

function canManageDocument(role: AppRole) {
  return role !== "shareholder" && role !== "supervisor";
}

export async function createDocumentAction(
  _prevState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  const auth = await requireRouteAccess("documents");
  const locale = await getCurrentLocale();

  if (!canManageDocument(auth.role)) {
    return { error: tr(locale, "Vous n’avez pas le droit d’envoyer des documents.", "You do not have permission to upload documents.") };
  }

  const values = parseDocumentFormData(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  const file = formData.get("file");
  const problem = file instanceof File ? documentFileProblem(file, locale) : documentFileProblem({ name: "", size: 0 }, locale);

  if (problem || !(file instanceof File)) {
    return { error: problem ?? undefined };
  }

  try {
    await createDocument(values, file, auth.profile.id);
  } catch (error) {
    return { error: failure(error, locale, "Le document n’a pas pu être envoyé.", "The document could not be uploaded.") };
  }

  redirect("/documents?toast=document-uploaded");
}

export async function updateDocumentAction(
  _prevState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  const auth = await requireRouteAccess("documents");
  const locale = await getCurrentLocale();
  const documentId = getString(formData, "document_id");

  if (!documentId) {
    return { error: tr(locale, "Le document à modifier n’est pas indiqué.", "Missing document identifier.") };
  }

  if (!canManageDocument(auth.role)) {
    return { error: tr(locale, "Vous n’avez pas le droit de modifier des documents.", "You do not have permission to update documents.") };
  }

  const values = parseDocumentFormData(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  try {
    await updateDocument(documentId, values, auth.profile.id);
  } catch (error) {
    return { error: failure(error, locale, "Le document n’a pas pu être modifié.", "The document could not be updated.") };
  }

  redirect(`/documents?document=${documentId}&toast=document-updated`);
}

export async function toggleDocumentArchiveAction(formData: FormData) {
  const auth = await requireRouteAccess("documents");
  const documentId = getString(formData, "document_id");
  const nextState = getString(formData, "next_state");

  if (!documentId || !canManageDocument(auth.role)) {
    redirect("/documents?toast=document-action-error");
  }

  try {
    await setDocumentArchiveState(documentId, nextState === "archived", auth.profile.id);
  } catch {
    redirect("/documents?toast=document-action-error");
  }

  redirect(`/documents?document=${documentId}&toast=${nextState === "archived" ? "document-archived" : "document-restored"}`);
}

export async function deleteDocumentAction(formData: FormData) {
  const auth = await requireRouteAccess("documents");
  const documentId = getString(formData, "document_id");

  if (!documentId || !canManageDocument(auth.role)) {
    redirect("/documents?toast=document-action-error");
  }

  const document = await getDocumentById(documentId, auth.role);

  if (!document) {
    redirect("/documents?toast=document-action-error");
  }

  try {
    await deleteDocument(document.id, auth.profile.id);
  } catch {
    redirect(`/documents?document=${document.id}&toast=document-action-error`);
  }

  redirect("/documents?toast=document-deleted");
}

// ---- BUMEX Vanguard (vanguard/one/Documents.tsx): the same rules, an answer instead of a redirect ----

/** Uploads a document (no document_id, a file) or updates one (document_id). */
export async function saveDocumentAction(formData: FormData): Promise<DocumentActionState & { success?: boolean }> {
  const auth = await requireRouteAccess("documents");
  const locale = await getCurrentLocale();
  const documentId = getString(formData, "document_id");

  if (!canManageDocument(auth.role)) {
    return {
      error: documentId
        ? tr(locale, "Vous n’avez pas le droit de modifier des documents.", "You do not have permission to update documents.")
        : tr(locale, "Vous n’avez pas le droit d’envoyer des documents.", "You do not have permission to upload documents."),
    };
  }

  const values = parseDocumentFormData(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  try {
    if (documentId) {
      await updateDocument(documentId, values, auth.profile.id);
    } else {
      const file = formData.get("file");
      const problem = file instanceof File ? documentFileProblem(file, locale) : documentFileProblem({ name: "", size: 0 }, locale);
      if (problem || !(file instanceof File)) {
        return { error: problem ?? undefined };
      }
      await createDocument(values, file, auth.profile.id);
    }
  } catch (error) {
    return { error: failure(error, locale, "Le document n’a pas pu être enregistré.", "The document could not be saved.") };
  }

  return { success: true };
}

/** Archives, restores or deletes a document. */
export async function changeDocumentAction(documentId: string, change: "archive" | "restore" | "delete"): Promise<DocumentActionState & { success?: boolean }> {
  const auth = await requireRouteAccess("documents");
  const locale = await getCurrentLocale();
  const refused = { error: tr(locale, "Vous n’avez pas le droit de modifier ce document.", "You do not have permission to change this document.") };

  if (!documentId || !canManageDocument(auth.role)) {
    return refused;
  }

  try {
    if (change === "delete") {
      const document = await getDocumentById(String(documentId), auth.role);
      if (!document) {
        return refused;
      }
      await deleteDocument(document.id, auth.profile.id);
    } else {
      await setDocumentArchiveState(String(documentId), change === "archive", auth.profile.id);
    }
  } catch (error) {
    // a deletion the rules refused (nothing deleted) is a refusal, never a success (lib/documents/service.ts deleteDocument)
    return {
      error: change === "delete"
        ? failure(error, locale, "Le document n’a pas pu être supprimé.", "The document could not be deleted.")
        : failure(error, locale, "Le document n’a pas pu être modifié.", "The document could not be changed."),
    };
  }

  return { success: true };
}

// ---- a ticket's attachments (vanguard/one/Ticket.tsx) ----
// Whoever may attach files to the ticket — the database's rule, work.can_manage_document('task', …): an admin, the
// mission's lead or team manager, the ticket's assignee or reporter (0012) — adds and removes its attachments from the
// ticket, without the Documents area (the "documents" route stays the admin's, managers' and shareholders'). The file
// is the ticket's: an internal document of type "other", tied to that ticket whatever the browser sends.

async function canAttachToTicket(ticketId: string) {
  const row = await asPerson((tx) => selectOne<{ ok: boolean }>(tx, "select work.can_manage_document('task', $1::uuid) as ok", [ticketId])).catch(() => null);
  return Boolean(row?.ok);
}

/** Adds one file (`file`) to a ticket's attachments. */
export async function attachToTicketAction(ticketId: string, formData: FormData): Promise<DocumentActionState & { success?: boolean }> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();
  const refused = { error: tr(locale, "Vous ne pouvez pas joindre de fichier à ce ticket.", "You cannot attach files to this ticket.") };
  const id = String(ticketId ?? "");

  if (auth.role === "shareholder" || !id || !(await canAttachToTicket(id))) {
    return refused;
  }

  const file = formData.get("file");
  const problem = file instanceof File ? documentFileProblem(file, locale) : documentFileProblem({ name: "", size: 0 }, locale);
  if (problem || !(file instanceof File)) {
    return { error: problem ?? undefined };
  }

  const title = (getString(formData, "title") || file.name.replace(/\.[^.]+$/, "") || file.name).slice(0, 200);
  try {
    await createDocument(
      { title, description: "", document_type: "other", related_type: "task", related_id: id, visibility: "internal" },
      file,
      auth.profile.id,
    );
  } catch (error) {
    return { error: failure(error, locale, `« ${file.name} » n’a pas pu être joint.`, `"${file.name}" could not be attached.`) };
  }

  return { success: true };
}

/** Removes one of a ticket's attachments (a document tied to a ticket, nothing else). */
export async function removeTicketAttachmentAction(documentId: string): Promise<DocumentActionState & { success?: boolean }> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();
  const refused = { error: tr(locale, "Vous ne pouvez pas supprimer cette pièce jointe.", "You cannot delete this attachment.") };

  if (auth.role === "shareholder" || !documentId) {
    return refused;
  }

  const document = await asPerson((tx) =>
    selectOne<{ id: string; related_id: string | null }>(tx, "select id, related_id from work.document where id = $1::uuid and related_type = 'task'", [String(documentId)]),
  ).catch(() => null);

  if (!document?.related_id || !(await canAttachToTicket(document.related_id))) {
    return refused;
  }

  try {
    await deleteDocument(document.id, auth.profile.id);
  } catch {
    return { error: tr(locale, "La pièce jointe n’a pas pu être supprimée.", "The attachment could not be deleted.") };
  }

  return { success: true };
}

import type { Locale } from "@/lib/i18n/config";
import { tr } from "@/lib/i18n/refusal";
import type { InternalNoteActionState } from "@/types/note";

// An internal note's rules said where they are checked (lib/notes/service.ts, app/(app)/notes/actions.ts) and shown
// beside the form (vanguard/one/Conversation.tsx): a title of 3 characters at least, a text of 10.

export const NOTE_TITLE_MIN = 3;
export const NOTE_BODY_MIN = 10;

/** Whether a title and a text are long enough to be saved (the form's « Enregistrer » waits for it). */
export const noteIsComplete = (title: string, body: string) => title.trim().length >= NOTE_TITLE_MIN && body.trim().length >= NOTE_BODY_MIN;

export function validateNoteValues(title: string, body: string, locale: Locale = "en"): InternalNoteActionState | null {
  if (!title.trim()) {
    return { error: tr(locale, "Le titre de la note est obligatoire.", "Note title is required.") };
  }

  if (title.trim().length < NOTE_TITLE_MIN) {
    return { error: tr(locale, `Le titre de la note est trop court (${NOTE_TITLE_MIN} caractères au moins).`, `Note title is too short (${NOTE_TITLE_MIN} characters at least).`) };
  }

  if (!body.trim()) {
    return { error: tr(locale, "Le texte de la note est obligatoire.", "Note body is required.") };
  }

  if (body.trim().length < NOTE_BODY_MIN) {
    return { error: tr(locale, `Le texte de la note est trop court (${NOTE_BODY_MIN} caractères au moins).`, `Note body is too short (${NOTE_BODY_MIN} characters at least).`) };
  }

  return null;
}

/** A refusal, in the person's language. */
export const noteRefusals = {
  cannotCreate: (l: Locale) => tr(l, "Votre rôle ne permet pas d’ajouter une note ici.", "You do not have permission to create notes on this entity."),
  visibility: (l: Locale) => tr(l, "Votre rôle ne permet pas cette visibilité.", "You do not have permission to use this visibility level."),
  notFound: (l: Locale) => tr(l, "Note introuvable : elle a peut-être été archivée.", "Note not found: it may have been archived."),
  archivedEdit: (l: Locale) => tr(l, "Une note archivée ne se modifie plus.", "Archived notes cannot be edited."),
  archivedPin: (l: Locale) => tr(l, "Une note archivée ne s’épingle plus.", "Archived notes cannot be pinned."),
  cannotUpdate: (l: Locale) => tr(l, "Vous n’avez pas le droit de modifier cette note.", "You do not have permission to update this note."),
  cannotPin: (l: Locale) => tr(l, "Vous n’avez pas le droit d’épingler cette note.", "You do not have permission to pin this note."),
  cannotArchive: (l: Locale) => tr(l, "Vous n’avez pas le droit d’archiver cette note.", "You do not have permission to archive this note."),
  notCreated: (l: Locale) => tr(l, "La note n’a pas pu être ajoutée.", "Unable to create note."),
  notUpdated: (l: Locale) => tr(l, "La note n’a pas pu être modifiée.", "Unable to update note."),
  notPinned: (l: Locale) => tr(l, "La note n’a pas pu être épinglée ou désépinglée.", "Unable to pin or unpin this note."),
  notArchived: (l: Locale) => tr(l, "La note n’a pas pu être archivée.", "Unable to archive this note."),
};

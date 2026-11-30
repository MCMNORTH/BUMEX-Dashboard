"use server";

import { revalidatePath } from "next/cache";

import { requireAuthenticatedUser } from "@/lib/auth/server";
import { Refusal, isRowSecurityRefusal } from "@/lib/i18n/refusal";
import { getCurrentLocale } from "@/lib/i18n/server";
import { noteRefusals, validateNoteValues } from "@/lib/notes/rules";
import { archiveNote, createNote, togglePinnedNote, updateNote } from "@/lib/notes/service";
import type { InternalNoteActionState, InternalNoteEntityType, NoteVisibility } from "@/types/note";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getBoolean(formData: FormData, key: string) {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

// Every answer is in the person's language (Vanguard's FR/EN switch sets the cookie getCurrentLocale() reads): the
// service's refusals as they are, the database's (row-level security) as the refusal they are, anything else said
// plainly (its English detail goes to the server's log). Nothing is thrown at the screen, which would read a refusal
// as « Serveur injoignable ».
function failure(error: unknown, refused: string, fallback: string): InternalNoteActionState {
  if (error instanceof Refusal) return { error: error.message };
  if (isRowSecurityRefusal(error)) return { error: refused };
  console.error("[notes]", error instanceof Error ? error.message : error);
  return { error: fallback };
}

export async function createNoteAction(
  _prevState: InternalNoteActionState,
  formData: FormData,
): Promise<InternalNoteActionState> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const title = getString(formData, "title");
  const body = getString(formData, "body");
  const validation = validateNoteValues(title, body, locale);
  const returnPath = getString(formData, "return_path");

  if (validation) {
    return validation;
  }

  try {
    await createNote(
      {
        entity_type: getString(formData, "entity_type") as InternalNoteEntityType,
        entity_id: getString(formData, "entity_id"),
        title,
        body,
        visibility: getString(formData, "visibility") as NoteVisibility,
        pinned: getBoolean(formData, "pinned"),
      },
      { id: auth.profile.id, role: auth.role },
      locale,
    );

    if (returnPath) {
      revalidatePath(returnPath);
    }

    return { success: true };
  } catch (error) {
    return failure(error, noteRefusals.cannotCreate(locale), noteRefusals.notCreated(locale));
  }
}

export async function updateNoteAction(
  _prevState: InternalNoteActionState,
  formData: FormData,
): Promise<InternalNoteActionState> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const title = getString(formData, "title");
  const body = getString(formData, "body");
  const validation = validateNoteValues(title, body, locale);
  const returnPath = getString(formData, "return_path");

  if (validation) {
    return validation;
  }

  try {
    await updateNote(
      getString(formData, "note_id"),
      {
        entity_type: getString(formData, "entity_type") as InternalNoteEntityType,
        entity_id: getString(formData, "entity_id"),
        title,
        body,
        visibility: getString(formData, "visibility") as NoteVisibility,
        pinned: getBoolean(formData, "pinned"),
      },
      { id: auth.profile.id, role: auth.role },
      locale,
    );

    if (returnPath) {
      revalidatePath(returnPath);
    }

    return { success: true };
  } catch (error) {
    return failure(error, noteRefusals.cannotUpdate(locale), noteRefusals.notUpdated(locale));
  }
}

export async function togglePinnedNoteAction(formData: FormData): Promise<InternalNoteActionState> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const returnPath = getString(formData, "return_path");

  try {
    await togglePinnedNote(getString(formData, "note_id"), getBoolean(formData, "pinned"), {
      id: auth.profile.id,
      role: auth.role,
    }, locale);
    return { success: true };
  } catch (error) {
    return failure(error, noteRefusals.cannotPin(locale), noteRefusals.notPinned(locale));
  } finally {
    if (returnPath) {
      revalidatePath(returnPath);
    }
  }
}

export async function archiveNoteAction(formData: FormData): Promise<InternalNoteActionState> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const returnPath = getString(formData, "return_path");

  try {
    await archiveNote(getString(formData, "note_id"), { id: auth.profile.id, role: auth.role }, locale);
    return { success: true };
  } catch (error) {
    return failure(error, noteRefusals.cannotArchive(locale), noteRefusals.notArchived(locale));
  } finally {
    if (returnPath) {
      revalidatePath(returnPath);
    }
  }
}

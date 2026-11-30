"use server";

import { redirect } from "next/navigation";

import { requireAuthenticatedUser, requireRouteAccess } from "@/lib/auth/server";
import { canCreateClients, canManageClient, clientRefusals, clientSaveFailure } from "@/lib/clients/rules";
import { archiveClient, createClientRecord, getClientById, updateClient } from "@/lib/clients/service";
import type { Locale } from "@/lib/i18n/config";
import { Refusal, tr } from "@/lib/i18n/refusal";
import { getCurrentLocale } from "@/lib/i18n/server";
import type { AppRole } from "@/types/auth";
import type { ClientFormValues, ClientStatus, ClientType, ProspectStage } from "@/types/client";

export type ClientActionState = {
  error?: string;
  values?: ClientFormValues;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseClientFormData(formData: FormData): ClientFormValues {
  return {
    name: getString(formData, "name"),
    legal_name: getString(formData, "legal_name"),
    type: getString(formData, "type") as ClientType,
    industry: getString(formData, "industry"),
    contact_email: getString(formData, "contact_email"),
    contact_phone: getString(formData, "contact_phone"),
    address: getString(formData, "address"),
    country: getString(formData, "country"),
    city: getString(formData, "city"),
    website: getString(formData, "website"),
    tax_id: getString(formData, "tax_id"),
    status: getString(formData, "status") as ClientStatus,
    prospect_stage: getString(formData, "prospect_stage") as ProspectStage | "",
    next_follow_up_at: getString(formData, "next_follow_up_at"),
    account_manager_id: getString(formData, "account_manager_id"),
    notes: getString(formData, "notes"),
  };
}

// a refusal in the person's language (Vanguard's FR/EN switch sets the cookie getCurrentLocale() reads)
function validate(values: ClientFormValues, locale: Locale = "en") {
  if (!values.name || !values.type || !values.status) {
    return tr(locale, "Le nom, le type et le statut du client sont obligatoires.", "Client name, type, and status are required.");
  }

  if (values.contact_email && !/^[^\s@]+@[^\s@]+$/.test(values.contact_email)) {
    return tr(locale, "L’e-mail de contact n’est pas valide.", "Contact email must be valid.");
  }

  if (values.website) {
    let protocol = "";
    try {
      protocol = new URL(values.website).protocol;
    } catch {
      protocol = "";
    }

    if (!["http:", "https:"].includes(protocol)) {
      return tr(locale, "Le site web doit être une adresse complète (https://…).", "Website must be a full web address (https://…).");
    }
  }

  return null;
}

// a manager who names no account manager is the client's (who may write a client: lib/clients/rules.ts)
function normalizeClientOwnership(values: ClientFormValues, currentUserId: string, role: AppRole): ClientFormValues {
  if (role === "manager" && !values.account_manager_id) {
    return {
      ...values,
      account_manager_id: currentUserId,
    };
  }

  return values;
}

export async function createClientAction(
  _prevState: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  formData.delete("client_id");
  const result = await saveClient(formData);
  if (result.error) {
    return result;
  }
  redirect("/clients?toast=client-created");
}

export async function updateClientAction(
  _prevState: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  const clientId = getString(formData, "client_id");

  if (!clientId) {
    return { error: clientRefusals.missingId(await getCurrentLocale()), values: parseClientFormData(formData) };
  }

  const result = await saveClient(formData);
  if (result.error) {
    return result;
  }
  redirect(`/clients/${clientId}?toast=client-updated`);
}

/** Creates (no client_id) or updates a client, answering instead of redirecting (BUMEX Vanguard's Clients room). */
export async function saveClientAction(formData: FormData): Promise<ClientActionState & { success?: boolean }> {
  return saveClient(formData);
}

// Who may write a client is one rule (lib/clients/rules.ts, the database's): a person it refuses is told so in their
// language, not sent to My day (requireRouteAccess("clients") did that to an ERP accountant, a BUMEX One employee).
async function saveClient(formData: FormData): Promise<ClientActionState & { success?: boolean }> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const clientId = getString(formData, "client_id");

  if (!canCreateClients(auth.role)) {
    return { error: clientId ? clientRefusals.cannotEdit(locale) : clientRefusals.cannotCreate(locale), values: parseClientFormData(formData) };
  }

  const values = normalizeClientOwnership(parseClientFormData(formData), auth.profile.id, auth.role);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError, values };
  }

  if (!canManageClient(auth.role, values.account_manager_id, auth.profile.id)) {
    return { error: clientId ? clientRefusals.notOwnEdit(locale) : clientRefusals.notOwnCreate(locale), values };
  }

  try {
    if (clientId) {
      await updateClient(clientId, values, auth.profile.id, locale);
    } else {
      await createClientRecord(values, auth.profile.id, getString(formData, "floor") || null, locale);
    }
  } catch (error) {
    return { error: clientSaveFailure(error, locale, values.name, Boolean(clientId)), values };
  }

  return { success: true };
}

/** Archiving a client from BUMEX Vanguard: the same rules as archiveClientAction, an answer instead of a redirect. */
export async function shelveClientAction(clientId: string): Promise<{ error?: string; success?: boolean }> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const refused = { error: clientRefusals.cannotArchive(locale) };

  if (!clientId || !canCreateClients(auth.role)) {
    return refused;
  }

  try {
    const client = await getClientById(String(clientId), auth.role);

    if (!client || !canManageClient(auth.role, client.account_manager_id, auth.profile.id)) {
      return refused;
    }

    await archiveClient(client.id, auth.profile.id, locale);
  } catch (error) {
    if (error instanceof Refusal) return { error: error.message };
    console.error("[clients]", error instanceof Error ? error.message : error);
    return { error: clientRefusals.notArchived(locale) };
  }

  return { success: true };
}

export async function archiveClientAction(formData: FormData) {
  const auth = await requireRouteAccess("clients");
  const clientId = getString(formData, "client_id");

  if (!clientId) {
    redirect("/clients?toast=client-archive-error");
  }

  if (!canCreateClients(auth.role)) {
    redirect(`/clients/${clientId}?toast=client-archive-error`);
  }

  const client = await getClientById(clientId, auth.role);

  if (!client) {
    redirect("/clients?toast=client-archive-error");
  }

  if (!canManageClient(auth.role, client.account_manager_id, auth.profile.id)) {
    redirect(`/clients/${clientId}?toast=client-archive-error`);
  }

  await archiveClient(clientId, auth.profile.id);
  redirect("/clients?toast=client-archived");
}

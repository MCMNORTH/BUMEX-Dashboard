"use server";

import { redirect } from "next/navigation";

import { requireAuthenticatedUser, requireRouteAccess } from "@/lib/auth/server";
import { getClientById } from "@/lib/clients/service";
import { canEditContracts, contractRefusals, contractSaveFailure, validateContract } from "@/lib/contracts/rules";
import { archiveContract, createContract, getContractById, updateContract } from "@/lib/contracts/service";
import { Refusal } from "@/lib/i18n/refusal";
import { getCurrentLocale } from "@/lib/i18n/server";
import { getProjectById } from "@/lib/projects/service";
import type { AppRole } from "@/types/auth";
import type { ContractFormValues, ContractStatus, ContractType } from "@/types/contract";

export type ContractActionState = {
  error?: string;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseContractFormData(formData: FormData): ContractFormValues {
  return {
    title: getString(formData, "title"),
    contract_number: getString(formData, "contract_number"),
    client_id: getString(formData, "client_id"),
    project_id: getString(formData, "project_id"),
    status: getString(formData, "status") as ContractStatus,
    contract_type: getString(formData, "contract_type") as ContractType,
    start_date: getString(formData, "start_date"),
    end_date: getString(formData, "end_date"),
    signed_date: getString(formData, "signed_date"),
    renewal_date: getString(formData, "renewal_date"),
    amount: getString(formData, "amount"),
    currency: getString(formData, "currency"),
    payment_terms: getString(formData, "payment_terms"),
    responsible_user_id: getString(formData, "responsible_user_id"),
    notes: getString(formData, "notes"),
  };
}

// (the form's checks, in the person's language: lib/contracts/rules.ts validateContract)

async function canManageScope(
  role: AppRole,
  userId: string,
  clientId: string,
  projectId?: string | null,
  responsibleUserId?: string | null,
) {
  if (role === "admin") {
    return true;
  }

  if (role === "shareholder" || role === "supervisor") {
    return false;
  }

  const client = await getClientById(clientId, role);
  const project = projectId ? await getProjectById(projectId) : null;

  return (
    client?.account_manager_id === userId
    || project?.owner_id === userId
    || responsibleUserId === userId
  );
}

export async function createContractAction(
  _prevState: ContractActionState,
  formData: FormData,
): Promise<ContractActionState> {
  formData.delete("contract_id");
  const result = await saveContract(formData);
  if (result.error) {
    return result;
  }
  redirect("/contracts?toast=contract-created");
}

export async function updateContractAction(
  _prevState: ContractActionState,
  formData: FormData,
): Promise<ContractActionState> {
  const contractId = getString(formData, "contract_id");

  if (!contractId) {
    return { error: contractRefusals.missingId(await getCurrentLocale()) };
  }

  const result = await saveContract(formData);
  if (result.error) {
    return result;
  }
  redirect(`/contracts/${contractId}?toast=contract-updated`);
}

/** Creates (no contract_id) or updates a contract, answering instead of redirecting (BUMEX Vanguard's Clients room). */
export async function saveContractAction(formData: FormData): Promise<ContractActionState & { success?: boolean }> {
  return saveContract(formData);
}

// Who writes contracts: the administrators and the managers (lib/contracts/rules.ts); which ones a manager may, the
// database judges (work.contract's policy "manage": their clients' and their missions'), and its refusal is said in
// the person's language like every other (a duplicate title too), never as "server unreachable" nor by a jump to My day.
async function saveContract(formData: FormData): Promise<ContractActionState & { success?: boolean }> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const contractId = getString(formData, "contract_id");

  if (!canEditContracts(auth.role)) {
    return { error: contractId ? contractRefusals.cannotEdit(locale) : contractRefusals.cannotCreate(locale) };
  }

  const values = parseContractFormData(formData);
  const validationError = validateContract(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  try {
    if (!contractId) {
      await createContract(values, auth.profile.id, locale);
      return { success: true };
    }

    const existingContract = await getContractById(contractId, auth.role);

    if (!existingContract) {
      return { error: contractRefusals.notFound(locale) };
    }

    await updateContract(contractId, values, auth.profile.id, locale);
  } catch (error) {
    return { error: contractSaveFailure(error, locale, values.title) };
  }

  return { success: true };
}

/** Archiving a contract from BUMEX Vanguard: the same rules as archiveContractAction, an answer instead of a redirect. */
export async function shelveContractAction(contractId: string): Promise<ContractActionState & { success?: boolean }> {
  const auth = await requireAuthenticatedUser();
  const locale = await getCurrentLocale();
  const refused = { error: contractRefusals.cannotArchive(locale) };

  if (!contractId || !canEditContracts(auth.role)) {
    return refused;
  }

  try {
    const contract = await getContractById(String(contractId), auth.role);

    if (!contract) {
      return { error: contractRefusals.notFound(locale) };
    }

    await archiveContract(contract.id, auth.profile.id, locale);
  } catch (error) {
    if (error instanceof Refusal) return { error: error.message };
    console.error("[contracts]", error instanceof Error ? error.message : error);
    return { error: contractRefusals.notArchived(locale) };
  }

  return { success: true };
}

export async function archiveContractAction(formData: FormData) {
  const auth = await requireRouteAccess("contracts");
  const contractId = getString(formData, "contract_id");

  if (!contractId) {
    redirect("/contracts?toast=contract-archive-error");
  }

  if (auth.role === "shareholder" || auth.role === "supervisor") {
    redirect(`/contracts/${contractId}?toast=contract-archive-error`);
  }

  const contract = await getContractById(contractId, auth.role);

  if (!contract) {
    redirect("/contracts?toast=contract-archive-error");
  }

  if (!(await canManageScope(
    auth.role,
    auth.profile.id,
    contract.client_id,
    contract.project_id,
    contract.responsible_user_id,
  ))) {
    redirect(`/contracts/${contractId}?toast=contract-archive-error`);
  }

  await archiveContract(contractId, auth.profile.id);
  redirect("/contracts?toast=contract-archived");
}

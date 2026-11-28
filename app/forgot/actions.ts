"use server";

import { getAppBaseUrl } from "@/lib/app-url";
import { requestPasswordLink } from "@/lib/erp/permissions";
import { callerAddress, resetRequested, withThrottle } from "@/lib/auth/throttle";

export type ForgotPasswordState = { sent?: boolean };

// "Forgot password?" (app/forgot): the same answer whatever the address, so nobody learns who has an account. Beyond 3
// requests an hour for an address, or 10 from one caller, nothing is sent: the answer stays the same (lib/auth/throttle.ts).
export async function forgotPasswordAction(_prev: ForgotPasswordState, formData: FormData): Promise<ForgotPasswordState> {
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw : "";
  const ip = await callerAddress();
  if (await withThrottle((tx) => resetRequested(tx, email, ip), true)) {
    await requestPasswordLink(email, await getAppBaseUrl());
  }
  return { sent: true };
}

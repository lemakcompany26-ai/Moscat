
import { supabase } from "./supabase";

export function newOtpRequestKey() {
  return globalThis.crypto?.randomUUID?.() ||
    `moscat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function otpOrderAction(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke(
    "moscat-otp-orders",
    { body: { action, ...payload } }
  );

  if (error && !data) throw new Error(error.message || "OTP request failed.");

  if (!data?.success) {
    throw new Error(data?.message || "OTP request failed.");
  }

  return data;
}

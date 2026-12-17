import { supabase } from "./supabase";

const FUNCTION = "moscat-otp-orders";

export async function otpAction(action, payload = {}) {
  const { data: session } = await supabase.auth.getSession();

  if (!session?.session) {
    throw new Error("Please sign in to MOSCAT.");
  }

  const { data, error } = await supabase.functions.invoke(FUNCTION, {
    body: { action, ...payload }
  });

  if (error) throw new Error(error.message || "OTP request failed.");
  if (data?.error) throw new Error(data.error.message || data.error);

  return data;
}

export const cancelOtpOrder = orderId =>
  otpAction("cancel", { orderId });

export const refreshOtpOrder = orderId =>
  otpAction("refresh", { orderId });

export const createOtpOrder = payload =>
  otpAction("create", payload);

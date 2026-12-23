
import { supabase } from "./supabase";

export async function otpCatalog(server_key, service_slug, params = {}) {
  const { data, error } = await supabase.functions.invoke("moscat-otp-catalog", {
    body: { action: "catalog", server_key, service_slug, ...params }
  });

  if (data?.success === false) {
    const e = new Error(data.message || "Live listings unavailable. Retry.");
    e.code = data.code;
    e.status = data.upstream_status || null;
    throw e;
  }

  if (error) {
    const e = new Error("MOSCAT could not connect to live listings. Retry.");
    e.code = "FUNCTION_REQUEST_FAILED";
    e.status = error.context?.status || null;
    throw e;
  }

  if (!data?.success) throw new Error("No live catalogue response.");
  return data;
}

export async function otpHealth(server_key, service_slug = "sms-otp") {
  const { data, error } = await supabase.functions.invoke("moscat-otp-catalog", {
    body: { action: "health", server_key, service_slug }
  });
  if (error) throw new Error("Connection check failed.");
  if (!data?.success) throw new Error(data?.message || "Connection check failed.");
  return data;
}

export const otpRows = v => {
  if (Array.isArray(v)) return v;
  if (!v || typeof v !== "object") return [];
  for (const k of ["data","results","items","countries","services","apps","prices","areas","durations","products","domains","stock","plans","listings"]) {
    if (Array.isArray(v[k])) return v[k];
  }
  for (const k of ["data","result","response"]) {
    const rows = otpRows(v[k]);
    if (rows.length) return rows;
  }
  return ["price","price_ngn","amount","name","serviceName","service_name","area_code","months","duration","id","ID"].some(k => v[k] !== undefined) ? [v] : [];
};

export const otpName = x => typeof x === "string" ? x :
  x?.serviceName || x?.service_name || x?.name || x?.title || x?.label || x?.service || x?.app || x?.platform || "Service";

export const otpId = x => typeof x === "string" ? x :
  x?.ID ?? x?.id ?? x?.service_id ?? x?.service ?? x?.serviceName ?? otpName(x);

export const otpCountryName = x =>
  x?.name || x?.country_name || x?.country || x?.title || "Country";

export const otpCountryCode = x =>
  String(x?.iso || x?.iso2 || x?.country_code || x?.short_name || x?.code || "").toUpperCase();

export const otpCountryId = x =>
  x?.rental_id ?? x?.ID ?? x?.id ?? x?.country_id ?? x?.code;

export const otpFlag = x => {
  const c = otpCountryCode(x);
  return c.length === 2
    ? String.fromCodePoint(...[...c].map(v => 127397 + v.charCodeAt(0)))
    : x?.flag || "🌍";
};

export const otpPrice = x =>
  x?.selling_price_ngn ?? x?.selling_price ?? x?.price_ngn ?? x?.price ?? x?.amount_ngn ?? x?.amount ?? x?.cost ?? null;

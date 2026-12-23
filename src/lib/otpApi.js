import { supabase } from "./supabase";

export async function otpCatalog(server_key, service_slug, params = {}) {
  const { data, error } = await supabase.functions.invoke("moscat-otp-catalog", {
    body: { action: "catalog", server_key, service_slug, ...params }
  });
  if (error && !data) throw new Error(error.message || "Catalogue request failed.");
  if (!data?.success) throw new Error(data?.message || "Live catalogue unavailable.");
  return data;
}

export async function otpHealth(server_key, service_slug = "sms-otp") {
  const { data, error } = await supabase.functions.invoke("moscat-otp-catalog", {
    body: { action: "health", server_key, service_slug }
  });
  if (error) throw new Error(error.message);
  if (!data?.success) throw new Error(data?.message || "Connection check failed.");
  return data;
}

export const otpRows = value => {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of [
    "data", "results", "items", "countries", "services", "apps",
    "prices", "areas", "durations", "products", "domains", "stock",
    "plans", "listings"
  ]) {
    if (Array.isArray(value[key])) return value[key];
  }
  for (const key of ["data", "result", "response"]) {
    if (value[key] && typeof value[key] === "object") {
      const rows = otpRows(value[key]);
      if (rows.length) return rows;
    }
  }
  return [
    "price", "price_ngn", "amount", "amount_ngn", "serviceName",
    "service_name", "name", "area_code", "areaCode", "months",
    "duration", "time", "ID", "id"
  ].some(key => value[key] !== undefined) ? [value] : [];
};

export const otpName = x => typeof x === "string" ? x :
  x?.serviceName || x?.service_name || x?.name || x?.title ||
  x?.label || x?.service || x?.app || x?.platform || "Service";

export const otpId = x => typeof x === "string" ? x :
  x?.ID ?? x?.id ?? x?.service_id ?? x?.service ?? x?.serviceName ??
  x?.service_name ?? otpName(x);

export const otpCountryName = x =>
  x?.name || x?.country_name || x?.country || x?.title || "Country";

export const otpCountryCode = x => String(
  x?.iso || x?.iso2 || x?.country_code || x?.short_name || x?.code || ""
).toUpperCase();

export const otpCountryId = x =>
  x?.ID ?? x?.id ?? x?.country_id ?? x?.country ?? x?.code;

export const otpFlag = x => {
  const code = otpCountryCode(x);
  return code.length === 2
    ? String.fromCodePoint(...[...code].map(c => 127397 + c.charCodeAt(0)))
    : x?.flag || "🌍";
};

export const otpPrice = x =>
  x?.selling_price_ngn ?? x?.selling_price ?? x?.price_ngn ??
  x?.price ?? x?.amount_ngn ?? x?.cost ?? x?.amount ?? null;

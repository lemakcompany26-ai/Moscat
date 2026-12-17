
import { supabase } from "./supabase";

const FUNCTION_NAME = "moscat-provider-catalog";

export async function providerCatalog(action, params = {}) {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;
  if (!sessionData.session) {
    throw new Error("Please sign in to MOSCAT first.");
  }

  const { data, error } = await supabase.functions.invoke(
    FUNCTION_NAME,
    { body: { action, ...params } }
  );

  if (error) {
    if (error.context?.status === 401) {
      throw new Error("Your MOSCAT session has expired. Sign in again.");
    }
    throw new Error(error.message || "Provider request failed.");
  }

  if (data?.error) {
    throw new Error(data.error.message || data.error);
  }

  return data;
}

export const fleexa = {
  profile: () => providerCatalog("profile"),
  balance: () => providerCatalog("balance"),
  usCountries: () => providerCatalog("us_sms_countries"),
  usApps: () => providerCatalog("us_sms_apps"),
  usPrices: serviceName =>
    providerCatalog("us_sms_prices", { serviceName }),
  sms5Apps: () => providerCatalog("us_sms5_apps"),
  sms5Pricing: () => providerCatalog("us_sms5_pricing"),
  emailProducts: () => providerCatalog("email_products"),
  emailDomains: site =>
    providerCatalog("email_domains", { site }),
  rentalAreas: () => providerCatalog("rental_sms4_areas"),
  rental4Durations: () => providerCatalog("rental_sms4_durations"),
  rental5Durations: () => providerCatalog("rental_sms5_durations")
};

export function getProviderRows(response) {
  if (Array.isArray(response)) return response;
  if (!response || typeof response !== "object") return [];

  for (const key of [
    "data", "results", "items", "countries",
    "apps", "services", "products", "prices",
    "durations", "areas", "plans"
  ]) {
    if (Array.isArray(response[key])) return response[key];
  }

  if (response.data && typeof response.data === "object") {
    return getProviderRows(response.data);
  }

  return [];
}

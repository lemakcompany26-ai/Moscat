
export const CUSTOMER_EXPIRY_KEY = "moscat_customer_expires_at";

export const isMobileBuild = import.meta.env.MODE === "mobile";

const CUSTOMER_SESSION_DURATION = 20 * 60 * 1000;

export function startCustomerSession() {
  if (isMobileBuild) {
    localStorage.removeItem(CUSTOMER_EXPIRY_KEY);
    return;
  }

  localStorage.setItem(
    CUSTOMER_EXPIRY_KEY,
    String(Date.now() + CUSTOMER_SESSION_DURATION)
  );
}

export function clearCustomerSession() {
  localStorage.removeItem(CUSTOMER_EXPIRY_KEY);
}

export function isCustomerSessionExpired() {
  if (isMobileBuild) return false;

  const expiry = Number(
    localStorage.getItem(CUSTOMER_EXPIRY_KEY) || 0
  );

  return !expiry || Date.now() >= expiry;
}

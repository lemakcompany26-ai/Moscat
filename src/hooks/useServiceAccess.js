
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const KNOWN_SERVICES = [
  "sms-otp",
  "number-rentals",
  "email-otp",
  "residential-proxies",
  "virtual-usd-cards",
  "airtime",
  "data-bundles",
  "electricity",
  "cable-tv",
  "betting-funding",
  "education-pins",
  "travel-esims",
  "reseller-panels",
  "developer-api",
  "whatsapp-numbers",
  "telegram-numbers",
  "google-numbers"
];

const BILL_SERVICES = [
  "airtime",
  "data-bundles",
  "electricity",
  "cable-tv",
  "betting-funding",
  "education-pins"
];

export function useServiceAccess() {
  const [access, setAccess] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setAccess({});
        setError("Please sign in.");
        return;
      }

      const [catalogueResult, personalResult] = await Promise.all([
        supabase
          .from("service_catalog")
          .select("slug,is_active"),

        supabase
          .from("user_service_access")
          .select("service_slug,is_enabled")
          .eq("user_id", user.id)
      ]);

      if (catalogueResult.error) throw catalogueResult.error;
      if (personalResult.error) throw personalResult.error;

      // The customer catalogue policy only returns globally active rows.
      // Therefore, absent known services must remain disabled.
      const next = Object.fromEntries(
        KNOWN_SERVICES.map(slug => [slug, false])
      );

      for (const item of catalogueResult.data || []) {
        next[item.slug] = item.is_active === true;
      }

      // Individual customer restrictions override global availability.
      for (const item of personalResult.data || []) {
        if (item.is_enabled === false) {
          next[item.service_slug] = false;
        } else if (item.is_enabled === true) {
          next[item.service_slug] = next[item.service_slug] === true;
        }
      }

      // Bills is a parent page, not a catalogue service.
      // It is available when at least one bill product is available.
      next.bills = BILL_SERVICES.some(slug => next[slug] === true);

      setAccess(next);
      setError("");
    } catch (e) {
      console.error("MOSCAT service access error:", e);
      setError(e.message || "Could not verify service permissions.");

      // Fail closed: never allow purchases when permissions cannot be checked.
      setAccess(
        Object.fromEntries([
          ...KNOWN_SERVICES.map(slug => [slug, false]),
          ["bills", false]
        ])
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    const channel = supabase
      .channel("moscat-live-service-permissions")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_service_access"
        },
        () => load()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "service_catalog"
        },
        () => load()
      )
      .subscribe();

    const onFocus = () => load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [load]);

  const isEnabled = useCallback(
    slug => access[slug] === true,
    [access]
  );

  return {
    access,
    loading,
    error,
    isEnabled,
    refresh: load
  };
}

export default useServiceAccess;

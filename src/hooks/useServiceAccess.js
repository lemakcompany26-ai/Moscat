
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const KNOWN_SERVICES = [
  "sms-otp",
  "email-otp",
  "number-rentals",
  "residential-proxies",
  "bills",
  "virtual-usd-cards",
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

  const load = useCallback(async () => {
    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!auth?.user) {
        setAccess({});
        return;
      }

      const userId = auth.user.id;

      const [personal, catalogue] = await Promise.all([
        supabase
          .from("user_service_access")
          .select("service_slug,is_enabled")
          .eq("user_id", userId),

        supabase
          .from("service_catalog")
          .select("slug,is_active")
      ]);

      if (personal.error) throw personal.error;
      if (catalogue.error) throw catalogue.error;

      const next = {};

      // Only active services returned by the public catalogue are available.
      for (const slug of KNOWN_SERVICES) {
        next[slug] = false;
      }

      for (const row of catalogue.data || []) {
        next[row.slug] = row.is_active === true;
      }

      // A personal disabled permission overrides the global active state.
      for (const row of personal.data || []) {
        if (row.is_enabled === false) {
          next[row.service_slug] = false;
        }
      }

      setAccess(next);
    } catch (error) {
      console.error("MOSCAT service access check failed:", error);
      // Fail closed: do not allow service navigation when permissions
      // could not be verified.
      setAccess(
        Object.fromEntries(KNOWN_SERVICES.map(slug => [slug, false]))
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    const channel = supabase
      .channel("moscat-user-service-access")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_service_access"
        },
        load
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "service_catalog"
        },
        load
      )
      .subscribe();

    const onFocus = () => load();
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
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
    isEnabled,
    refresh: load
  };
}

export default useServiceAccess;

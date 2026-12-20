
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export function useServiceAccess() {
  const [access, setAccess] = useState({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) {
        setAccess({});
        return;
      }

      const userId = auth.user.id;

      const [personal, global, overrides, catalogue] = await Promise.all([
        supabase.from("user_service_access")
          .select("service_slug,is_enabled")
          .eq("user_id", userId),

        supabase.from("moscat_service_settings")
          .select("service_slug,is_enabled"),

        supabase.from("moscat_user_service_overrides")
          .select("service_slug,is_enabled")
          .eq("user_id", userId),

        supabase.from("service_catalog")
          .select("slug,is_active")
      ]);

      const failure = [personal, global, overrides, catalogue]
        .find(result => result.error);

      if (failure) throw failure.error;

      const next = {};

      for (const row of catalogue.data || []) {
        next[row.slug] = row.is_active !== false;
      }

      for (const row of global.data || []) {
        if (row.is_enabled === false) next[row.service_slug] = false;
      }

      for (const row of personal.data || []) {
        if (row.is_enabled === false) next[row.service_slug] = false;
      }

      for (const row of overrides.data || []) {
        if (row.is_enabled === false) next[row.service_slug] = false;
      }

      setAccess(next);
    } catch (error) {
      console.error("MOSCAT service access:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    const channel = supabase
      .channel("moscat-live-service-access")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "user_service_access"
      }, load)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "moscat_service_settings"
      }, load)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "moscat_user_service_overrides"
      }, load)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "service_catalog"
      }, load)
      .subscribe();

    const onFocus = () => load();
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [load]);

  const isEnabled = useCallback(
    slug => access[slug] !== false,
    [access]
  );

  return { access, loading, isEnabled, refresh: load };
}

export default useServiceAccess;

/**
 * useDashboardRealtime — Subscribes to real-time store updates
 * and patches the React Query cache directly.
 */
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useDashboardRealtime(storeId: string | null | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!storeId) return;

    const channel = supabase
      .channel("store-updates")
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "stores",
        filter: `id=eq.${storeId}`,
      }, (payload) => {
        queryClient.setQueryData(["dashboard-store"], (old: any) => {
          if (!old) return old;
          return { ...old, store: { ...old.store, ...payload.new } };
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId, queryClient]);
}

/**
 * useStoreStatusToggle — Handles open/close store logic for the dashboard.
 */
import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { DashboardStore } from "./useDashboardStore";

export function useStoreStatusToggle(store: DashboardStore | null) {
  const queryClient = useQueryClient();
  const [showCloseStoreDialog, setShowCloseStoreDialog] = useState(false);

  const updateStoreInCache = useCallback((updates: Partial<DashboardStore>) => {
    queryClient.setQueryData(["dashboard-store"], (old: any) => {
      if (!old) return old;
      return { ...old, store: { ...old.store, ...updates } };
    });
  }, [queryClient]);

  const refreshStore = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["dashboard-store"] });
  }, [queryClient]);

  const handleToggleStoreStatus = useCallback(async (newStatus: boolean) => {
    if (!store) return;
    if (!newStatus) {
      setShowCloseStoreDialog(true);
      return;
    }
    await supabase.from("stores").update({ is_open_override: newStatus }).eq("id", store.id);
    updateStoreInCache({ is_open_override: newStatus });
    toast.success("Loja aberta!");
  }, [store, updateStoreInCache]);

  const confirmCloseStore = useCallback(async () => {
    if (!store) return;
    await supabase.from("stores").update({ is_open_override: false }).eq("id", store.id);
    updateStoreInCache({ is_open_override: false });
    toast.success("Loja fechada!");
    setShowCloseStoreDialog(false);
  }, [store, updateStoreInCache]);

  return {
    showCloseStoreDialog,
    setShowCloseStoreDialog,
    handleToggleStoreStatus,
    confirmCloseStore,
    updateStoreInCache,
    refreshStore,
  };
}

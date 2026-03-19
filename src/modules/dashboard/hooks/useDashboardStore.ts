/**
 * useDashboardStore — React Query hook for loading store + subscription
 * Uses storeId from AuthContext to avoid duplicate profile/getUser calls.
 */
import { useQuery } from "@tanstack/react-query";
import { fetchDashboardStoreData } from "@/modules/dashboard/api";
import { useAuth } from "@/modules/auth/hooks/useAuth";



export interface DashboardStore {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  onboarding_completed: boolean;
  use_comanda_mode?: boolean;
  sidebar_color?: string;
  is_open_override?: boolean | null;
  printnode_auto_print?: boolean | null;
  printnode_printer_id?: string | null;
  printnode_max_retries?: number | null;
  printer_width?: string | null;
  address?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  print_footer_message?: string | null;
}

export interface DashboardSubscription {
  status: string;
  trial_ends_at: string | null;
  created_at: string | null;
}

function resolveStoreIdFromSession(): string | null {
  const raw = sessionStorage.getItem("staff_session_v2") || localStorage.getItem("staff_session");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed.storeId || parsed.store_id || null;
  } catch {
    sessionStorage.removeItem("staff_session_v2");
    localStorage.removeItem("staff_session");
    return null;
  }
}

async function fetchDashboardData(storeId: string) {
  const result = await fetchDashboardStoreData(storeId);
  return {
    store: result.store as DashboardStore | null,
    subscription: result.subscription as DashboardSubscription | null,
    storeId,
  };
}

export function useDashboardStore() {
  const { profile } = useAuth();

  // Resolve storeId: staff session takes priority, then auth profile
  const staffStoreId = resolveStoreIdFromSession();
  const storeId = staffStoreId || profile?.store_id || null;

  return useQuery({
    queryKey: ["dashboard-store", storeId],
    queryFn: () => fetchDashboardData(storeId!),
    enabled: !!storeId,
    staleTime: 2 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

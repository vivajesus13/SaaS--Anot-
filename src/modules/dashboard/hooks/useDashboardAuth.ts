/**
 * useDashboardAuth — Handles auth redirects and route access checks for the dashboard.
 */
import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useStaffAuth, canAccessRoute, getDefaultRouteForRole } from "@/modules/auth/hooks/useStaffAuth";
import { useStaffSessionVerifier } from "@/modules/auth/hooks/useStaffSessionVerifier";
import type { DashboardStore } from "./useDashboardStore";

interface UseDashboardAuthOptions {
  store: DashboardStore | null;
  loading: boolean;
}

export function useDashboardAuth({ store, loading }: UseDashboardAuthOptions) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin, user, profile: authProfile } = useAuth();
  const { isStaffLoggedIn, role, logout: staffLogout, loading: staffLoading } = useStaffAuth();

  // Server-side staff session verification (checks role integrity every 5min)
  useStaffSessionVerifier();

  // Redirect if no user / no store after loading
  useEffect(() => {
    if (loading || staffLoading) return;
    if (!store && !isStaffLoggedIn) {
      if (!user) { navigate("/"); return; }
      if (!authProfile?.store_id) { navigate("/dashboard/onboarding"); return; }
    }
  }, [loading, staffLoading, store, user, authProfile, isStaffLoggedIn, navigate]);

  // Check route access for staff
  useEffect(() => {
    if (loading || staffLoading) return;
    if (isStaffLoggedIn && role && store) {
      const hasAccess = canAccessRoute(location.pathname, role);
      if (!hasAccess) {
        const defaultRoute = getDefaultRouteForRole(role);
        toast.error("Acesso não autorizado");
        navigate(defaultRoute, { replace: true });
      }
    }
  }, [location.pathname, isStaffLoggedIn, role, loading, staffLoading, navigate, store]);

  const handleLogout = async () => {
    if (isStaffLoggedIn) {
      staffLogout();
    } else {
      const { signOut } = await import("@/modules/auth/api/authApi");
      await signOut();
      toast.success("Logout realizado!");
      navigate("/");
    }
  };

  return {
    isStaffLoggedIn,
    isSuperAdmin,
    staffLoading,
    handleLogout,
  };
}

/**
 * ProtectedRoute — Declarative route guard for authenticated areas.
 * 
 * Usage:
 *   <Route element={<ProtectedRoute />}> ... child routes ... </Route>
 *   <Route element={<ProtectedRoute requireSuperAdmin />}> ... </Route>
 *   <Route element={<ProtectedRoute allowStaff />}> ... </Route>
 */
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useStaffAuth } from "@/modules/auth/hooks/useStaffAuth";

interface ProtectedRouteProps {
  /** Require super_admin role */
  requireSuperAdmin?: boolean;
  /** Allow staff session (in addition to Supabase Auth) */
  allowStaff?: boolean;
  /** Redirect path when unauthorized */
  redirectTo?: string;
}

export default function ProtectedRoute({
  requireSuperAdmin = false,
  allowStaff = false,
  redirectTo = "/",
}: ProtectedRouteProps) {
  const { user, loading, isSuperAdmin } = useAuth();
  const { isStaffLoggedIn, loading: staffLoading } = useStaffAuth();

  // Still loading auth state
  if (loading || staffLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Super admin check
  if (requireSuperAdmin) {
    if (!user || !isSuperAdmin) {
      return <Navigate to={redirectTo} replace />;
    }
    return <Outlet />;
  }

  // Standard auth check: Supabase user OR staff session
  const isAuthenticated = !!user || (allowStaff && isStaffLoggedIn);

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

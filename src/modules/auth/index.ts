/**
 * modules/auth — barrel export
 * All auth-related hooks, components, pages, and API.
 */
export { AuthProvider, useAuth } from "./hooks/useAuth";
export {
  useStaffAuth,
  getDefaultRouteForRole,
  setStaffSession,
  clearStaffSession,
  type StaffSession,
  type StaffRole,
} from "./hooks/useStaffAuth";
export { useCustomerSession, useIsCustomerLoggedIn } from "./hooks/useCustomerSession";
export { default as LoginModal } from "./components/LoginModal";
export { default as SignupModal } from "./components/SignupModal";
export { default as ProtectedRoute } from "./components/ProtectedRoute";
export * as authApi from "./api/authApi";

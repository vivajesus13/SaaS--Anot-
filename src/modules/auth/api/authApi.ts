/**
 * authApi.ts — Centralized auth operations.
 * All direct supabase.auth calls should go through here.
 * Components should NOT import supabase.auth directly.
 */
import { supabase } from "@/integrations/supabase/client";

// ─── Sign In ─────────────────────────────────────────────────

export async function signInWithPassword(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signInWithGoogle(redirectTo: string) {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
}

// ─── Sign Up ─────────────────────────────────────────────────

export interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  storeName: string;
  phone: string;
  cep: string;
  city: string;
  state: string;
}

export async function signUp(data: SignUpData) {
  return supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      emailRedirectTo: `${window.location.origin}/dashboard`,
      data: {
        full_name: data.fullName,
        store_name: data.storeName,
        phone: data.phone,
        cep: data.cep,
        city: data.city,
        state: data.state,
      },
    },
  });
}

// ─── Password Reset ──────────────────────────────────────────

export async function resetPasswordForEmail(email: string) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/redefinir-senha`,
  });
}

export async function updatePassword(newPassword: string) {
  return supabase.auth.updateUser({ password: newPassword });
}

// ─── Session ─────────────────────────────────────────────────

export async function getSession() {
  return supabase.auth.getSession();
}

export async function getUser() {
  return supabase.auth.getUser();
}

export async function signOut() {
  return supabase.auth.signOut();
}

/**
 * Returns the current access token, useful for Authorization headers.
 */
export async function getAccessToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

// ─── Auth State Listener ─────────────────────────────────────

export function onAuthStateChange(
  callback: (event: string, session: any) => void | Promise<void>
) {
  return supabase.auth.onAuthStateChange(callback as any);
}

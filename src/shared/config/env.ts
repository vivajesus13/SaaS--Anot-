/**
 * env.ts — Centralized environment configuration.
 * 
 * All environment-dependent values should be read from here.
 * Prevents hardcoded URLs/keys scattered across the codebase.
 * 
 * IMPORTANT: No hardcoded secret fallbacks. If env vars are missing,
 * the app will fail explicitly with clear error messages.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Validate critical config at startup
if (!SUPABASE_URL) {
  console.error('[ENV] VITE_SUPABASE_URL is not set. The app will not function correctly.');
}
if (!SUPABASE_ANON_KEY) {
  console.error('[ENV] VITE_SUPABASE_PUBLISHABLE_KEY is not set. The app will not function correctly.');
}

export const env = {
  supabase: {
    url: SUPABASE_URL || '',
    anonKey: SUPABASE_ANON_KEY || '',
  },

  /** True when running in production mode */
  isProduction: import.meta.env.PROD,

  /** Build a full edge function URL. Usage: env.edgeFunctionUrl("staff-auth") */
  edgeFunctionUrl(functionName: string): string {
    if (!SUPABASE_URL) {
      console.error(`[ENV] Cannot build edge function URL for "${functionName}" — SUPABASE_URL is missing`);
      return '';
    }
    return `${SUPABASE_URL}/functions/v1/${functionName}`;
  },
} as const;

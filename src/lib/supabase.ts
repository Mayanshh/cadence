import { createClient } from '@supabase/supabase-js';
const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** null => demo mode (local-only accounts/collections; Fusion disabled) */
export const sb = u && k ? createClient(u, k) : null;

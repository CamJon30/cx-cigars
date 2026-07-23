import { createClient } from '@supabase/supabase-js';

// Server-side only — uses the service role key, which has full write access.
// Never import this file into a 'use client' component.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

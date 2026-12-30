import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const localMode = process.env.NEXT_PUBLIC_LOCAL_AUTH === "true";

export const supabaseServer = localMode || !supabaseUrl || !supabaseServiceKey
  ? null
  : createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

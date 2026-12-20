import { createClient } from "@supabase/supabase-js";

export const hasSupabase = Boolean(
  process.env.SUPABASE_URL && process.env.SUPABASE_KEY
);

export const supabase = hasSupabase
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)
  : null;

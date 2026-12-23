/**
 * Where the site's database is. Both values are public by design: every visitor's
 * browser receives them, and the database decides what they allow. Never put the
 * secret key, the service_role key or the database password here.
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL || "https://ehmlzrjtzjtpccyvfmfr.supabase.co";
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_OPFtSVLn4FangIULdw9c1w_GROmhrV6";

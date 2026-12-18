import {createClient} from "@supabase/supabase-js";

const url=import.meta.env.VITE_SUPABASE_URL||
 "https://lztxxxexbpxrkxdfxbgk.supabase.co";

const key=import.meta.env.VITE_SUPABASE_ANON_KEY||
 "sb_publishable_tnpMeXTZIxECYi60Vxf_gg_F6VdJCrf";

export const supabase=createClient(url,key,{
 auth:{
  persistSession:true,
  autoRefreshToken:true,
  detectSessionInUrl:true,
  experimental:{passkey:true}
 }
});

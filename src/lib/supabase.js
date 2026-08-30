import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && anonKey);

// 設定が無い場合でもアプリが落ちないようにダミーURLで生成する
export const supabase = createClient(url || "https://placeholder.supabase.co", anonKey || "placeholder");

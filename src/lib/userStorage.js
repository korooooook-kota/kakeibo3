import { supabase } from "./supabase";

/*
  ユーザーごとのデータ保存。
  テーブル kakeibo_data に 1ユーザー = 1行 で保存し、
  categories / expenses / finance_records を jsonb で持つ。
  RLS により自分の行しか読めない・書けない。
*/

const KEY_TO_COLUMN = {
  categories: "categories",
  expenses: "expenses",
  financeRecords: "finance_records",
};

export function createUserStorage(userId) {
  let cache = null;
  const timers = {};

  const load = async () => {
    const { data, error } = await supabase
      .from("kakeibo_data")
      .select("categories, expenses, finance_records")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    cache = data || { categories: null, expenses: null, finance_records: null };
    return cache;
  };

  return {
    // 既存コードと同じ get(key) → { value: string } | null 形式
    async get(key) {
      if (!cache) await load();
      const col = KEY_TO_COLUMN[key];
      const v = cache?.[col];
      if (v == null) return null;
      return { value: JSON.stringify(v) };
    },
    // set(key, jsonString) — 短時間の連続保存はまとめて 1 回に
    set(key, jsonString) {
      const col = KEY_TO_COLUMN[key];
      const value = JSON.parse(jsonString);
      if (cache) cache[col] = value;
      return new Promise((resolve, reject) => {
        clearTimeout(timers[col]);
        timers[col] = setTimeout(async () => {
          const { error } = await supabase
            .from("kakeibo_data")
            .upsert({ user_id: userId, [col]: value, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
          if (error) reject(error); else resolve();
        }, 600);
      });
    },
  };
}

-- ============================================================
-- しばこづかい帳 データベース設定
-- Supabase ダッシュボード > SQL Editor に貼り付けて「Run」
-- ============================================================

-- 1ユーザー = 1行。categories / expenses / finance_records を JSON で保存
create table if not exists public.kakeibo_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  categories jsonb,
  expenses jsonb,
  finance_records jsonb,
  updated_at timestamptz not null default now()
);

-- 行レベルセキュリティ（RLS）を有効化
-- → これにより A さんは A さんの行しか読めない・書けない
alter table public.kakeibo_data enable row level security;

drop policy if exists "own row select" on public.kakeibo_data;
drop policy if exists "own row insert" on public.kakeibo_data;
drop policy if exists "own row update" on public.kakeibo_data;
drop policy if exists "own row delete" on public.kakeibo_data;

create policy "own row select" on public.kakeibo_data
  for select using (auth.uid() = user_id);

create policy "own row insert" on public.kakeibo_data
  for insert with check (auth.uid() = user_id);

create policy "own row update" on public.kakeibo_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own row delete" on public.kakeibo_data
  for delete using (auth.uid() = user_id);

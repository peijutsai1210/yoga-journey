-- ============================================================================
-- Yoga Journey — Personal Yoga Growth Map (Kiki OS Subsystem)
-- Supabase PostgreSQL Schema + Private Media Storage + Strict Row Level Security
--
-- 與既有 Kiki OS（Life Blueprint / Mileage Optimizer / Japan Daily Reader）共用同一免費 Supabase 專案：
-- 1. 於 Supabase Dashboard → SQL Editor 貼上並執行整份 SQL
-- 2. 所有個人練習紀錄、身體感受與私人照片均以 auth.uid() = user_id 嚴格隔離，REVOKE ALL FROM anon
-- 3. 於網頁「設定 → Kiki OS Supabase 跨裝置同步」以既有 Kiki OS 帳號登入即可手機／平板／電腦即時同步
-- ============================================================================

create or replace function public.set_yoga_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.yoga_journey_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 1,
  revision bigint not null default 1,
  device_id text not null default '',
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.yoga_journey_states enable row level security;

drop policy if exists "yoga_select_own" on public.yoga_journey_states;
create policy "yoga_select_own"
  on public.yoga_journey_states for select
  using (auth.uid() = user_id);

drop policy if exists "yoga_insert_own" on public.yoga_journey_states;
create policy "yoga_insert_own"
  on public.yoga_journey_states for insert
  with check (auth.uid() = user_id);

drop policy if exists "yoga_update_own" on public.yoga_journey_states;
create policy "yoga_update_own"
  on public.yoga_journey_states for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "yoga_delete_own" on public.yoga_journey_states;
create policy "yoga_delete_own"
  on public.yoga_journey_states for delete
  using (auth.uid() = user_id);

revoke all on public.yoga_journey_states from anon;
grant select, insert, update, delete on public.yoga_journey_states to authenticated;

drop trigger if exists trg_yoga_states_updated_at on public.yoga_journey_states;
create trigger trg_yoga_states_updated_at
  before update on public.yoga_journey_states
  for each row execute function public.set_yoga_updated_at();

alter table public.yoga_journey_states replica identity full;
do $$
begin
  alter publication supabase_realtime add table public.yoga_journey_states;
exception when duplicate_object then
  null;
end $$;

-- ============================================================================
-- Private Personal Photo & Video Storage Bucket (Strictly Private, Owner-Only)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'yoga-media',
  'yoga-media',
  false,
  41943040,
  array['image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'video/quicktime']
)
on conflict (id) do nothing;

drop policy if exists "yoga_media_select_own" on storage.objects;
create policy "yoga_media_select_own"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'yoga-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "yoga_media_insert_own" on storage.objects;
create policy "yoga_media_insert_own"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'yoga-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "yoga_media_delete_own" on storage.objects;
create policy "yoga_media_delete_own"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'yoga-media' and (storage.foldername(name))[1] = auth.uid()::text);

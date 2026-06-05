-- CartFlow — Studio Création : persistance des projets de produits digitaux.

create table if not exists public.creation_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_type text not null,
  subject text not null default '',
  title text not null default '',
  tagline text not null default '',
  sections jsonb not null default '[]'::jsonb,
  package jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists creation_projects_user_id_updated_at_idx
  on public.creation_projects (user_id, updated_at desc);

alter table public.creation_projects enable row level security;

create policy "Users can view own creations"
  on public.creation_projects for select
  using (auth.uid() = user_id);

create policy "Users can insert own creations"
  on public.creation_projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update own creations"
  on public.creation_projects for update
  using (auth.uid() = user_id);

create policy "Users can delete own creations"
  on public.creation_projects for delete
  using (auth.uid() = user_id);

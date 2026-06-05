-- CartFlow pivot "Marketing & Growth OS"
-- Audit de conversion, persona marketing, bibliothèque de contenus générés.

alter table public.products add column if not exists audit jsonb;
alter table public.profiles add column if not exists marketing_persona text;

create table if not exists public.generated_contents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  kind text not null,
  label text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists generated_contents_user_id_created_at_idx
  on public.generated_contents (user_id, created_at desc);

alter table public.generated_contents enable row level security;

create policy "Users can view own contents"
  on public.generated_contents for select
  using (auth.uid() = user_id);

create policy "Users can insert own contents"
  on public.generated_contents for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own contents"
  on public.generated_contents for delete
  using (auth.uid() = user_id);

-- CartFlow — suivi des générations d'images (quotas anti-abus Pollinations).

create table if not exists public.image_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt_preview text,
  ratio text,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists image_generations_user_id_created_at_idx
  on public.image_generations (user_id, created_at desc);

create index if not exists image_generations_created_at_idx
  on public.image_generations (created_at desc);

alter table public.image_generations enable row level security;

create policy "Users can view own image generations"
  on public.image_generations for select
  using (auth.uid() = user_id);

create policy "Users can insert own image generations"
  on public.image_generations for insert
  with check (auth.uid() = user_id);

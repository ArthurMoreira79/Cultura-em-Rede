-- ============================================================================
-- Cultura em Rede — Schema inicial do Supabase (PostgreSQL + RLS + Storage)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Perfis de artesãos (vinculados ao auth.users do Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null unique,
  oficio text not null default '',
  cidade text not null default 'São Luís, MA',
  cor text not null default '#2F4A6B',
  avatar_url text,
  sobre jsonb not null default '{"historia":"","inspiracoes":"","tecnicas":""}'::jsonb,
  contato jsonb not null default '{"instagram":"","whatsapp":""}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Obras / publicações dos artesãos
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.profiles(id) on delete cascade,
  titulo text not null,
  descricao text not null,
  tecnica text not null,
  imagem_url text,
  arte jsonb not null default '{"tipo":"ceramica","cores":["#F3E3CF","#2F4A6B","#B5532F"]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Curtidas (1 por usuário em cada obra)
create table if not exists public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 4. Comentários nas obras
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  autor_id uuid not null references public.profiles(id) on delete cascade,
  texto text not null,
  created_at timestamptz not null default now()
);

-- Índices para performance do feed, filtros e detalhes
create index if not exists idx_posts_autor_id on public.posts(autor_id);
create index if not exists idx_posts_tecnica on public.posts(tecnica);
create index if not exists idx_posts_created_at on public.posts(created_at desc);
create index if not exists idx_comments_post_id on public.comments(post_id, created_at asc);

-- Trigger automático para updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;

-- Leitura pública (vitrine aberta estilo Pinterest)
drop policy if exists "Perfis públicos para leitura" on public.profiles;
create policy "Perfis públicos para leitura"
  on public.profiles for select
  using (true);

drop policy if exists "Usuário cria próprio perfil" on public.profiles;
create policy "Usuário cria próprio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Usuário edita próprio perfil" on public.profiles;
create policy "Usuário edita próprio perfil"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Posts
drop policy if exists "Obras públicas para leitura" on public.posts;
create policy "Obras públicas para leitura"
  on public.posts for select
  using (true);

drop policy if exists "Artesão autenticado publica obra" on public.posts;
create policy "Artesão autenticado publica obra"
  on public.posts for insert
  with check (auth.uid() = autor_id);

drop policy if exists "Autor edita própria obra" on public.posts;
create policy "Autor edita própria obra"
  on public.posts for update
  using (auth.uid() = autor_id)
  with check (auth.uid() = autor_id);

drop policy if exists "Autor exclui própria obra" on public.posts;
create policy "Autor exclui própria obra"
  on public.posts for delete
  using (auth.uid() = autor_id);

-- Likes
drop policy if exists "Curtidas públicas para leitura" on public.likes;
create policy "Curtidas públicas para leitura"
  on public.likes for select
  using (true);

drop policy if exists "Usuário curte obra" on public.likes;
create policy "Usuário curte obra"
  on public.likes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Usuário remove própria curtida" on public.likes;
create policy "Usuário remove própria curtida"
  on public.likes for delete
  using (auth.uid() = user_id);

-- Comments
drop policy if exists "Comentários públicos para leitura" on public.comments;
create policy "Comentários públicos para leitura"
  on public.comments for select
  using (true);

drop policy if exists "Usuário autenticado comenta" on public.comments;
create policy "Usuário autenticado comenta"
  on public.comments for insert
  with check (auth.uid() = autor_id);

drop policy if exists "Autor exclui próprio comentário" on public.comments;
create policy "Autor exclui próprio comentário"
  on public.comments for delete
  using (auth.uid() = autor_id);

-- ============================================================================
-- Supabase Storage (bucket público para avatares e fotos das obras)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Leitura pública das imagens" on storage.objects;
create policy "Leitura pública das imagens"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Upload autenticado no bucket media" on storage.objects;
create policy "Upload autenticado no bucket media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "Atualização pelo dono no bucket media" on storage.objects;
create policy "Atualização pelo dono no bucket media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media' and owner = auth.uid());

drop policy if exists "Remoção pelo dono no bucket media" on storage.objects;
create policy "Remoção pelo dono no bucket media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media' and owner = auth.uid());

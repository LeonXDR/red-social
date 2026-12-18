-- SOCIALIX · esquema base. Ejecuta todo en Supabase > SQL Editor.
create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  full_name text check (char_length(full_name) <= 60),
  bio text check (char_length(bio) <= 200),
  avatar_url text,
  is_private boolean not null default false,
  is_admin boolean not null default false,
  status text not null default 'active' check (status in ('active','suspended','blocked')),
  created_at timestamptz not null default now()
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text check (char_length(content) <= 2000),
  media_url text,
  media_type text check (media_type in ('image','video')),
  hashtags text[] not null default '{}',
  created_at timestamptz not null default now(),
  check (content is not null or media_url is not null)
);
create table public.likes (
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create table public.follows (
  follower_id uuid references public.profiles(id) on delete cascade,
  following_id uuid references public.profiles(id) on delete cascade,
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index on public.posts (created_at desc);
create index on public.posts using gin (hashtags);

-- Crear perfil automáticamente al registrarse (el username viaja en los metadatos)
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username) values (new.id, lower(new.raw_user_meta_data->>'username'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Un usuario no puede darse permisos de admin ni cambiar su estado
create function public.protect_profile_fields() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    new.is_admin := old.is_admin; new.status := old.status;
  end if;
  return new;
end $$;
create trigger protect_profile before update on public.profiles for each row execute function public.protect_profile_fields();

create function public.is_active(uid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = uid and status = 'active') $$;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;

create policy "perfiles visibles" on profiles for select to authenticated using (true);
create policy "editar mi perfil" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "ver posts" on posts for select to authenticated using (
  author_id = auth.uid()
  or exists (select 1 from profiles p where p.id = author_id and not p.is_private and p.status = 'active')
  or exists (select 1 from follows f where f.follower_id = auth.uid() and f.following_id = author_id)
);
create policy "crear post" on posts for insert to authenticated with check (author_id = auth.uid() and is_active(auth.uid()));
create policy "editar mi post" on posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "borrar mi post" on posts for delete to authenticated using (author_id = auth.uid());

create policy "ver likes" on likes for select to authenticated using (true);
create policy "dar like" on likes for insert to authenticated with check (user_id = auth.uid() and is_active(auth.uid()));
create policy "quitar like" on likes for delete to authenticated using (user_id = auth.uid());

create policy "ver comentarios" on comments for select to authenticated using (true);
create policy "comentar" on comments for insert to authenticated with check (author_id = auth.uid() and is_active(auth.uid()));
create policy "borrar mi comentario" on comments for delete to authenticated using (author_id = auth.uid());

create policy "ver follows" on follows for select to authenticated using (true);
create policy "seguir" on follows for insert to authenticated with check (follower_id = auth.uid() and is_active(auth.uid()));
create policy "dejar de seguir" on follows for delete to authenticated using (follower_id = auth.uid());

-- Almacenamiento: límites de tamaño y formato aplicados en el bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('media','media',true, 52428800, array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']),
 ('avatars','avatars',true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "leer archivos" on storage.objects for select using (bucket_id in ('media','avatars'));
create policy "subir a mi carpeta" on storage.objects for insert to authenticated
  with check (bucket_id in ('media','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "borrar mis archivos" on storage.objects for delete to authenticated
  using (bucket_id in ('media','avatars') and (storage.foldername(name))[1] = auth.uid()::text);

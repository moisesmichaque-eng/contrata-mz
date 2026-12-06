create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  email text not null unique,
  telefone text not null unique,
  created_at timestamptz not null default now()
);

alter table public.perfis enable row level security;

drop policy if exists "Users can read their own profile" on public.perfis;
create policy "Users can read their own profile"
  on public.perfis for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.perfis;
create policy "Users can update their own profile"
  on public.perfis for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_auth_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome, email, telefone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), split_part(new.email, '@', 1)),
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'telefone', ''), new.phone)
  )
  on conflict (id) do update
  set nome = excluded.nome,
      email = excluded.email,
      telefone = excluded.telefone;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_profile();

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'lojas'
      and column_name = 'password'
  ) then
    alter table public.lojas alter column password drop not null;
  end if;
end;
$$;

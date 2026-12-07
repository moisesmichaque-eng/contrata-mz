update public.perfis
set email = null
where email is not null and btrim(email) = '';

update public.perfis
set telefone = null
where telefone is not null and btrim(telefone) = '';

alter table public.perfis
  alter column email drop not null,
  alter column telefone drop not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'perfis_at_least_one_contact'
      and conrelid = 'public.perfis'::regclass
  ) then
    alter table public.perfis
      add constraint perfis_at_least_one_contact
      check (nullif(btrim(email), '') is not null or nullif(btrim(telefone), '') is not null);
  end if;
end;
$$;

drop policy if exists "Users can create their own profile" on public.perfis;
create policy "Users can create their own profile"
  on public.perfis for insert
  to authenticated
  with check (auth.uid() = id);

create or replace function public.handle_new_auth_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.perfis (id, nome, email, telefone)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'nome', ''),
      nullif(split_part(coalesce(new.email, new.phone, ''), '@', 1), ''),
      'Utilizador'
    ),
    nullif(new.email, ''),
    nullif(coalesce(nullif(new.raw_user_meta_data ->> 'telefone', ''), new.phone), '')
  )
  on conflict (id) do update
  set nome = excluded.nome,
      email = excluded.email,
      telefone = excluded.telefone;

  return new;
end;
$$;

create or replace function public.lookup_profile_email_by_phone(p_telefone text)
returns table (found boolean, email text)
language sql
security definer
set search_path = public, pg_temp
as $$
  with input_phone as (
    select regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g') as digits
  )
  select true, nullif(p.email, '')
  from public.perfis p
  cross join input_phone i
  where regexp_replace(regexp_replace(coalesce(p.telefone, ''), '[^0-9]', '', 'g'), '^258', '') =
        regexp_replace(i.digits, '^258', '')
  limit 1;
$$;

revoke all on function public.lookup_profile_email_by_phone(text) from public;
grant execute on function public.lookup_profile_email_by_phone(text) to anon, authenticated;

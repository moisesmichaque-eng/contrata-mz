update public.perfis
set telefone = nullif(
  regexp_replace(
    regexp_replace(telefone, '[^0-9]', '', 'g'),
    '^258',
    ''
  ),
  ''
)
where telefone is not null;

drop function if exists public.lookup_profile_email_by_phone(text);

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
    case
      when new.email like '%@wezha-totshe.com' then null
      else nullif(new.email, '')
    end,
    nullif(
      regexp_replace(
        regexp_replace(
          coalesce(nullif(new.raw_user_meta_data ->> 'telefone', ''), new.phone, ''),
          '[^0-9]',
          '',
          'g'
        ),
        '^258',
        ''
      ),
      ''
    )
  )
  on conflict (id) do update
  set nome = excluded.nome,
      email = excluded.email,
      telefone = excluded.telefone;

  return new;
end;
$$;

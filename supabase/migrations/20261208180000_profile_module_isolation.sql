create or replace function public.normalizar_telefone_mz(p_value text)
returns text
language sql
immutable
set search_path = pg_catalog
as $$
  select case
    when left(digits, 3) = '258' then substr(digits, 4)
    else digits
  end
  from (
    select regexp_replace(coalesce(p_value, ''), '[^0-9]', '', 'g') as digits
  ) source;
$$;

revoke all on function public.normalizar_telefone_mz(text) from public, anon, authenticated;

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

drop policy if exists "Users can create their own profile" on public.perfis;
create policy "Users can create their own profile"
  on public.perfis for insert
  to authenticated
  with check (auth.uid() = id);

create table if not exists public.legacy_profile_login_attempts (
  telefone text not null,
  client_key text not null,
  tentativas integer not null default 0,
  inicio_janela timestamptz not null default now(),
  primary key (telefone, client_key)
);

alter table public.legacy_profile_login_attempts enable row level security;
revoke all on table public.legacy_profile_login_attempts from public, anon, authenticated;

create or replace function public.verify_legacy_module_login(
  p_module text,
  p_telefone text,
  p_password text
)
returns table (nome text, email text, telefone text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_phone text := public.normalizar_telefone_mz(p_telefone);
  v_headers jsonb;
  v_client_key text;
  v_attempts integer;
  v_table text;
  v_tables text[];
  v_name text;
  v_email text;
  v_found boolean;
begin
  if lower(coalesce(p_module, '')) = 'vender' then
    v_tables := array['lojas'];
  elsif lower(coalesce(p_module, '')) = 'viajar' then
    v_tables := array['viagens_transportadores', 'viagens_viaturas', 'viagens_motoristas', 'viajar_viaturas'];
  else
    raise exception 'Módulo não permitido para recuperação legada.';
  end if;

  if length(v_phone) <> 9 or coalesce(p_password, '') = '' then
    return;
  end if;

  v_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_client_key := left(coalesce(
    nullif(v_headers ->> 'x-real-ip', ''),
    nullif(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1), ''),
    'unknown'
  ), 128);

  perform pg_advisory_xact_lock(hashtext(v_phone), hashtext(v_client_key));
  insert into public.legacy_profile_login_attempts as current_attempt (telefone, client_key, tentativas)
  values (v_phone, v_client_key, 1)
  on conflict on constraint legacy_profile_login_attempts_pkey do update
  set tentativas = case
        when current_attempt.inicio_janela < now() - interval '15 minutes' then 1
        else current_attempt.tentativas + 1
      end,
      inicio_janela = case
        when current_attempt.inicio_janela < now() - interval '15 minutes' then now()
        else current_attempt.inicio_janela
      end
  returning tentativas into v_attempts;

  if v_attempts > 5 then
    return;
  end if;

  foreach v_table in array v_tables loop
    if to_regclass(format('public.%I', v_table)) is null then
      continue;
    end if;

    execute format($query$
      select
        coalesce(
          nullif(row_data ->> 'nome', ''),
          nullif(row_data ->> 'nome_dono', ''),
          nullif(row_data ->> 'nome_motorista', ''),
          nullif(row_data ->> 'nome_transportador', ''),
          nullif(row_data ->> 'nome_loja', ''),
          nullif(row_data ->> 'transportador', ''),
          'Utilizador'
        ),
        nullif(lower(row_data ->> 'email'), ''),
        true
      from (
        select to_jsonb(record_data) as row_data
        from public.%I as record_data
      ) records
      where coalesce(nullif(row_data ->> 'password', ''), row_data ->> 'senha') = $1
        and lower(coalesce(row_data ->> 'bloqueada', 'false')) not in ('true', 't', '1', 'yes')
        and (
          (position('@' in coalesce(row_data ->> 'username', '')) = 0 and public.normalizar_telefone_mz(row_data ->> 'username') = $2)
          or public.normalizar_telefone_mz(row_data ->> 'telefone') = $2
          or public.normalizar_telefone_mz(row_data ->> 'tel') = $2
          or public.normalizar_telefone_mz(row_data ->> 'tel_dono') = $2
          or public.normalizar_telefone_mz(row_data ->> 'tel_motorista') = $2
          or public.normalizar_telefone_mz(row_data ->> 'telDono') = $2
          or public.normalizar_telefone_mz(row_data ->> 'telMotorista') = $2
          or public.normalizar_telefone_mz(row_data ->> 'telefone_dono') = $2
          or public.normalizar_telefone_mz(row_data ->> 'telefone_motorista') = $2
          or public.normalizar_telefone_mz(row_data ->> 'tel_transportador') = $2
          or public.normalizar_telefone_mz(row_data ->> 'telefone_transportador') = $2
        )
      limit 1
    $query$, v_table)
    into v_name, v_email, v_found
    using p_password, v_phone;

    if coalesce(v_found, false) then
      delete from public.legacy_profile_login_attempts as login_attempt
      where login_attempt.telefone = v_phone
        and login_attempt.client_key = v_client_key;
      return query select v_name, v_email, v_phone;
      return;
    end if;
  end loop;
end;
$$;

revoke all on function public.verify_legacy_module_login(text, text, text) from public;
grant execute on function public.verify_legacy_module_login(text, text, text) to anon, authenticated;

create or replace function public.minha_loja()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select to_jsonb(store_record) - 'password' - 'senha'
  from public.lojas as store_record
  cross join (
    select
      public.perfis.id::text as user_id,
      public.normalizar_telefone_mz(public.perfis.telefone) as telefone
    from public.perfis
    where public.perfis.id = auth.uid()
  ) as profile
  where (
       to_jsonb(store_record) ->> 'user_id' = profile.user_id
       or to_jsonb(store_record) ->> 'conta_id' = profile.user_id
     )
     or (
       profile.telefone <> ''
       and (
         (
           position('@' in coalesce(to_jsonb(store_record) ->> 'username', '')) = 0
           and public.normalizar_telefone_mz(to_jsonb(store_record) ->> 'username') = profile.telefone
         )
         or public.normalizar_telefone_mz(to_jsonb(store_record) ->> 'telefone') = profile.telefone
         or public.normalizar_telefone_mz(to_jsonb(store_record) ->> 'tel') = profile.telefone
         or public.normalizar_telefone_mz(to_jsonb(store_record) ->> 'tel_dono') = profile.telefone
         or public.normalizar_telefone_mz(to_jsonb(store_record) ->> 'telefone_dono') = profile.telefone
       )
     )
  order by case
    when to_jsonb(store_record) ->> 'user_id' = profile.user_id
      or to_jsonb(store_record) ->> 'conta_id' = profile.user_id then 0
    else 1
  end
  limit 1;
$$;

revoke all on function public.minha_loja() from public, anon;
grant execute on function public.minha_loja() to authenticated;

create or replace function public.minhas_viaturas()
returns setof jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_table text;
  v_user_id text;
  v_phone text;
begin
  select
    public.perfis.id::text,
    public.normalizar_telefone_mz(public.perfis.telefone)
  into v_user_id, v_phone
  from public.perfis
  where public.perfis.id = auth.uid();

  if v_user_id is null then
    return;
  end if;

  foreach v_table in array array['viagens_viaturas', 'viagens_motoristas', 'viajar_viaturas'] loop
    if to_regclass(format('public.%I', v_table)) is null then
      continue;
    end if;

    return query execute format($query$
      select row_data
      from (
        select to_jsonb(vehicle_record) as row_data
        from public.%I as vehicle_record
      ) as records
      where row_data ->> 'user_id' = $1
         or row_data ->> 'conta_id' = $1
         or (
           $2 <> ''
           and (
             public.normalizar_telefone_mz(row_data ->> 'tel') = $2
             or public.normalizar_telefone_mz(row_data ->> 'telefone') = $2
             or public.normalizar_telefone_mz(row_data ->> 'tel_dono') = $2
             or public.normalizar_telefone_mz(row_data ->> 'tel_motorista') = $2
             or public.normalizar_telefone_mz(row_data ->> 'telDono') = $2
             or public.normalizar_telefone_mz(row_data ->> 'telMotorista') = $2
             or public.normalizar_telefone_mz(row_data ->> 'telefone_dono') = $2
             or public.normalizar_telefone_mz(row_data ->> 'telefone_motorista') = $2
             or public.normalizar_telefone_mz(row_data ->> 'tel_transportador') = $2
             or public.normalizar_telefone_mz(row_data ->> 'telefone_transportador') = $2
           )
         )
      order by coalesce(row_data ->> 'created_at', row_data ->> 'ultima_atualizacao') desc nulls last
    $query$, v_table)
    using v_user_id, v_phone;
  end loop;
end;
$$;

revoke all on function public.minhas_viaturas() from public, anon;
grant execute on function public.minhas_viaturas() to authenticated;

create or replace function public.meus_contratos()
returns setof jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  with profile as (
    select
      public.perfis.id::text as user_id,
      public.normalizar_telefone_mz(public.perfis.telefone) as telefone
    from public.perfis
    where public.perfis.id = auth.uid()
  ),
  contracts as (
    select
      to_jsonb(contract_record) as record_data,
      case jsonb_typeof(to_jsonb(contract_record) -> 'dados')
        when 'object' then to_jsonb(contract_record) -> 'dados'
        when 'string' then (to_jsonb(contract_record) ->> 'dados')::jsonb
        else '{}'::jsonb
      end as contract_data
    from public.contratos_contratos as contract_record
  )
  select record_data
  from contracts
  cross join profile
  where record_data ->> 'user_id' = profile.user_id
     or record_data ->> 'conta_id' = profile.user_id
     or contract_data ->> 'user_id' = profile.user_id
     or contract_data ->> 'conta_id' = profile.user_id
     or (
       profile.telefone <> ''
       and (
         public.normalizar_telefone_mz(contract_data ->> 'telefone') = profile.telefone
         or public.normalizar_telefone_mz(contract_data ->> 'telefone_empresa') = profile.telefone
         or public.normalizar_telefone_mz(contract_data ->> 'emp_tel') = profile.telefone
       )
     )
  order by record_data ->> 'created_at' desc;
$$;

revoke all on function public.meus_contratos() from public, anon;
grant execute on function public.meus_contratos() to authenticated;

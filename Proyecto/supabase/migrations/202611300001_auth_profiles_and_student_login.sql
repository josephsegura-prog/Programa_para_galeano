
    from public.student_login_credentials as credentials
    where credentials.class_code_hash = p_class_code_hash
      and credentials.pin_hash = extensions.crypt(p_pin, credentials.pin_hash)
  ) then
    raise exception 'PIN already assigned in this classroom';
  end if;

  insert into public.student_login_credentials (
    user_id,
    class_code_hash,
    pin_hash
  )
  values (
    p_user_id,
    p_class_code_hash,
    extensions.crypt(p_pin, extensions.gen_salt('bf', 10))
  );
end;
$$;

revoke all on function public.create_student_login_credential(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.create_student_login_credential(uuid, text, text)
  to service_role;

create or replace function public.verify_student_login(
  p_class_code_hash text,
  p_pin text,
  p_rate_limit_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
  v_match_count integer;
  v_user_id uuid;
begin
  if p_class_code_hash !~ '^[a-f0-9]{64}$'
    or p_rate_limit_key !~ '^[a-f0-9]{64}$'
    or p_pin !~ '^[0-9]{4,8}$'
  then
    return null;
  end if;

  select rate_limits.attempts
  into v_attempts
  from public.student_login_rate_limits as rate_limits
  where rate_limits.bucket_hash = p_rate_limit_key
    and rate_limits.window_started_at > pg_catalog.now() - interval '15 minutes';

  if coalesce(v_attempts, 0) >= 30 then
    return null;
  end if;

  select count(*), (pg_catalog.array_agg(credentials.user_id))[1]
  into v_match_count, v_user_id
  from public.student_login_credentials as credentials
  join public.profiles as profile on profile.id = credentials.user_id
  where credentials.class_code_hash = p_class_code_hash
    and credentials.enabled
    and profile.role = 'estudiante'
    and credentials.pin_hash = extensions.crypt(p_pin, credentials.pin_hash);

  if v_match_count = 1 then
    return v_user_id;
  end if;

  insert into public.student_login_rate_limits as current_bucket (
    bucket_hash,
    window_started_at,
    attempts
  )
  values (p_rate_limit_key, pg_catalog.now(), 1)
  on conflict (bucket_hash) do update
  set
    window_started_at = case
      when current_bucket.window_started_at <= pg_catalog.now() - interval '15 minutes'
        then pg_catalog.now()
      else current_bucket.window_started_at
    end,
    attempts = case
      when current_bucket.window_started_at <= pg_catalog.now() - interval '15 minutes'
        then 1
      else current_bucket.attempts + 1
    end
  returning attempts into v_attempts;
  return null;
end;
$$;

revoke all on function public.verify_student_login(text, text, text)
  from public, anon, authenticated;
grant execute on function public.verify_student_login(text, text, text)
  to service_role;

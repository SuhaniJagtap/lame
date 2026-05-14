-- Fix ambiguous reference by qualifying function parameter
create or replace function public.update_user_profile(
  session_token text,
  input_data jsonb
)
returns table (
  id uuid,
  email text,
  name text,
  phone text,
  role user_role,
  is_active boolean,
  updated_at timestamptz
) as $$
declare
  v_user_id text;
  v_caller_role user_role;
  v_profile user_profiles%rowtype;
begin
  -- Validate session token (qualify parameter to avoid ambiguity)
  select us.user_id
    into v_user_id
  from user_sessions us
  where us.session_token = update_user_profile.session_token
    and (us.expires_at is null or us.expires_at > now())
  limit 1;

  if v_user_id is null then
    raise exception 'Invalid or expired session token';
  end if;

  -- Fetch caller role
  select uc.role
    into v_caller_role
  from user_credentials uc
  where uc.user_id = v_user_id
  limit 1;

  if v_caller_role is null then
    raise exception 'Caller not found';
  end if;

  -- Authorization: only owners/managers can update profiles
  if v_caller_role not in ('owner','manager') then
    raise exception 'Not authorized to update profiles';
  end if;

  -- Update the target profile
  update user_profiles up
  set 
    name = coalesce(input_data->>'name', up.name),
    phone = coalesce(input_data->>'phone', up.phone),
    role = coalesce((input_data->>'role')::user_role, up.role),
    is_active = coalesce((input_data->>'is_active')::boolean, up.is_active),
    email = coalesce(input_data->>'email', up.email),
    updated_at = now()
  where up.id = ((input_data->>'id')::uuid)
  returning up.* into v_profile;

  if v_profile.id is null then
    raise exception 'Profile not found';
  end if;

  -- Optionally sync to credentials if a matching email exists
  update user_credentials uc
  set 
    is_active = coalesce((input_data->>'is_active')::boolean, uc.is_active),
    name = coalesce(input_data->>'name', uc.name),
    phone = coalesce(input_data->>'phone', uc.phone),
    role = coalesce((input_data->>'role')::user_role, uc.role),
    updated_at = now()
  where uc.email = v_profile.email;

  return query
  select v_profile.id, v_profile.email, v_profile.name, v_profile.phone, v_profile.role, v_profile.is_active, v_profile.updated_at;
end;
$$ language plpgsql security definer set search_path = public;
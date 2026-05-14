-- Create RPC function to get drivers with session token authentication
CREATE OR REPLACE FUNCTION public.get_drivers(session_token text)
 RETURNS TABLE(id uuid, employee_id text, first_name text, last_name text, email text, phone text, license_number text, license_expiry_date date, hire_date date, status text, emergency_contact_name text, emergency_contact_phone text, created_at timestamp with time zone, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_session_user text;
  v_is_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_session_user, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  RETURN QUERY
  SELECT d.id, d.employee_id, d.first_name, d.last_name, d.email, d.phone, 
         d.license_number, d.license_expiry_date, d.hire_date, d.status,
         d.emergency_contact_name, d.emergency_contact_phone, d.created_at, d.updated_at
  FROM public.drivers d
  ORDER BY d.created_at DESC;
END;
$function$
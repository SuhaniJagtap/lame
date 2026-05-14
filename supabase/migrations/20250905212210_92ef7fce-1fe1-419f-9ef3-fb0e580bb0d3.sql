-- Update update_vehicle to allow explicit NULL (unassign) for driver_id via JSON key presence
CREATE OR REPLACE FUNCTION public.update_vehicle(session_token text, p_vehicle_id uuid, updates jsonb)
RETURNS vehicles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user text;
  v_valid boolean;
  rec public.vehicles%ROWTYPE;
BEGIN
  -- Validate session
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Authorization check
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.credential_user_id = v_user 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  ) THEN
    RAISE EXCEPTION 'Unauthorized to update vehicles';
  END IF;

  -- Perform update with safe parameter usage
  UPDATE public.vehicles v
  SET
    vehicle_id = COALESCE(updates->>'vehicle_id', v.vehicle_id),
    make = COALESCE(NULLIF(updates->>'make',''), v.make),
    model = COALESCE(NULLIF(updates->>'model',''), v.model),
    year = COALESCE(NULLIF(updates->>'year','')::integer, v.year),
    license_plate = COALESCE(NULLIF(updates->>'license_plate',''), v.license_plate),
    vin = COALESCE(NULLIF(updates->>'vin',''), v.vin),
    fuel_type = COALESCE(NULLIF(updates->>'fuel_type',''), v.fuel_type),
    capacity_kg = COALESCE(NULLIF(updates->>'capacity_kg','')::integer, v.capacity_kg),
    status = COALESCE(NULLIF(updates->>'status',''), v.status),
    current_location = COALESCE(NULLIF(updates->>'current_location',''), v.current_location),
    -- IMPORTANT: allow explicit null when key present for driver_id (unassign)
    driver_id = CASE 
      WHEN updates ? 'driver_id' THEN NULLIF(updates->>'driver_id','')::uuid
      ELSE v.driver_id
    END,
    updated_at = now()
  WHERE v.id = p_vehicle_id
  RETURNING v.* INTO rec;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vehicle not found';
  END IF;

  RETURN rec;
END;
$function$;
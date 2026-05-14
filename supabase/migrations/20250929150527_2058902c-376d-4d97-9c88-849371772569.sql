-- Drop existing function first
DROP FUNCTION IF EXISTS public.get_user_company_info(text);

-- Create function to get user company information
CREATE OR REPLACE FUNCTION public.get_user_company_info(session_token text)
RETURNS TABLE(
  company_id text,
  company_name text, 
  company_email text,
  company_status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id text;
  v_is_valid boolean;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid
  INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get company info from user_credentials
  RETURN QUERY
  SELECT 
    uc.company_id::text,
    c.name,
    c.email,
    c.status
  FROM public.user_credentials uc
  JOIN public.companies c ON uc.company_id = c.id
  WHERE uc.user_id = v_user_id
    AND uc.is_active = true
    AND c.status = 'active'
  LIMIT 1;
END;
$function$;

-- Update existing owners to link them to their companies where possible
UPDATE public.user_credentials uc
SET company_id = c.id
FROM public.companies c
WHERE uc.role = 'owner'
  AND uc.company_id IS NULL
  AND uc.email = c.email;

-- For owners not matched by email, create default companies
DO $$
DECLARE
  owner_record RECORD;
  new_company_id UUID;
BEGIN
  FOR owner_record IN 
    SELECT * FROM public.user_credentials 
    WHERE role = 'owner' AND company_id IS NULL
  LOOP
    -- Create a company for this owner
    INSERT INTO public.companies (
      name, email, street_address, city, state, pincode, partner_type, status
    ) VALUES (
      owner_record.name || '''s Company',
      owner_record.email,
      'Default Address',
      'Default City', 
      'Default State',
      '000000',
      'logistics',
      'active'
    ) RETURNING id INTO new_company_id;
    
    -- Link owner to the new company
    UPDATE public.user_credentials 
    SET company_id = new_company_id 
    WHERE id = owner_record.id;
    
    -- Update user_profiles as well if they exist
    UPDATE public.user_profiles 
    SET company_id = new_company_id 
    WHERE credential_user_id = owner_record.user_id;
  END LOOP;
END $$;
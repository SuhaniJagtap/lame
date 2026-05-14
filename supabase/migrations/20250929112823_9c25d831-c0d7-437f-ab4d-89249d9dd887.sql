-- Update the function to fix search path issue
CREATE OR REPLACE FUNCTION public.update_company(company_id uuid, company_data jsonb)
RETURNS TABLE(id uuid, name text, email text, phone text, street_address text, city text, state text, pincode text, partner_type text, status text, created_at timestamp with time zone, updated_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  UPDATE public.companies c
  SET
    name = COALESCE(company_data->>'name', c.name),
    email = COALESCE(company_data->>'email', c.email),
    phone = CASE 
      WHEN company_data ? 'phone' THEN NULLIF(company_data->>'phone','')
      ELSE c.phone
    END,
    street_address = COALESCE(company_data->>'street_address', c.street_address),
    city = COALESCE(company_data->>'city', c.city),
    state = COALESCE(company_data->>'state', c.state),
    pincode = COALESCE(company_data->>'pincode', c.pincode),
    partner_type = COALESCE(company_data->>'partner_type', c.partner_type),
    status = COALESCE(company_data->>'status', c.status),
    updated_at = now()
  WHERE c.id = company_id;
  
  RETURN QUERY
  SELECT c.id, c.name, c.email, c.phone, c.street_address, c.city, c.state, c.pincode, c.partner_type, c.status, c.created_at, c.updated_at
  FROM public.companies c
  WHERE c.id = company_id;
END;
$function$;
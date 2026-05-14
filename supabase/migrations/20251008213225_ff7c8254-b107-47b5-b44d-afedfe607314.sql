-- Step 5: Create bulk profitability calculation function
CREATE OR REPLACE FUNCTION public.bulk_calculate_trip_profitability(
  session_token text,
  dispatch_ids uuid[] DEFAULT NULL
)
RETURNS TABLE(
  dispatch_id uuid,
  success boolean,
  error_message text,
  profit_margin numeric,
  is_profitable boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id text;
  v_is_valid boolean;
  v_user_role user_role;
  v_dispatch_id uuid;
  v_result_success boolean;
  v_result_error text;
  v_profit_margin numeric;
  v_is_profitable boolean;
BEGIN
  -- Validate session token
  SELECT t.user_id, t.is_valid INTO v_user_id, v_is_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_is_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  -- Get user role
  SELECT up.role INTO v_user_role
  FROM public.user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true
  ORDER BY up.created_at DESC
  LIMIT 1;

  -- Only authorized roles can calculate profitability
  IF v_user_role NOT IN ('super_admin', 'owner', 'manager', 'technician') THEN
    RAISE EXCEPTION 'Unauthorized to calculate trip profitability';
  END IF;

  -- If specific dispatch IDs provided, process only those
  -- Otherwise, process all dispatches with selling_price > 0
  FOR v_dispatch_id IN 
    SELECT dl.id 
    FROM public.dispatch_logs dl
    WHERE (dispatch_ids IS NULL OR dl.id = ANY(dispatch_ids))
      AND dl.selling_price IS NOT NULL
      AND dl.selling_price > 0
  LOOP
    BEGIN
      -- Call the calculate_trip_profitability function for each dispatch
      PERFORM public.calculate_trip_profitability(v_dispatch_id);
      
      -- Get the results
      SELECT ta.profit_margin, ta.is_profitable
      INTO v_profit_margin, v_is_profitable
      FROM public.trip_analysis ta
      WHERE ta.dispatch_id = v_dispatch_id;
      
      v_result_success := true;
      v_result_error := NULL;
      
    EXCEPTION WHEN OTHERS THEN
      v_result_success := false;
      v_result_error := SQLERRM;
      v_profit_margin := NULL;
      v_is_profitable := NULL;
    END;
    
    -- Return result for this dispatch
    RETURN QUERY SELECT 
      v_dispatch_id,
      v_result_success,
      v_result_error,
      v_profit_margin,
      v_is_profitable;
  END LOOP;
  
  RETURN;
END;
$$;

-- Add comment
COMMENT ON FUNCTION public.bulk_calculate_trip_profitability(text, uuid[]) IS 
'Bulk calculate profitability for multiple dispatches. If no dispatch IDs provided, processes all dispatches with selling_price > 0';
-- Create function to get company recommendations bypassing RLS
CREATE OR REPLACE FUNCTION get_company_recommendations(p_session_token TEXT)
RETURNS TABLE (
  id UUID,
  company_id UUID,
  recommendation_id TEXT,
  recommendation_type TEXT,
  title TEXT,
  description TEXT,
  severity TEXT,
  impact_type TEXT,
  impact_amount NUMERIC,
  impact_percentage NUMERIC,
  confidence_score NUMERIC,
  priority_score NUMERIC,
  action_items JSONB,
  data_sources JSONB,
  estimated_time_to_implement TEXT,
  generated_at TIMESTAMPTZ,
  is_current BOOLEAN,
  superseded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ
)
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_company_id UUID;
  v_user_id UUID;
BEGIN
  -- Get user_id and company_id from session
  SELECT uc.user_id INTO v_user_id
  FROM user_sessions us
  JOIN user_credentials uc ON uc.id = us.credential_id
  WHERE us.session_token = p_session_token
    AND us.expires_at > NOW()
    AND us.is_active = true;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired session';
  END IF;

  -- Get company_id
  SELECT up.company_id INTO v_company_id
  FROM user_profiles up
  WHERE up.credential_user_id = v_user_id
    AND up.is_active = true;

  IF v_company_id IS NULL THEN
    -- Try to get from user_credentials
    SELECT uc.company_id INTO v_company_id
    FROM user_credentials uc
    WHERE uc.user_id = v_user_id;
  END IF;

  -- Return recommendations for this company
  RETURN QUERY
  SELECT
    rh.id,
    rh.company_id,
    rh.recommendation_id,
    rh.recommendation_type,
    rh.title,
    rh.description,
    rh.severity,
    rh.impact_type,
    rh.impact_amount,
    rh.impact_percentage,
    rh.confidence_score,
    rh.priority_score,
    rh.action_items,
    rh.data_sources,
    rh.estimated_time_to_implement,
    rh.generated_at,
    rh.is_current,
    rh.superseded_at,
    rh.created_at
  FROM recommendation_history rh
  WHERE rh.company_id = v_company_id
    OR (v_company_id IS NULL AND rh.company_id IS NULL)
  ORDER BY rh.generated_at DESC;
END;
$$;
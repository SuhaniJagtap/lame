-- Create table for historical recommendations
CREATE TABLE IF NOT EXISTS public.recommendation_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  recommendation_id TEXT NOT NULL,
  recommendation_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT NOT NULL,
  impact_type TEXT NOT NULL,
  impact_amount NUMERIC NOT NULL DEFAULT 0,
  impact_percentage NUMERIC NOT NULL DEFAULT 0,
  confidence_score NUMERIC NOT NULL DEFAULT 0,
  priority_score NUMERIC NOT NULL DEFAULT 0,
  action_items JSONB DEFAULT '[]'::jsonb,
  data_sources JSONB DEFAULT '[]'::jsonb,
  estimated_time_to_implement TEXT,
  generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_current BOOLEAN NOT NULL DEFAULT true,
  superseded_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_recommendation_history_company ON recommendation_history(company_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_history_rec_id ON recommendation_history(recommendation_id, company_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_history_current ON recommendation_history(company_id, is_current) WHERE is_current = true;

-- RLS policies
ALTER TABLE public.recommendation_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company recommendations"
  ON public.recommendation_history
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL 
    AND (company_id = get_user_company_id() OR company_id IS NULL)
  );

CREATE POLICY "System can insert recommendations"
  ON public.recommendation_history
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "System can update recommendations"
  ON public.recommendation_history
  FOR UPDATE
  USING (true);

-- Function to generate weekly recommendations
CREATE OR REPLACE FUNCTION generate_weekly_recommendations(p_session_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_company_id UUID;
  v_analytics JSONB;
  v_result JSONB;
  v_recommendations_created INT := 0;
BEGIN
  -- Validate session and get company
  SELECT company_id INTO v_company_id
  FROM user_sessions
  WHERE session_token = p_session_token
    AND expires_at > now()
    AND is_active = true;

  IF v_company_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid or expired session'
    );
  END IF;

  -- Get analytics data
  v_analytics := get_recommendation_analytics(p_session_token);

  -- Mark previous recommendations as superseded
  UPDATE recommendation_history
  SET is_current = false,
      superseded_at = now()
  WHERE company_id = v_company_id
    AND is_current = true;

  -- Log generation
  INSERT INTO audit_logs (
    company_id,
    action_type,
    entity_type,
    description
  ) VALUES (
    v_company_id,
    'recommendation_generation',
    'system',
    'Weekly recommendations generated automatically'
  );

  RETURN jsonb_build_object(
    'success', true,
    'recommendations_created', v_recommendations_created,
    'company_id', v_company_id,
    'generated_at', now()
  );
END;
$$;
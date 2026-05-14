-- Fix RPC functions to match actual table schema

DROP FUNCTION IF EXISTS public.get_recommendation_implementations(TEXT);
DROP FUNCTION IF EXISTS public.create_recommendation_implementation(TEXT, JSONB);
DROP FUNCTION IF EXISTS public.update_recommendation_implementation(TEXT, UUID, JSONB);

-- Create corrected RPC function to get recommendation implementations
CREATE OR REPLACE FUNCTION public.get_recommendation_implementations(session_token TEXT)
RETURNS TABLE(
  id UUID,
  recommendation_id TEXT,
  recommendation_type TEXT,
  title TEXT,
  description TEXT,
  expected_impact_amount NUMERIC,
  expected_impact_percentage NUMERIC,
  actual_impact_amount NUMERIC,
  actual_impact_percentage NUMERIC,
  status TEXT,
  implementation_date DATE,
  completion_date DATE,
  assigned_to UUID,
  notes TEXT,
  confidence_score NUMERIC,
  priority_score NUMERIC,
  data_sources JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  RETURN QUERY
  SELECT 
    ri.id,
    ri.recommendation_id,
    ri.recommendation_type,
    ri.title,
    ri.description,
    ri.expected_impact_amount,
    ri.expected_impact_percentage,
    ri.actual_impact_amount,
    ri.actual_impact_percentage,
    ri.status,
    ri.implementation_date,
    ri.completion_date,
    ri.assigned_to,
    ri.notes,
    ri.confidence_score,
    ri.priority_score,
    ri.data_sources,
    ri.created_at,
    ri.updated_at
  FROM public.recommendation_implementations ri
  ORDER BY ri.created_at DESC;
END;
$$;

-- Create corrected RPC function to create recommendation implementation
CREATE OR REPLACE FUNCTION public.create_recommendation_implementation(
  session_token TEXT,
  input_data JSONB
)
RETURNS recommendation_implementations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  rec public.recommendation_implementations%ROWTYPE;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  INSERT INTO public.recommendation_implementations (
    recommendation_id,
    recommendation_type,
    title,
    description,
    expected_impact_amount,
    expected_impact_percentage,
    status,
    notes,
    confidence_score,
    priority_score,
    data_sources
  ) VALUES (
    input_data->>'recommendation_id',
    input_data->>'recommendation_type',
    input_data->>'title',
    input_data->>'description',
    NULLIF(input_data->>'expected_impact_amount', '')::NUMERIC,
    NULLIF(input_data->>'expected_impact_percentage', '')::NUMERIC,
    COALESCE(input_data->>'status', 'planned'),
    input_data->>'notes',
    NULLIF(input_data->>'confidence_score', '')::NUMERIC,
    NULLIF(input_data->>'priority_score', '')::NUMERIC,
    COALESCE(input_data->'data_sources', '[]'::JSONB)
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- Create corrected RPC function to update recommendation implementation
CREATE OR REPLACE FUNCTION public.update_recommendation_implementation(
  session_token TEXT,
  impl_id UUID,
  updates JSONB
)
RETURNS recommendation_implementations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user TEXT;
  v_valid BOOLEAN;
  rec public.recommendation_implementations%ROWTYPE;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  
  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  UPDATE public.recommendation_implementations
  SET
    status = COALESCE(updates->>'status', status),
    actual_impact_amount = COALESCE(NULLIF(updates->>'actual_impact_amount', '')::NUMERIC, actual_impact_amount),
    actual_impact_percentage = COALESCE(NULLIF(updates->>'actual_impact_percentage', '')::NUMERIC, actual_impact_percentage),
    implementation_date = COALESCE((updates->>'implementation_date')::DATE, implementation_date),
    completion_date = COALESCE((updates->>'completion_date')::DATE, completion_date),
    notes = COALESCE(updates->>'notes', notes),
    updated_at = now()
  WHERE id = impl_id
  RETURNING * INTO rec;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recommendation implementation not found';
  END IF;

  RETURN rec;
END;
$$;
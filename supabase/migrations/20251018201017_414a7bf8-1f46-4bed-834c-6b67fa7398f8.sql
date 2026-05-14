-- Only create the RPC functions (table already exists)

-- Create RPC function to get recommendation implementations
CREATE OR REPLACE FUNCTION public.get_recommendation_implementations(session_token TEXT)
RETURNS TABLE(
  id UUID,
  recommendation_id TEXT,
  recommendation_type TEXT,
  title TEXT,
  description TEXT,
  expected_impact NUMERIC,
  actual_impact NUMERIC,
  implementation_date TIMESTAMPTZ,
  completion_date TIMESTAMPTZ,
  status TEXT,
  notes TEXT,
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
    ri.expected_impact,
    ri.actual_impact,
    ri.implementation_date,
    ri.completion_date,
    ri.status,
    ri.notes,
    ri.created_at,
    ri.updated_at
  FROM public.recommendation_implementations ri
  ORDER BY ri.created_at DESC;
END;
$$;

-- Create RPC function to create recommendation implementation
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
    expected_impact,
    status,
    notes
  ) VALUES (
    input_data->>'recommendation_id',
    input_data->>'recommendation_type',
    input_data->>'title',
    input_data->>'description',
    NULLIF(input_data->>'expected_impact', '')::NUMERIC,
    COALESCE(input_data->>'status', 'planned'),
    input_data->>'notes'
  )
  RETURNING * INTO rec;

  RETURN rec;
END;
$$;

-- Create RPC function to update recommendation implementation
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
    actual_impact = COALESCE(NULLIF(updates->>'actual_impact', '')::NUMERIC, actual_impact),
    implementation_date = COALESCE((updates->>'implementation_date')::TIMESTAMPTZ, implementation_date),
    completion_date = COALESCE((updates->>'completion_date')::TIMESTAMPTZ, completion_date),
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
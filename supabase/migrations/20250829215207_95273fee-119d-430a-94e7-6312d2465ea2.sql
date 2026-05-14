-- Create secure RPCs to bypass RLS using custom session tokens
-- Issues
CREATE OR REPLACE FUNCTION public.get_issues(session_token text)
RETURNS TABLE(
  id uuid,
  vehicle_id text,
  driver_name text,
  issue_type text,
  priority text,
  status text,
  description text,
  reporter_name text,
  assigned_to text,
  resolution_notes text,
  reported_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Invalid or expired session token';
  END IF;

  RETURN QUERY
  SELECT i.id, i.vehicle_id, i.driver_name, i.issue_type, i.priority, i.status,
         i.description, i.reporter_name, i.assigned_to, i.resolution_notes,
         i.reported_at, i.resolved_at, i.created_at, i.updated_at
  FROM public.issues i
  ORDER BY i.reported_at DESC NULLS LAST, i.created_at DESC;
END;
$$;

-- Customers
CREATE OR REPLACE FUNCTION public.get_customers(session_token text)
RETURNS TABLE(
  id uuid,
  name text,
  contact_person text,
  phone text,
  email text,
  location text,
  status text,
  last_order_date date,
  total_orders integer,
  revenue numeric,
  rating numeric,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN RAISE EXCEPTION 'Invalid or expired session token'; END IF;

  RETURN QUERY
  SELECT c.id, c.name, c.contact_person, c.phone, c.email, c.location, c.status,
         c.last_order_date, c.total_orders, c.revenue, c.rating, c.created_at, c.updated_at
  FROM public.customers c
  ORDER BY c.created_at DESC;
END;
$$;

-- Customer Interactions
CREATE OR REPLACE FUNCTION public.get_customer_interactions(session_token text)
RETURNS TABLE(
  id uuid,
  customer_id uuid,
  customer_name text,
  interaction_type text,
  subject text,
  notes text,
  duration_minutes integer,
  assignee text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN RAISE EXCEPTION 'Invalid or expired session token'; END IF;

  RETURN QUERY
  SELECT ci.id, ci.customer_id, ci.customer_name, ci.interaction_type, ci.subject,
         ci.notes, ci.duration_minutes, ci.assignee, ci.created_at
  FROM public.customer_interactions ci
  ORDER BY ci.created_at DESC;
END;
$$;

-- Orders
CREATE OR REPLACE FUNCTION public.get_orders(session_token text)
RETURNS TABLE(
  id uuid,
  customer_id uuid,
  order_number text,
  total_amount numeric,
  priority text,
  expected_delivery date,
  notes text,
  status text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN RAISE EXCEPTION 'Invalid or expired session token'; END IF;

  RETURN QUERY
  SELECT o.id, o.customer_id, o.order_number, o.total_amount, o.priority,
         o.expected_delivery, o.notes, o.status, o.created_at, o.updated_at
  FROM public.orders o
  ORDER BY o.created_at DESC;
END;
$$;

-- Compliance Documents
CREATE OR REPLACE FUNCTION public.get_compliance_documents(session_token text)
RETURNS TABLE(
  id uuid,
  type text,
  chemical text,
  vehicle_id text,
  file_name text,
  file_path text,
  file_size integer,
  mime_type text,
  expiry_date date,
  status text,
  priority text,
  uploaded_by text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN RAISE EXCEPTION 'Invalid or expired session token'; END IF;

  RETURN QUERY
  SELECT cd.id, cd.type, cd.chemical, cd.vehicle_id, cd.file_name, cd.file_path,
         cd.file_size, cd.mime_type, cd.expiry_date, cd.status, cd.priority,
         cd.uploaded_by, cd.created_at, cd.updated_at
  FROM public.compliance_documents cd
  ORDER BY cd.created_at DESC;
END;
$$;

-- Audit Logs (read-only)
CREATE OR REPLACE FUNCTION public.get_audit_logs(session_token text)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  action_type text,
  entity_type text,
  entity_id text,
  description text,
  metadata jsonb,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_user text;
  v_valid boolean;
BEGIN
  SELECT t.user_id, t.is_valid INTO v_user, v_valid
  FROM public.validate_session_token(session_token) AS t;
  IF NOT v_valid THEN RAISE EXCEPTION 'Invalid or expired session token'; END IF;

  RETURN QUERY
  SELECT al.id, al.user_id, al.action_type, al.entity_type, al.entity_id,
         al.description, al.metadata, al.created_at
  FROM public.audit_logs al
  ORDER BY al.created_at DESC
  LIMIT 100;
END;
$$;
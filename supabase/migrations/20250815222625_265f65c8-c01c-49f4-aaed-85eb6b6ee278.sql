
-- Create customers table
CREATE TABLE public.customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'Active',
  last_order_date DATE,
  total_orders INTEGER DEFAULT 0,
  revenue NUMERIC DEFAULT 0,
  rating NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create support_tickets table
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_number TEXT NOT NULL UNIQUE,
  customer_id UUID REFERENCES public.customers(id),
  customer_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  priority TEXT NOT NULL DEFAULT 'Medium',
  category TEXT NOT NULL,
  assignee TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create customer_interactions table
CREATE TABLE public.customer_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES public.customers(id),
  customer_name TEXT NOT NULL,
  interaction_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  notes TEXT,
  duration_minutes INTEGER,
  assignee TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for customers
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorized users can view customers" 
  ON public.customers 
  FOR SELECT 
  USING ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

CREATE POLICY "Authorized users can create customers" 
  ON public.customers 
  FOR INSERT 
  WITH CHECK ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

CREATE POLICY "Authorized users can update customers" 
  ON public.customers 
  FOR UPDATE 
  USING ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

-- Add RLS policies for support_tickets
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorized users can view support tickets" 
  ON public.support_tickets 
  FOR SELECT 
  USING ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

CREATE POLICY "Authorized users can create support tickets" 
  ON public.support_tickets 
  FOR INSERT 
  WITH CHECK ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

CREATE POLICY "Authorized users can update support tickets" 
  ON public.support_tickets 
  FOR UPDATE 
  USING ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

-- Add RLS policies for customer_interactions
ALTER TABLE public.customer_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorized users can view customer interactions" 
  ON public.customer_interactions 
  FOR SELECT 
  USING ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

CREATE POLICY "Authorized users can create customer interactions" 
  ON public.customer_interactions 
  FOR INSERT 
  WITH CHECK ((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM user_profiles up
  WHERE ((up.user_id = auth.uid()) AND (up.is_active = true) AND (up.role = ANY (ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role]))))));

-- Function to generate ticket numbers
CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN 'TK-' || LPAD(nextval('ticket_number_seq')::TEXT, 3, '0');
END;
$$;

-- Create sequence for ticket numbers
CREATE SEQUENCE IF NOT EXISTS ticket_number_seq START 1;

-- Trigger to auto-generate ticket numbers
CREATE OR REPLACE FUNCTION set_ticket_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.ticket_number IS NULL OR NEW.ticket_number = '' THEN
        NEW.ticket_number = generate_ticket_number();
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER set_ticket_number_trigger
    BEFORE INSERT ON public.support_tickets
    FOR EACH ROW
    EXECUTE FUNCTION set_ticket_number();

-- Add updated_at trigger for customers
CREATE TRIGGER update_customers_updated_at
    BEFORE UPDATE ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add updated_at trigger for support_tickets
CREATE TRIGGER update_support_tickets_updated_at
    BEFORE UPDATE ON public.support_tickets
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

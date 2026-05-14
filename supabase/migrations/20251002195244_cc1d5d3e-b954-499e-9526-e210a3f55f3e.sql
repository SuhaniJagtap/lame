-- Add company_id to tables that don't have it and create security function

-- Create security definer function to get current user's company_id
CREATE OR REPLACE FUNCTION public.get_user_company_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  company_result uuid;
BEGIN
  -- Try to get company_id from user_profiles first (for custom auth)
  SELECT up.company_id INTO company_result
  FROM public.user_profiles up
  WHERE up.user_id = auth.uid() AND up.is_active = true
  LIMIT 1;
  
  -- If not found, try from users table
  IF company_result IS NULL THEN
    SELECT u.company_id INTO company_result
    FROM public.users u
    WHERE u.id = auth.uid() AND u.is_active = true
    LIMIT 1;
  END IF;
  
  RETURN company_result;
END;
$$;

-- Add company_id to vehicles if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'vehicles' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.vehicles ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to drivers if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'drivers' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.drivers ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to chemical_inventory if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'chemical_inventory' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.chemical_inventory ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to dispatch_logs if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'dispatch_logs' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.dispatch_logs ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to customers if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'customers' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.customers ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to orders if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'orders' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to issues if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'issues' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.issues ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to compliance_documents if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'compliance_documents' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.compliance_documents ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to fuel_entries if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'fuel_entries' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.fuel_entries ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to support_tickets if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'support_tickets' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.support_tickets ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to customer_interactions if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'customer_interactions' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.customer_interactions ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Add company_id to audit_logs if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'audit_logs' 
    AND column_name = 'company_id'
  ) THEN
    ALTER TABLE public.audit_logs ADD COLUMN company_id uuid REFERENCES public.companies(id);
  END IF;
END $$;

-- Create trigger function to auto-set company_id
CREATE OR REPLACE FUNCTION public.auto_set_company_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_company_id uuid;
BEGIN
  -- Get the user's company_id
  user_company_id := public.get_user_company_id();
  
  -- Set it on the new record if not already set
  IF NEW.company_id IS NULL AND user_company_id IS NOT NULL THEN
    NEW.company_id := user_company_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing triggers if they exist and create new ones
DROP TRIGGER IF EXISTS set_company_id_on_vehicles ON public.vehicles;
CREATE TRIGGER set_company_id_on_vehicles
  BEFORE INSERT ON public.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_drivers ON public.drivers;
CREATE TRIGGER set_company_id_on_drivers
  BEFORE INSERT ON public.drivers
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_chemical_inventory ON public.chemical_inventory;
CREATE TRIGGER set_company_id_on_chemical_inventory
  BEFORE INSERT ON public.chemical_inventory
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_dispatch_logs ON public.dispatch_logs;
CREATE TRIGGER set_company_id_on_dispatch_logs
  BEFORE INSERT ON public.dispatch_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_customers ON public.customers;
CREATE TRIGGER set_company_id_on_customers
  BEFORE INSERT ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_orders ON public.orders;
CREATE TRIGGER set_company_id_on_orders
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_issues ON public.issues;
CREATE TRIGGER set_company_id_on_issues
  BEFORE INSERT ON public.issues
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_compliance_documents ON public.compliance_documents;
CREATE TRIGGER set_company_id_on_compliance_documents
  BEFORE INSERT ON public.compliance_documents
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_fuel_entries ON public.fuel_entries;
CREATE TRIGGER set_company_id_on_fuel_entries
  BEFORE INSERT ON public.fuel_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_support_tickets ON public.support_tickets;
CREATE TRIGGER set_company_id_on_support_tickets
  BEFORE INSERT ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_customer_interactions ON public.customer_interactions;
CREATE TRIGGER set_company_id_on_customer_interactions
  BEFORE INSERT ON public.customer_interactions
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

DROP TRIGGER IF EXISTS set_company_id_on_audit_logs ON public.audit_logs;
CREATE TRIGGER set_company_id_on_audit_logs
  BEFORE INSERT ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_set_company_id();

-- Update RLS policies for vehicles to filter by company
DROP POLICY IF EXISTS "Authorized users can view vehicles" ON public.vehicles;
CREATE POLICY "Authorized users can view vehicles"
ON public.vehicles FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can insert vehicles" ON public.vehicles;
CREATE POLICY "Authorized users can insert vehicles"
ON public.vehicles FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update vehicles" ON public.vehicles;
CREATE POLICY "Authorized users can update vehicles"
ON public.vehicles FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete vehicles" ON public.vehicles;
CREATE POLICY "Authorized users can delete vehicles"
ON public.vehicles FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND get_current_user_role() = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for drivers
DROP POLICY IF EXISTS "Authorized users can view drivers" ON public.drivers;
CREATE POLICY "Authorized users can view drivers"
ON public.drivers FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can insert drivers" ON public.drivers;
CREATE POLICY "Authorized users can insert drivers"
ON public.drivers FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND is_user_authorized(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update drivers" ON public.drivers;
CREATE POLICY "Authorized users can update drivers"
ON public.drivers FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND is_user_authorized(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete drivers" ON public.drivers;
CREATE POLICY "Authorized users can delete drivers"
ON public.drivers FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND is_user_authorized(ARRAY['owner'::user_role, 'manager'::user_role])
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for chemical_inventory
DROP POLICY IF EXISTS "Authorized users can view chemical inventory" ON public.chemical_inventory;
CREATE POLICY "Authorized users can view chemical inventory"
ON public.chemical_inventory FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create chemical inventory" ON public.chemical_inventory;
CREATE POLICY "Authorized users can create chemical inventory"
ON public.chemical_inventory FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update chemical inventory" ON public.chemical_inventory;
CREATE POLICY "Authorized users can update chemical inventory"
ON public.chemical_inventory FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Managers and owners can delete chemical inventory" ON public.chemical_inventory;
CREATE POLICY "Managers and owners can delete chemical inventory"
ON public.chemical_inventory FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
  )
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for dispatch_logs
DROP POLICY IF EXISTS "Authorized users can view dispatch logs" ON public.dispatch_logs;
CREATE POLICY "Authorized users can view dispatch logs"
ON public.dispatch_logs FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create dispatch logs" ON public.dispatch_logs;
CREATE POLICY "Authorized users can create dispatch logs"
ON public.dispatch_logs FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.user_id = auth.uid() 
    AND up.is_active = true 
    AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
  )
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update dispatch logs" ON public.dispatch_logs;
CREATE POLICY "Authorized users can update dispatch logs"
ON public.dispatch_logs FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for customers
DROP POLICY IF EXISTS "Authorized users can view customers" ON public.customers;
CREATE POLICY "Authorized users can view customers"
ON public.customers FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create customers" ON public.customers;
CREATE POLICY "Authorized users can create customers"
ON public.customers FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update customers" ON public.customers;
CREATE POLICY "Authorized users can update customers"
ON public.customers FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete customers" ON public.customers;
CREATE POLICY "Authorized users can delete customers"
ON public.customers FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for orders
DROP POLICY IF EXISTS "Authorized users can view orders" ON public.orders;
CREATE POLICY "Authorized users can view orders"
ON public.orders FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create orders" ON public.orders;
CREATE POLICY "Authorized users can create orders"
ON public.orders FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update orders" ON public.orders;
CREATE POLICY "Authorized users can update orders"
ON public.orders FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete orders" ON public.orders;
CREATE POLICY "Authorized users can delete orders"
ON public.orders FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for issues
DROP POLICY IF EXISTS "Authorized users can view issues" ON public.issues;
CREATE POLICY "Authorized users can view issues"
ON public.issues FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create issues" ON public.issues;
CREATE POLICY "Authorized users can create issues"
ON public.issues FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update issues" ON public.issues;
CREATE POLICY "Authorized users can update issues"
ON public.issues FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete issues" ON public.issues;
CREATE POLICY "Authorized users can delete issues"
ON public.issues FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for compliance_documents
DROP POLICY IF EXISTS "Authorized users can view compliance documents" ON public.compliance_documents;
CREATE POLICY "Authorized users can view compliance documents"
ON public.compliance_documents FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create compliance documents" ON public.compliance_documents;
CREATE POLICY "Authorized users can create compliance documents"
ON public.compliance_documents FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update compliance documents" ON public.compliance_documents;
CREATE POLICY "Authorized users can update compliance documents"
ON public.compliance_documents FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete compliance documents" ON public.compliance_documents;
CREATE POLICY "Authorized users can delete compliance documents"
ON public.compliance_documents FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for fuel_entries
DROP POLICY IF EXISTS "Authorized users can manage fuel entries" ON public.fuel_entries;
CREATE POLICY "Authorized users can manage fuel entries"
ON public.fuel_entries FOR ALL
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
)
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for support_tickets
DROP POLICY IF EXISTS "Authorized users can view support tickets" ON public.support_tickets;
CREATE POLICY "Authorized users can view support tickets"
ON public.support_tickets FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create support tickets" ON public.support_tickets;
CREATE POLICY "Authorized users can create support tickets"
ON public.support_tickets FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update support tickets" ON public.support_tickets;
CREATE POLICY "Authorized users can update support tickets"
ON public.support_tickets FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for customer_interactions
DROP POLICY IF EXISTS "Authorized users can view customer interactions" ON public.customer_interactions;
CREATE POLICY "Authorized users can view customer interactions"
ON public.customer_interactions FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create customer interactions" ON public.customer_interactions;
CREATE POLICY "Authorized users can create customer interactions"
ON public.customer_interactions FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can update customer interactions" ON public.customer_interactions;
CREATE POLICY "Authorized users can update customer interactions"
ON public.customer_interactions FOR UPDATE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

DROP POLICY IF EXISTS "Authorized users can delete customer interactions" ON public.customer_interactions;
CREATE POLICY "Authorized users can delete customer interactions"
ON public.customer_interactions FOR DELETE
USING (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);

-- Update RLS policies for audit_logs
DROP POLICY IF EXISTS "Authorized users can view audit logs" ON public.audit_logs;
CREATE POLICY "Authorized users can view audit logs"
ON public.audit_logs FOR SELECT
USING (
  auth.uid() IS NOT NULL 
  AND (
    company_id = public.get_user_company_id()
    OR company_id IS NULL
  )
);

DROP POLICY IF EXISTS "Authorized users can create audit logs" ON public.audit_logs;
CREATE POLICY "Authorized users can create audit logs"
ON public.audit_logs FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND (company_id = public.get_user_company_id() OR company_id IS NULL)
);
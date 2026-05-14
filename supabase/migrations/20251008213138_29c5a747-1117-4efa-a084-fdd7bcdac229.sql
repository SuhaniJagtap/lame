-- Step 3: Update RLS Policies for trip_analysis, dispatch_logs, and fuel_entries

-- Drop existing policies for trip_analysis if they exist
DROP POLICY IF EXISTS "Authorized users can view trip analysis" ON public.trip_analysis;

-- Create comprehensive RLS policies for trip_analysis
CREATE POLICY "Super admins can view all trip analysis"
ON public.trip_analysis
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role = 'super_admin'
  )
);

CREATE POLICY "Company users can view trip analysis"
ON public.trip_analysis
FOR SELECT
USING (
  auth.uid() IS NOT NULL
  AND (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.user_id = auth.uid()
        AND up.is_active = true
        AND up.role IN ('owner', 'manager', 'technician')
    )
    OR
    EXISTS (
      SELECT 1 FROM public.user_credentials uc
      INNER JOIN public.user_profiles up ON up.credential_user_id = uc.user_id
      WHERE up.user_id = auth.uid()
        AND up.is_active = true
        AND up.role IN ('owner', 'manager', 'technician')
    )
  )
);

-- Create policies for INSERT/UPDATE/DELETE on trip_analysis
CREATE POLICY "Authorized users can insert trip analysis"
ON public.trip_analysis
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('super_admin', 'owner', 'manager', 'technician')
  )
);

CREATE POLICY "Authorized users can update trip analysis"
ON public.trip_analysis
FOR UPDATE
USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('super_admin', 'owner', 'manager', 'technician')
  )
);

CREATE POLICY "Authorized users can delete trip analysis"
ON public.trip_analysis
FOR DELETE
USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('super_admin', 'owner', 'manager')
  )
);

-- Create fuel_entries table if it doesn't exist and set up RLS
CREATE TABLE IF NOT EXISTS public.fuel_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id text NOT NULL,
  dispatch_id uuid,
  fuel_quantity_liters numeric NOT NULL,
  fuel_price_per_liter numeric NOT NULL,
  total_fuel_cost numeric GENERATED ALWAYS AS (fuel_quantity_liters * fuel_price_per_liter) STORED,
  fueling_date timestamp with time zone NOT NULL DEFAULT now(),
  odometer_reading numeric,
  notes text,
  company_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on fuel_entries
ALTER TABLE public.fuel_entries ENABLE ROW LEVEL SECURITY;

-- Drop existing policies for fuel_entries
DROP POLICY IF EXISTS "Authorized users can view fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Authorized users can insert fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Authorized users can update fuel entries" ON public.fuel_entries;
DROP POLICY IF EXISTS "Authorized users can delete fuel entries" ON public.fuel_entries;

-- Create RLS policies for fuel_entries
CREATE POLICY "Super admins can manage all fuel entries"
ON public.fuel_entries
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role = 'super_admin'
  )
);

CREATE POLICY "Company users can view fuel entries"
ON public.fuel_entries
FOR SELECT
USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
  )
);

CREATE POLICY "Company users can insert fuel entries"
ON public.fuel_entries
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
  )
);

CREATE POLICY "Company users can update fuel entries"
ON public.fuel_entries
FOR UPDATE
USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')
  )
);

CREATE POLICY "Managers can delete fuel entries"
ON public.fuel_entries
FOR DELETE
USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
  )
);

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_fuel_entries_vehicle_id ON public.fuel_entries(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_fuel_entries_dispatch_id ON public.fuel_entries(dispatch_id);
CREATE INDEX IF NOT EXISTS idx_fuel_entries_company_id ON public.fuel_entries(company_id);
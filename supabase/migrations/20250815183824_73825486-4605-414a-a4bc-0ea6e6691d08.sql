
-- Create table for chemical inventory
CREATE TABLE public.chemical_inventory (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  chemical_formula TEXT,
  batch_number TEXT NOT NULL UNIQUE,
  quantity NUMERIC NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'Liters',
  location TEXT NOT NULL,
  expiry_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'In Stock' CHECK (status IN ('In Stock', 'Low Stock', 'Out of Stock', 'Expiring Soon')),
  hazard_class TEXT NOT NULL,
  temperature TEXT,
  supplier TEXT NOT NULL,
  min_threshold NUMERIC NOT NULL DEFAULT 0,
  cost_per_unit NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for dispatch logs
CREATE TABLE public.dispatch_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_number TEXT NOT NULL,
  chemical_name TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  vehicle TEXT NOT NULL,
  driver TEXT NOT NULL,
  destination TEXT NOT NULL,
  customer TEXT NOT NULL,
  dispatch_time TIMESTAMP WITH TIME ZONE NOT NULL,
  eta TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Transit', 'Delivered', 'Cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  FOREIGN KEY (batch_number) REFERENCES chemical_inventory(batch_number)
);

-- Enable Row Level Security
ALTER TABLE public.chemical_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for chemical_inventory
CREATE POLICY "Authorized users can view chemical inventory"
  ON public.chemical_inventory
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
  );

CREATE POLICY "Authorized users can create chemical inventory"
  ON public.chemical_inventory
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
  );

CREATE POLICY "Authorized users can update chemical inventory"
  ON public.chemical_inventory
  FOR UPDATE
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
  );

CREATE POLICY "Managers and owners can delete chemical inventory"
  ON public.chemical_inventory
  FOR DELETE
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
    )
  );

-- Create RLS policies for dispatch_logs
CREATE POLICY "Authorized users can view dispatch logs"
  ON public.dispatch_logs
  FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
  );

CREATE POLICY "Authorized users can create dispatch logs"
  ON public.dispatch_logs
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
  );

CREATE POLICY "Authorized users can update dispatch logs"
  ON public.dispatch_logs
  FOR UPDATE
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
  );

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_chemical_inventory_updated_at 
    BEFORE UPDATE ON public.chemical_inventory 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dispatch_logs_updated_at 
    BEFORE UPDATE ON public.dispatch_logs 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data
INSERT INTO public.chemical_inventory (name, chemical_formula, batch_number, quantity, unit, location, expiry_date, status, hazard_class, temperature, supplier, min_threshold, cost_per_unit) VALUES
('Sulfuric Acid', 'H₂SO₄', 'SA-2024-001', 2500, 'Liters', 'Mumbai Depot - Zone A', '2024-12-15', 'In Stock', 'Class 8 - Corrosive', '25°C', 'Chemical Industries Ltd.', 500, 45),
('Hydrochloric Acid', 'HCl', 'HCL-2024-023', 180, 'Liters', 'Pune Depot - Zone B', '2024-09-30', 'Low Stock', 'Class 8 - Corrosive', '22°C', 'Gujarat Chemicals PvLtd', 200, 38),
('Benzene', 'C₆H₆', 'BZ-2024-055', 1800, 'Liters', 'Chennai Depot - Zone C', '2025-03-20', 'In Stock', 'Class 3 - Flammable', '20°C', 'South Indian Petrochemicals', 300, 52),
('Sodium Hydroxide', 'NaOH', 'NAOH-2024-012', 50, 'Kg', 'Bangalore Depot - Zone D', '2024-08-25', 'Expiring Soon', 'Class 8 - Corrosive', '26°C', 'Karnataka Chemical Works', 100, 25);

INSERT INTO public.dispatch_logs (batch_number, chemical_name, quantity, unit, vehicle, driver, destination, customer, dispatch_time, eta, status) VALUES
('SA-2024-001', 'Sulfuric Acid', 500, 'Liters', 'GJ-01-AB-1234', 'Amit Patel', 'Mumbai Chemical Hub', 'Mumbai Chemical Industries Ltd.', '2024-08-05 08:30:00+00', '2024-08-05 14:30:00+00', 'In Transit'),
('HCL-2024-023', 'Hydrochloric Acid', 200, 'Liters', 'MH-02-CD-5678', 'Rajesh Shah', 'Nashik Industrial Zone', 'Gujarat Petrochemicals Pvt Ltd', '2024-08-04 16:45:00+00', '2024-08-05 10:45:00+00', 'Delivered'),
('BZ-2024-055', 'Benzene', 300, 'Liters', 'KA-03-EF-9012', 'Suresh Kumar', 'Bangalore Tech Park', 'South India Chemical Corp', '2024-08-04 12:20:00+00', '2024-08-04 18:20:00+00', 'Delivered');

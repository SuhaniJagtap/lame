
-- Create vehicles table
CREATE TABLE public.vehicles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id text NOT NULL UNIQUE,
  make text,
  model text,
  year integer,
  license_plate text,
  vin text,
  fuel_type text DEFAULT 'diesel',
  capacity_kg integer,
  status text DEFAULT 'available' CHECK (status IN ('available', 'in_transit', 'maintenance', 'out_of_service')),
  current_location text,
  driver_id uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create drivers table
CREATE TABLE public.drivers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id text,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text UNIQUE,
  phone text,
  license_number text,
  license_expiry_date date,
  hire_date date,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add foreign key constraint
ALTER TABLE public.vehicles 
ADD CONSTRAINT fk_vehicles_driver 
FOREIGN KEY (driver_id) REFERENCES public.drivers(id);

-- Enable RLS
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;

-- RLS policies for vehicles
CREATE POLICY "Authenticated users can manage vehicles" 
  ON public.vehicles 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- RLS policies for drivers
CREATE POLICY "Authenticated users can manage drivers" 
  ON public.drivers 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- Insert sample data
INSERT INTO public.drivers (first_name, last_name, email, phone, license_number, employee_id, status) VALUES
('John', 'Smith', 'john.smith@company.com', '+91-9876543210', 'DL001234567', 'EMP001', 'active'),
('Sarah', 'Johnson', 'sarah.johnson@company.com', '+91-9876543211', 'DL001234568', 'EMP002', 'active'),
('Mike', 'Brown', 'mike.brown@company.com', '+91-9876543212', 'DL001234569', 'EMP003', 'active'),
('Emily', 'Davis', 'emily.davis@company.com', '+91-9876543213', 'DL001234570', 'EMP004', 'active'),
('David', 'Wilson', 'david.wilson@company.com', '+91-9876543214', 'DL001234571', 'EMP005', 'active'),
('Lisa', 'Anderson', 'lisa.anderson@company.com', '+91-9876543215', 'DL001234572', 'EMP006', 'active'),
('Robert', 'Taylor', 'robert.taylor@company.com', '+91-9876543216', 'DL001234573', 'EMP007', 'active'),
('Jennifer', 'Martinez', 'jennifer.martinez@company.com', '+91-9876543217', 'DL001234574', 'EMP008', 'active'),
('Christopher', 'Lee', 'christopher.lee@company.com', '+91-9876543218', 'DL001234575', 'EMP009', 'active'),
('Amanda', 'White', 'amanda.white@company.com', '+91-9876543219', 'DL001234576', 'EMP010', 'active');

INSERT INTO public.vehicles (vehicle_id, make, model, year, license_plate, status, driver_id, current_location) VALUES
('GJ-01-AB-1234', 'Tata', 'Prima', 2020, 'GJ01AB1234', 'in_transit', (SELECT id FROM drivers WHERE first_name = 'John' AND last_name = 'Smith'), 'Ahmedabad - Mumbai Highway (KM 45)'),
('MH-02-CD-5678', 'Ashok Leyland', 'Captain', 2019, 'MH02CD5678', 'available', (SELECT id FROM drivers WHERE first_name = 'Sarah' AND last_name = 'Johnson'), 'Pune Chemical Depot'),
('KA-03-EF-9012', 'Mahindra', 'Blazo', 2021, 'KA03EF9012', 'maintenance', (SELECT id FROM drivers WHERE first_name = 'Mike' AND last_name = 'Brown'), 'Bangalore Service Center'),
('TN-04-GH-3456', 'Volvo', 'FH', 2022, 'TN04GH3456', 'available', (SELECT id FROM drivers WHERE first_name = 'Emily' AND last_name = 'Davis'), 'Chennai Chemical Port'),
('VH005', 'Tata', 'Signa', 2020, 'DL05EF7890', 'available', (SELECT id FROM drivers WHERE first_name = 'David' AND last_name = 'Wilson'), 'Delhi Depot'),
('VH006', 'Ashok Leyland', 'Dost', 2018, 'UP06GH1234', 'available', (SELECT id FROM drivers WHERE first_name = 'Lisa' AND last_name = 'Anderson'), 'Lucknow Hub'),
('VH007', 'Mahindra', 'Furio', 2021, 'RJ07IJ5678', 'available', (SELECT id FROM drivers WHERE first_name = 'Robert' AND last_name = 'Taylor'), 'Jaipur Station'),
('VH008', 'Tata', 'Ultra', 2019, 'WB08KL9012', 'available', (SELECT id FROM drivers WHERE first_name = 'Jennifer' AND last_name = 'Martinez'), 'Kolkata Port'),
('VH009', 'Volvo', 'FM', 2022, 'AP09MN3456', 'available', (SELECT id FROM drivers WHERE first_name = 'Christopher' AND last_name = 'Lee'), 'Hyderabad Center'),
('VH010', 'Ashok Leyland', 'Partner', 2020, 'KL10OP7890', 'available', (SELECT id FROM drivers WHERE first_name = 'Amanda' AND last_name = 'White'), 'Kochi Terminal');

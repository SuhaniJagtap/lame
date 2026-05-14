
-- Create an enum for issue types
CREATE TYPE issue_type AS ENUM (
  'mechanical',
  'electrical', 
  'tire',
  'fuel',
  'safety',
  'cargo',
  'documentation',
  'other'
);

-- Create an enum for issue priority levels
CREATE TYPE issue_priority AS ENUM (
  'critical',
  'high',
  'medium',
  'low'
);

-- Create an enum for issue status
CREATE TYPE issue_status AS ENUM (
  'open',
  'in_progress',
  'resolved',
  'closed'
);

-- Create the issues table
CREATE TABLE public.issues (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id TEXT NOT NULL,
  driver_name TEXT NOT NULL,
  issue_type issue_type NOT NULL,
  priority issue_priority NOT NULL,
  status issue_status NOT NULL DEFAULT 'open',
  description TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  assigned_to TEXT,
  resolution_notes TEXT,
  reported_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to manage issues
CREATE POLICY "Authenticated users can manage issues" 
  ON public.issues 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

-- Create an index on vehicle_id for faster queries
CREATE INDEX idx_issues_vehicle_id ON public.issues(vehicle_id);

-- Create an index on status for filtering
CREATE INDEX idx_issues_status ON public.issues(status);

-- Create an index on priority for sorting
CREATE INDEX idx_issues_priority ON public.issues(priority);

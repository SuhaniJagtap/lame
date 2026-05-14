-- Add missing cost columns to dispatch_logs table for enhanced dispatch functionality
ALTER TABLE public.dispatch_logs 
ADD COLUMN IF NOT EXISTS driver_wage NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS loading_unloading_cost NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS toll_charges NUMERIC DEFAULT 0;
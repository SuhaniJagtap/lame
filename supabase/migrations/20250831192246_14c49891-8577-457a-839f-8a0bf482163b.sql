-- Align vehicles.status allowed values with UI options
ALTER TABLE public.vehicles DROP CONSTRAINT IF EXISTS vehicles_status_check;
ALTER TABLE public.vehicles ADD CONSTRAINT vehicles_status_check CHECK (
  status IN ('available','in_transit','loading','maintenance','out_of_service')
);
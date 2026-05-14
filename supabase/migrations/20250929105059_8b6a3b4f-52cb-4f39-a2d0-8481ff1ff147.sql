-- Update the partner_type check constraint to include the new values
ALTER TABLE public.companies 
DROP CONSTRAINT companies_partner_type_check;

ALTER TABLE public.companies 
ADD CONSTRAINT companies_partner_type_check 
CHECK (partner_type = ANY (ARRAY['direct'::text, 'broker'::text, 'agent'::text, 'logistics'::text, 'manufacturing'::text, 'distribution'::text]));
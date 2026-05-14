-- Set a known password for the fleet manager FLEMAN001
UPDATE public.user_credentials 
SET password_hash = 'fleet123' 
WHERE user_id = 'FLEMAN001';

-- The password_hash will be automatically hashed by the trigger
-- Set a known password for the compliance officer COMOFF001
UPDATE public.user_credentials 
SET password_hash = 'compliance123' 
WHERE user_id = 'COMOFF001';

-- The password_hash will be automatically hashed by the trigger
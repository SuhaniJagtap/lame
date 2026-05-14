-- Set a known password for the manager MANA001
UPDATE public.user_credentials 
SET password_hash = 'manager123' 
WHERE user_id = 'MANA001';

-- The password_hash will be automatically hashed by the trigger
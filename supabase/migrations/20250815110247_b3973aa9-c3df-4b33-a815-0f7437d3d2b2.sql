
-- Update the user_role enum to include all the roles from the signup page
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'fleet_manager';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'compliance_officer';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'driver';

-- Also add the created_by column that we reference in the code
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id);

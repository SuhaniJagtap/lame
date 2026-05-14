
-- Update the delete policy to allow super admins (system_admin role) to delete documents
DROP POLICY IF EXISTS "Managers and owners can delete compliance documents" ON compliance_documents;

CREATE POLICY "Managers, owners and super admins can delete compliance documents" 
ON compliance_documents 
FOR DELETE 
USING (
  auth.uid() IS NOT NULL AND (
    -- Check for manager/owner role in user_profiles table
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true 
      AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
    )
    OR
    -- Check for system_admin role in users table
    EXISTS (
      SELECT 1 FROM users u 
      WHERE u.id = auth.uid() 
      AND u.is_active = true 
      AND u.role = 'system_admin'
    )
  )
);

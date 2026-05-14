
-- Create sample user credentials to demonstrate the credentials tab functionality
INSERT INTO user_credentials (user_id, email, password_hash, name, phone, role, location_id, permissions, is_active, created_by)
VALUES 
  ('TECH001', 'john.smith@company.com', '$2b$10$example.hash.for.demo.purposes.only', 'John Smith', '+1-555-0101', 'technician', NULL, '{"can_view_reports": true, "can_manage_vehicles": false}', true, NULL),
  ('MGR002', 'sarah.johnson@company.com', '$2b$10$example.hash.for.demo.purposes.only', 'Sarah Johnson', '+1-555-0102', 'manager', NULL, '{"can_view_reports": true, "can_manage_users": true, "can_manage_vehicles": true}', true, NULL),
  ('TECH003', 'mike.wilson@company.com', '$2b$10$example.hash.for.demo.purposes.only', 'Mike Wilson', '+1-555-0103', 'technician', NULL, '{"can_view_reports": true, "can_view_maintenance": true}', true, NULL);

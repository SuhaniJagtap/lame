
-- Create user_invitations table to store pending invitations
CREATE TABLE public.user_invitations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'technician',
  location_id UUID REFERENCES locations(id),
  permissions JSONB DEFAULT '{}',
  invited_by UUID REFERENCES auth.users(id),
  invitation_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on user_invitations
ALTER TABLE public.user_invitations ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to create invitations
CREATE POLICY "Authenticated users can create invitations"
ON user_invitations
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Allow authenticated users to view invitations
CREATE POLICY "Authenticated users can view invitations"
ON user_invitations
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Allow users to update invitation status
CREATE POLICY "Users can update invitation status"
ON user_invitations
FOR UPDATE
USING (auth.uid() IS NOT NULL);

-- Create function to handle user signup from invitation
CREATE OR REPLACE FUNCTION public.handle_invited_user_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  invitation_record user_invitations%ROWTYPE;
BEGIN
  -- Look for a matching invitation
  SELECT * INTO invitation_record
  FROM user_invitations
  WHERE email = NEW.email
    AND status = 'pending'
    AND expires_at > now()
  LIMIT 1;

  -- If invitation found, create user profile with invitation details
  IF FOUND THEN
    INSERT INTO user_profiles (
      user_id,
      email,
      name,
      phone,
      role,
      location_id,
      permissions,
      is_active,
      created_by
    ) VALUES (
      NEW.id,
      invitation_record.email,
      invitation_record.name,
      invitation_record.phone,
      invitation_record.role,
      invitation_record.location_id,
      invitation_record.permissions,
      true,
      invitation_record.invited_by
    );

    -- Mark invitation as accepted
    UPDATE user_invitations 
    SET status = 'accepted', updated_at = now()
    WHERE id = invitation_record.id;
  ELSE
    -- Create default profile for non-invited users
    INSERT INTO user_profiles (
      user_id,
      email,
      name,
      role,
      is_active
    ) VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
      'technician',
      true
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger to automatically create user profiles on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_invited_user_signup();

-- Create function to cleanup expired invitations
CREATE OR REPLACE FUNCTION public.cleanup_expired_invitations()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE user_invitations 
  SET status = 'expired', updated_at = now()
  WHERE status = 'pending' 
    AND expires_at < now();
END;
$$;

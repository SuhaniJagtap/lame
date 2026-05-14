
-- Reset database state by dropping problematic functions and policies
DROP FUNCTION IF EXISTS public.get_current_user_role() CASCADE;
DROP FUNCTION IF EXISTS public.get_user_location_id() CASCADE;
DROP FUNCTION IF EXISTS public.is_user_authorized(user_role[]) CASCADE;

-- Create a simple user_profiles table for storing user information
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  location_id UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on user_profiles
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Simple RLS policies for user_profiles
CREATE POLICY "Users can view their own profile" ON public.user_profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (user_id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
    'user'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create user profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update existing RLS policies to be simpler and avoid recursion
-- Drop existing problematic policies first
DROP POLICY IF EXISTS "Authorized users can view drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can insert drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can update drivers" ON public.drivers;
DROP POLICY IF EXISTS "Authorized users can delete drivers" ON public.drivers;

DROP POLICY IF EXISTS "Authorized users can view vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can insert vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can update vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authorized users can delete vehicles" ON public.vehicles;

DROP POLICY IF EXISTS "Authorized users can view issues" ON public.issues;
DROP POLICY IF EXISTS "Authorized users can create issues" ON public.issues;
DROP POLICY IF EXISTS "Authorized users can update issues" ON public.issues;
DROP POLICY IF EXISTS "Authorized users can delete issues" ON public.issues;

-- Create simple policies that don't cause recursion
CREATE POLICY "Authenticated users can view drivers" ON public.drivers
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage drivers" ON public.drivers
  FOR ALL USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can view vehicles" ON public.vehicles
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage vehicles" ON public.vehicles
  FOR ALL USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can view issues" ON public.issues
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage issues" ON public.issues
  FOR ALL USING (auth.uid() IS NOT NULL);

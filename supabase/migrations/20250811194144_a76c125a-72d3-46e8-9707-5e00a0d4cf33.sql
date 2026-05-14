-- Fix critical security vulnerability: Restrict access to financial tables
-- The current policies allow access to sensitive financial data based on location only
-- Financial data should be restricted to owners and managers with proper role validation

-- Drop existing policies that may be too permissive for financial data
DROP POLICY IF EXISTS "Users can access transactions at their location" ON public.transactions;
DROP POLICY IF EXISTS "Users can access transaction items for their location" ON public.transaction_items;

-- Create strict role-based access policies for transactions table
-- Only owners and managers can access financial transaction data

CREATE POLICY "Authorized users can view transactions" 
  ON public.transactions 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = transactions.location_id 
        OR up.role = 'owner'  -- Owners can see all locations
      )
    )
  );

CREATE POLICY "Authorized users can create transactions" 
  ON public.transactions 
  FOR INSERT 
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')  -- Technicians can create transactions
      AND (
        up.location_id = location_id 
        OR up.role = 'owner'
      )
    )
  );

CREATE POLICY "Authorized users can update transactions" 
  ON public.transactions 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = transactions.location_id 
        OR up.role = 'owner'
      )
    )
  );

CREATE POLICY "Authorized users can delete transactions" 
  ON public.transactions 
  FOR DELETE 
  USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
      SELECT 1 FROM public.user_profiles up 
      WHERE up.user_id = auth.uid() 
      AND up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = transactions.location_id 
        OR up.role = 'owner'
      )
    )
  );

-- Create strict role-based access policies for transaction_items table
-- Only owners and managers can access detailed transaction item data

CREATE POLICY "Authorized users can view transaction items" 
  ON public.transaction_items 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND 
    transaction_id IN (
      SELECT t.id 
      FROM public.transactions t
      JOIN public.user_profiles up ON (up.user_id = auth.uid())
      WHERE up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = t.location_id 
        OR up.role = 'owner'
      )
    )
  );

CREATE POLICY "Authorized users can create transaction items" 
  ON public.transaction_items 
  FOR INSERT 
  WITH CHECK (
    auth.uid() IS NOT NULL AND 
    transaction_id IN (
      SELECT t.id 
      FROM public.transactions t
      JOIN public.user_profiles up ON (up.user_id = auth.uid())
      WHERE up.is_active = true
      AND up.role IN ('owner', 'manager', 'technician')  -- Technicians can create items
      AND (
        up.location_id = t.location_id 
        OR up.role = 'owner'
      )
    )
  );

CREATE POLICY "Authorized users can update transaction items" 
  ON public.transaction_items 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND 
    transaction_id IN (
      SELECT t.id 
      FROM public.transactions t
      JOIN public.user_profiles up ON (up.user_id = auth.uid())
      WHERE up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = t.location_id 
        OR up.role = 'owner'
      )
    )
  );

CREATE POLICY "Authorized users can delete transaction items" 
  ON public.transaction_items 
  FOR DELETE 
  USING (
    auth.uid() IS NOT NULL AND 
    transaction_id IN (
      SELECT t.id 
      FROM public.transactions t
      JOIN public.user_profiles up ON (up.user_id = auth.uid())
      WHERE up.is_active = true
      AND up.role IN ('owner', 'manager')
      AND (
        up.location_id = t.location_id 
        OR up.role = 'owner'
      )
    )
  );
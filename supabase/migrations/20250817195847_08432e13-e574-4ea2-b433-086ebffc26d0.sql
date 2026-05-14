
-- Create subscribers table to track subscription information
CREATE TABLE public.subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT,
  subscribed BOOLEAN NOT NULL DEFAULT false,
  subscription_tier TEXT,
  subscription_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create billing_history table for invoice records
CREATE TABLE public.billing_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  invoice_id TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL, -- Amount in cents
  currency TEXT NOT NULL DEFAULT 'inr',
  status TEXT NOT NULL,
  billing_period_start DATE NOT NULL,
  billing_period_end DATE NOT NULL,
  payment_method TEXT,
  invoice_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create subscription_plans table
CREATE TABLE public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price INTEGER NOT NULL, -- Price in cents
  currency TEXT NOT NULL DEFAULT 'inr',
  interval TEXT NOT NULL DEFAULT 'month',
  stripe_price_id TEXT UNIQUE,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

-- RLS Policies for subscribers
CREATE POLICY "Users can view their own subscription" ON public.subscribers
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update their own subscription" ON public.subscribers
FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Service can insert/update subscriptions" ON public.subscribers
FOR ALL USING (true);

-- RLS Policies for billing_history
CREATE POLICY "Users can view their own billing history" ON public.billing_history
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Service can insert billing records" ON public.billing_history
FOR INSERT WITH CHECK (true);

-- RLS Policies for subscription_plans
CREATE POLICY "Anyone can view active subscription plans" ON public.subscription_plans
FOR SELECT USING (is_active = true);

CREATE POLICY "Service can manage subscription plans" ON public.subscription_plans
FOR ALL USING (true);

-- Insert default subscription plans
INSERT INTO public.subscription_plans (name, price, features, stripe_price_id) VALUES
('Starter', 4999, '["Up to 5 vehicles", "8 users", "Basic compliance", "Standard support"]', null),
('Professional', 9999, '["Up to 20 vehicles", "25 users", "All compliance modules", "Advanced analytics", "Priority support", "Mobile app access"]', null),
('Enterprise', 19999, '["Up to 50 vehicles", "Custom integrations", "Dedicated support", "White-label option"]', null);

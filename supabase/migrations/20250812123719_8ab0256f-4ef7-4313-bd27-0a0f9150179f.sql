
-- Create compliance_documents table
CREATE TABLE public.compliance_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL,
    chemical TEXT NOT NULL,
    vehicle_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    expiry_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'valid',
    priority TEXT NOT NULL DEFAULT 'medium',
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.compliance_documents ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Authorized users can view compliance documents" 
ON public.compliance_documents FOR SELECT 
USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
);

CREATE POLICY "Authorized users can create compliance documents" 
ON public.compliance_documents FOR INSERT 
WITH CHECK (
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
);

CREATE POLICY "Authorized users can update compliance documents" 
ON public.compliance_documents FOR UPDATE 
USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
);

CREATE POLICY "Managers and owners can delete compliance documents" 
ON public.compliance_documents FOR DELETE 
USING (
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
    )
);

-- Create storage bucket for compliance documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('compliance-documents', 'compliance-documents', false);

-- Create storage policies for compliance documents
CREATE POLICY "Authorized users can view compliance documents in storage" 
ON storage.objects FOR SELECT 
USING (
    bucket_id = 'compliance-documents' AND 
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
);

CREATE POLICY "Authorized users can upload compliance documents to storage" 
ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'compliance-documents' AND 
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
);

CREATE POLICY "Authorized users can update compliance documents in storage" 
ON storage.objects FOR UPDATE 
USING (
    bucket_id = 'compliance-documents' AND 
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role, 'technician'::user_role])
    )
);

CREATE POLICY "Managers and owners can delete compliance documents from storage" 
ON storage.objects FOR DELETE 
USING (
    bucket_id = 'compliance-documents' AND 
    auth.uid() IS NOT NULL AND 
    EXISTS (
        SELECT 1 FROM user_profiles up 
        WHERE up.user_id = auth.uid() 
        AND up.is_active = true 
        AND up.role = ANY(ARRAY['owner'::user_role, 'manager'::user_role])
    )
);

-- Function to calculate document status based on expiry date
CREATE OR REPLACE FUNCTION public.calculate_document_status(expiry_date DATE)
RETURNS TEXT AS $$
BEGIN
    IF expiry_date < CURRENT_DATE THEN
        RETURN 'expired';
    ELSIF expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN
        RETURN 'expiring_soon';
    ELSE
        RETURN 'valid';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate document priority based on status
CREATE OR REPLACE FUNCTION public.calculate_document_priority(expiry_date DATE)
RETURNS TEXT AS $$
BEGIN
    IF expiry_date < CURRENT_DATE THEN
        RETURN 'high';
    ELSIF expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN
        RETURN 'high';
    ELSIF expiry_date <= CURRENT_DATE + INTERVAL '60 days' THEN
        RETURN 'medium';
    ELSE
        RETURN 'low';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update status and priority
CREATE OR REPLACE FUNCTION public.update_document_status_and_priority()
RETURNS TRIGGER AS $$
BEGIN
    NEW.status = calculate_document_status(NEW.expiry_date);
    NEW.priority = calculate_document_priority(NEW.expiry_date);
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_compliance_document_status
    BEFORE INSERT OR UPDATE ON public.compliance_documents
    FOR EACH ROW
    EXECUTE FUNCTION public.update_document_status_and_priority();

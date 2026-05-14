import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface ComplianceDocument {
  id: string;
  type: string;
  chemical: string;
  vehicle_id: string;
  file_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  expiry_date: string;
  status: string;
  priority: string;
  uploaded_by?: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLogPayload {
  action_type: string;
  entity_type: string;
  entity_id?: string;
  description: string;
  metadata?: Record<string, unknown>;
}
type AuditLogFn = (data: AuditLogPayload) => Promise<void>;

export const useComplianceDocuments = () => {
  const qc = useQueryClient();
  const { customAuth, userProfile } = useAuth();
  const customSession = customAuth.customSession;
  const token = customSession?.sessionToken;
  const { toast } = useToast();

  const queryKey = ['compliance-documents', token];

  const query = useQuery<ComplianceDocument[], Error>({
    queryKey,
    enabled: !!token,
    queryFn: async () => {
      const { data, error: fetchError } = await rpc('get_compliance_documents', {
        session_token: token!,
      });
      if (fetchError) throw new Error(fetchError.message);
      return (Array.isArray(data) ? data : []) as unknown as ComplianceDocument[];
    },
  });

  const documents = query.data || [];
  const loading = query.isLoading;
  const error = query.error?.message || null;

  const invalidate = () => qc.invalidateQueries({ queryKey });

  const checkUserPermissions = async () => {
    try {
      const profile = userProfile as { is_active?: boolean; role?: string } | null | undefined;
      if (!profile) return { canDelete: false, role: null, reason: 'Not authenticated' };
      const canDelete = !!profile.is_active && (profile.role === 'owner' || profile.role === 'manager');
      return { canDelete, role: profile.role ?? null, reason: canDelete ? 'Has permission' : `Role '${profile.role}' cannot delete documents` };
    } catch (err) {
      console.error('Error checking permissions:', err);
      return { canDelete: false, role: null, reason: 'Permission check failed' };
    }
  };

  const uploadMutation = useMutation({
    mutationFn: async ({
      documentData,
      auditLogFunction,
    }: {
      documentData: { type: string; chemical: string; vehicle: string; file: File; expiryDate: string };
      auditLogFunction?: AuditLogFn;
    }) => {
      const { type, chemical, vehicle, file, expiryDate } = documentData;
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${type}/${vehicle}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('compliance-documents')
        .upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data, error: dbError } = await rpc('create_compliance_document', {
        session_token: token,
        input_data: {
          type,
          chemical,
          vehicle_id: vehicle,
          file_name: file.name,
          file_path: filePath,
          file_size: file.size,
          mime_type: file.type,
          expiry_date: expiryDate,
        },
      });

      const insertedData = Array.isArray(data) ? data[0] : data;
      if (dbError) {
        await supabase.storage.from('compliance-documents').remove([filePath]);
        throw dbError;
      }

      if (auditLogFunction) {
        try {
          await auditLogFunction({
            action_type: 'Document Uploaded',
            entity_type: 'document',
            entity_id: insertedData.id,
            description: `${type} document uploaded for ${chemical} - Vehicle ${vehicle}`,
            metadata: { document_type: type, chemical, vehicle_id: vehicle, file_name: file.name, file_size: file.size },
          });
        } catch (auditError) {
          console.error('Failed to create audit log for upload:', auditError);
        }
      }
      return insertedData;
    },
    onSuccess: () => invalidate(),
  });

  const uploadDocument = async (
    documentData: { type: string; chemical: string; vehicle: string; file: File; expiryDate: string },
    auditLogFunction?: AuditLogFn
  ) => {
    try {
      const inserted = await uploadMutation.mutateAsync({ documentData, auditLogFunction });
      toast({ title: 'Success', description: 'Document uploaded successfully!' });
      return inserted;
    } catch (err) {
      console.error('Error uploading document:', err);
      toast({ variant: 'destructive', title: 'Error', description: err instanceof Error ? err.message : 'Failed to upload document' });
      throw err;
    }
  };

  const renewMutation = useMutation({
    mutationFn: async ({
      documentId,
      newExpiryDate,
      auditLogFunction,
    }: {
      documentId: string;
      newExpiryDate: string;
      auditLogFunction?: AuditLogFn;
    }) => {
      const docData = documents.find((d) => d.id === documentId) ?? null;
      const { data, error: updateError } = await rpc('update_compliance_document_expiry', {
        session_token: token,
        document_id: documentId,
        new_expiry_date: newExpiryDate,
      });
      const updatedData = Array.isArray(data) ? data[0] : data;
      if (updateError) throw updateError;

      if (auditLogFunction && docData) {
        try {
          await auditLogFunction({
            action_type: 'Document Renewed',
            entity_type: 'document',
            entity_id: documentId,
            description: `${docData.type} document renewed for ${docData.chemical} - Vehicle ${docData.vehicle_id}`,
            metadata: {
              document_type: docData.type,
              chemical: docData.chemical,
              vehicle_id: docData.vehicle_id,
              file_name: docData.file_name,
              new_expiry_date: newExpiryDate,
            },
          });
        } catch (auditError) {
          console.error('Failed to create audit log for renewal:', auditError);
        }
      }
      return updatedData;
    },
    onSuccess: () => invalidate(),
  });

  const renewDocument = async (documentId: string, newExpiryDate: string, auditLogFunction?: AuditLogFn) => {
    try {
      const updated = await renewMutation.mutateAsync({ documentId, newExpiryDate, auditLogFunction });
      toast({ title: 'Success', description: 'Document renewed successfully!' });
      return updated;
    } catch (err) {
      console.error('Error renewing document:', err);
      toast({ variant: 'destructive', title: 'Error', description: err instanceof Error ? err.message : 'Failed to renew document' });
      throw err;
    }
  };

  const downloadDocument = async (complianceDoc: ComplianceDocument, auditLogFunction?: AuditLogFn) => {
    try {
      // Use edge function to get a signed URL (custom auth — auth.uid() is null in storage RLS)
      const { data: signed, error: signErr } = await supabase.functions.invoke('get-document-url', {
        body: { session_token: token, file_path: complianceDoc.file_path, download: true },
      });
      if (signErr || !signed?.url) {
        throw new Error(signed?.error || signErr?.message || 'Failed to get download URL');
      }

      const res = await fetch(signed.url);
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const blob = await res.blob();

      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = complianceDoc.file_name;
      a.style.display = 'none';
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      if (auditLogFunction) {
        try {
          await auditLogFunction({
            action_type: 'Document Downloaded',
            entity_type: 'document',
            entity_id: complianceDoc.id,
            description: `${complianceDoc.type} document downloaded for ${complianceDoc.chemical} - Vehicle ${complianceDoc.vehicle_id}`,
            metadata: {
              document_type: complianceDoc.type,
              chemical: complianceDoc.chemical,
              vehicle_id: complianceDoc.vehicle_id,
              file_name: complianceDoc.file_name,
            },
          });
        } catch (auditError) {
          console.error('Failed to create audit log for download:', auditError);
        }
      }

      toast({ title: 'Success', description: 'Document downloaded successfully' });
    } catch (err) {
      console.error('Error downloading document:', err);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to download document' });
    }
  };

  const deleteMutation = useMutation({
    mutationFn: async ({
      documentId,
      complianceDoc,
      auditLogFunction,
    }: {
      documentId: string;
      complianceDoc: ComplianceDocument;
      auditLogFunction?: AuditLogFn;
    }) => {
      const { data: deletedOk, error: dbError } = await rpc('delete_compliance_document', {
        session_token: token,
        document_id: documentId,
      });
      if (dbError || deletedOk !== true) {
        const errMsg = dbError ? dbError.message : 'Deletion failed';
        throw new Error(`Database deletion failed: ${errMsg}`);
      }

      if (auditLogFunction) {
        try {
          await auditLogFunction({
            action_type: 'Document Deleted',
            entity_type: 'document',
            entity_id: documentId,
            description: `${complianceDoc.type} document deleted for ${complianceDoc.chemical} - Vehicle ${complianceDoc.vehicle_id}`,
            metadata: {
              document_type: complianceDoc.type,
              chemical: complianceDoc.chemical,
              vehicle_id: complianceDoc.vehicle_id,
              file_name: complianceDoc.file_name,
            },
          });
        } catch (auditError) {
          console.error('Failed to create audit log for deletion:', auditError);
        }
      }

      try {
        const { error: storageError } = await supabase.storage
          .from('compliance-documents')
          .remove([complianceDoc.file_path]);
        if (storageError) {
          console.warn('Failed to delete file from storage (db record deleted):', storageError);
        }
      } catch (storageErr) {
        console.warn('Storage deletion failed:', storageErr);
      }
      return complianceDoc;
    },
    onSuccess: () => invalidate(),
  });

  const deleteDocument = async (documentId: string, auditLogFunction?: AuditLogFn) => {
    try {
      const permissions = await checkUserPermissions();
      if (!permissions.canDelete) {
        const errorMessage = `Cannot delete document: ${permissions.reason}. Only owners, managers, and super admins can delete compliance documents.`;
        toast({ variant: 'destructive', title: 'Permission Denied', description: errorMessage });
        throw new Error(errorMessage);
      }

      const complianceDoc = documents.find((d) => d.id === documentId) ?? null;
      if (!complianceDoc) {
        await invalidate();
        toast({ title: 'Info', description: 'Document was already deleted' });
        return;
      }

      const deleted = await deleteMutation.mutateAsync({ documentId, complianceDoc, auditLogFunction });
      toast({ title: 'Success', description: `Document "${deleted.file_name}" has been permanently deleted` });
    } catch (err) {
      console.error('Error in deleteDocument:', err);
      if (!(err instanceof Error && err.message.includes('Cannot delete document'))) {
        await invalidate();
      }
      throw err;
    }
  };

  return {
    documents,
    loading,
    error,
    uploadDocument,
    renewDocument,
    downloadDocument,
    deleteDocument,
    refetch: () => query.refetch().then(() => undefined),
    checkUserPermissions,
  };
};

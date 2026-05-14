import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getErrorMessage } from '@/lib/errors';
import { toast } from 'sonner';

interface InvitationInput {
  email: string;
  name: string;
  role: string;
  invitedBy: string;
}

export const useEmailInvitation = () => {
  const mutation = useMutation({
    mutationFn: async ({ email, name, role, invitedBy }: InvitationInput) => {
      const { data, error } = await supabase.functions.invoke('send-user-invitation', {
        body: { email, name, role, invitedBy },
      });
      if (error) throw error;
      return data;
    },
  });

  const sendInvitationEmail = async (email: string, name: string, role: string, invitedBy: string) => {
    try {
      const data = await mutation.mutateAsync({ email, name, role, invitedBy });
      return { success: true, data };
    } catch (error: any) {
      const message = getErrorMessage(error);
      if (message.includes('Function not found')) {
        toast.error('Email service not configured. Please contact your administrator.');
      } else if (message.includes('RESEND_API_KEY')) {
        toast.error('Email service configuration incomplete. Please contact your administrator.');
      } else {
        toast.error('Failed to send invitation email. User created but no email sent.');
      }
      return { success: false, error };
    }
  };

  return { sendInvitationEmail };
};


import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Key, Mail, Phone, Shield, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';
import { useAuditLogs } from '@/hooks/useAuditLogs';

interface ConvertToCredentialModalProps {
  user: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ConvertToCredentialModal: React.FC<ConvertToCredentialModalProps> = ({
  user,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    userId: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const { userProfile, customAuth } = useAuth();
  const { createAuditLog } = useAuditLogs();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validation
      if (!formData.userId.trim()) {
        toast.error('User ID is required');
        return;
      }

      if (!formData.password || formData.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }

      console.log('Creating user credentials for existing user:', user);

      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('No active session. Please sign in again.');
        return;
      }

      // Create user credentials via secure RPC (server-side hashing)
      const { data: credentialResult, error: credentialError } = await rpc('create_user_credential', {
        session_token: sessionToken,
        input_data: {
          user_id: formData.userId.trim(),
          email: user.email,
          password: formData.password,
          name: user.name,
          phone: user.phone || null,
          role: user.role,
          permissions: user.permissions || {},
          is_active: user.is_active !== false,
          company_id: user.company_id || userProfile?.company_id,
          user_uuid: user.id,
        },
      });

      if (credentialError) {
        console.error('Error creating user credentials:', credentialError);
        const msg = credentialError.message || '';
        if (msg.toLowerCase().includes('duplicate')) {
          if (msg.includes('user_id')) {
            toast.error('User ID already exists. Please choose a different User ID.');
          } else if (msg.includes('email')) {
            toast.error('This user already has login credentials.');
          } else {
            toast.error('This credential already exists.');
          }
        } else {
          toast.error(`Failed to create credentials: ${msg}`);
        }
        return;
      }

      const inserted = Array.isArray(credentialResult) ? credentialResult[0] : credentialResult;
      console.log('User credentials created successfully:', inserted);

      // Create audit log
      try {
        await createAuditLog({
          action_type: 'CREATE',
          entity_type: 'user_credentials',
          entity_id: inserted?.id,
          description: `Created login credentials for user: ${user.name} (${user.email}) with User ID: ${formData.userId}`,
          metadata: {
            user_email: user.email,
            user_id: formData.userId,
            user_role: user.role,
            created_by: userProfile?.name || 'Unknown'
          }
        });
      } catch (auditError) {
        console.error('Failed to create audit log:', auditError);
        // Don't fail the credential creation if audit log fails
      }

      toast.success(`Login credentials created successfully! User can now login with User ID: ${formData.userId}`);
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error in handleSubmit:', error);
      toast.error(`Failed to create credentials: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Key className="w-5 h-5" />
            <span>Create Login Credentials</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* User Info Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>User Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center space-x-2 text-sm">
                <User className="w-3 h-3 text-gray-500" />
                <span>{user.name}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Mail className="w-3 h-3 text-gray-500" />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Shield className="w-3 h-3 text-gray-500" />
                <span>{user.role?.replace('_', ' ').toUpperCase()}</span>
              </div>
              {user.phone && (
                <div className="flex items-center space-x-2 text-sm">
                  <Phone className="w-3 h-3 text-gray-500" />
                  <span>{user.phone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Warning */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-800">
              This will create login credentials allowing this user to sign in with a User ID and password as an alternative to email login.
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">User ID *</Label>
              <Input
                id="userId"
                type="text"
                value={formData.userId}
                onChange={(e) => handleInputChange('userId', e.target.value)}
                placeholder="e.g., TECH001, MGR002"
                required
                className="w-full"
              />
              <p className="text-xs text-gray-500">
                Choose a unique identifier (e.g., TECH001, MGR002)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter password"
                required
                minLength={6}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password *</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                placeholder="Confirm password"
                required
                className="w-full"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !formData.userId.trim() || !formData.password || formData.password !== formData.confirmPassword}
                className="flex items-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <Key className="w-4 h-4" />
                    <span>Create Credentials</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

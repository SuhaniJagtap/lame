
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Key, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

export const InitialCredentialSetup: React.FC = () => {
  const [formData, setFormData] = useState({
    userId: 'OWN001',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { userProfile, customAuth } = useAuth();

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

      console.log('Creating initial owner credentials...');

      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('No active session. Please sign in again.');
        return;
      }

      const { data: credentialResult, error: credentialError } = await rpc('create_user_credential', {
        session_token: sessionToken,
        input_data: {
          user_id: formData.userId.trim(),
          email: userProfile?.email,
          password: formData.password,
          name: userProfile?.name,
          phone: userProfile?.phone || null,
          role: userProfile?.role,
          permissions: userProfile?.permissions || {},
          is_active: true,
          company_id: userProfile?.company_id,
          user_uuid: userProfile?.id,
        },
      });

      if (credentialError) {
        console.error('Error creating credentials:', credentialError);
        const msg = credentialError.message || '';
        if (msg.toLowerCase().includes('duplicate')) {
          if (msg.includes('user_id')) {
            toast.error('This User ID is already taken. Please choose a different one.');
          } else if (msg.includes('email')) {
            toast.error('Credentials already exist for this email.');
          } else {
            toast.error('These credentials already exist.');
          }
        } else {
          toast.error(`Failed to create credentials: ${msg}`);
        }
        return;
      }

      console.log('Owner credentials created successfully:', credentialResult);
      toast.success(`Initial owner credentials created successfully! You can now login with User ID: ${formData.userId}`);
      setSuccess(true);
    } catch (error: any) {
      console.error('Error in handleSubmit:', error);
      toast.error(`Failed to create credentials: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Card className="max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-6 h-6 text-green-600" />
          </div>
          <CardTitle className="text-green-900">Credentials Created Successfully!</CardTitle>
          <CardDescription>
            Your initial owner credentials have been set up. You can now use credential-based login.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-sm text-green-800">
              <strong>User ID:</strong> {formData.userId}
            </p>
            <p className="text-sm text-green-800 mt-2">
              Save these credentials securely. You can now sign out and use credential-based login.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Key className="w-5 h-5" />
          <span>Set Up Initial Owner Credentials</span>
        </CardTitle>
        <CardDescription>
          Create your User ID and password for credential-based login
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Current User Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <User className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-900">Current User</span>
          </div>
          <div className="space-y-1 text-sm text-blue-800">
            <p><strong>Name:</strong> {userProfile?.name}</p>
            <p><strong>Email:</strong> {userProfile?.email}</p>
            <p><strong>Role:</strong> {userProfile?.role?.toUpperCase()}</p>
          </div>
        </div>

        {/* Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-amber-800">
            This will create credentials that allow you to login using User ID and password instead of email.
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
              placeholder="e.g., OWN001"
              required
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              This will be your unique identifier for logging in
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

          <Button
            type="submit"
            disabled={loading || !formData.userId.trim() || !formData.password || formData.password !== formData.confirmPassword}
            className="w-full flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Creating Credentials...</span>
              </>
            ) : (
              <>
                <Key className="w-4 h-4" />
                <span>Create Initial Credentials</span>
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

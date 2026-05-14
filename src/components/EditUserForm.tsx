
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Phone, Mail, Shield, MapPin, Eye, EyeOff, Key } from 'lucide-react';
import { toast } from 'sonner';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface EditUserFormProps {
  user: any;
  onSuccess: () => void;
  onCancel: () => void;
}

export const EditUserForm: React.FC<EditUserFormProps> = ({ user, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    role: user.role || 'technician',
    is_active: user.is_active !== undefined ? user.is_active : true,
    user_id: user.credential_user_id || '', // Use the credential user_id fetched from UserManagement
    password: '' // Add password field
  });
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const { userProfile, customAuth } = useAuth();

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const sessionToken = customAuth.customSession?.sessionToken;
        if (!sessionToken) return;
        const { data, error } = await rpc('get_user_locations', { session_token: sessionToken });
        if (error) throw error;
        const sorted = ((data ?? []) as Array<{ name: string }>)
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name));
        setLocations(sorted as never[]);
      } catch (error) {
        console.error('Error fetching locations:', error);
      }
    };

    fetchLocations();
  }, [customAuth.customSession?.sessionToken]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('Updating user with data:', formData);

      if (!customAuth?.customSession?.sessionToken) {
        toast.error('Authentication required. Please log in again.');
        return;
      }

      // Check if user has credentials to update
      if (!user.credential_user_id) {
        toast.error('This user does not have login credentials to update.');
        setLoading(false);
        return;
      }

      // Prepare credential update data
      const credentialUpdateData: any = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
        is_active: formData.is_active
      };

      // Add user_id if it changed
      if (formData.user_id && formData.user_id !== user.credential_user_id) {
        credentialUpdateData.user_id = formData.user_id;
      }

      // Add password if provided
      if (formData.password && formData.password.trim() !== '') {
        credentialUpdateData.password = formData.password;
      }

      console.log('Updating credentials for user:', user.credential_user_id);

      // Use the new update_user_credential RPC
      const { data: credentialData, error: credentialError } = await rpc('update_user_credential', {
        session_token: customAuth.customSession.sessionToken,
        old_user_id: user.credential_user_id,
        input_data: credentialUpdateData as Parameters<typeof rpc<'update_user_credential'>>[1]['input_data']
      });

      if (credentialError) {
        console.error('Error updating user credentials:', credentialError);
        
        if (credentialError.message.includes('User ID already exists')) {
          toast.error('User ID already exists. Please choose a different User ID.');
        } else {
          toast.error(`Failed to update user: ${credentialError.message}`);
        }
        return;
      }

      const updatedUser = Array.isArray(credentialData) ? credentialData[0] : credentialData;
      console.log('User updated successfully:', updatedUser);

      // Show appropriate success message
      if (formData.user_id && formData.user_id !== user.credential_user_id) {
        toast.success(`User updated! New User ID: ${formData.user_id}. Old sessions have been invalidated.`);
      } else if (formData.password) {
        toast.success('User updated! Password changed successfully. User sessions have been invalidated.');
      } else {
        toast.success('User updated successfully!');
      }

      onSuccess();
    } catch (error: any) {
      console.error('Error in handleSubmit:', error);
      toast.error(`Failed to update user: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const roleOptions = [
    { value: 'owner', label: 'Owner' },
    { value: 'manager', label: 'Manager' },
    { value: 'fleet_manager', label: 'Fleet Manager' },
    { value: 'compliance_officer', label: 'Compliance Officer' },
    { value: 'technician', label: 'Technician' },
    { value: 'driver', label: 'Driver' }
  ];

  const canEditRole = userProfile?.role === 'owner' || userProfile?.role === 'manager';

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <User className="w-5 h-5" />
          <span>Edit User</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>Full Name *</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter full name"
                required
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center space-x-2">
                <Mail className="w-4 h-4" />
                <span>Email Address</span>
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
                className="w-full"
              />
              <p className="text-xs text-gray-500">
                Leave empty to keep current email
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center space-x-2">
                <Phone className="w-4 h-4" />
                <span>Phone Number</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Enter phone number"
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user_id" className="flex items-center space-x-2">
                <Key className="w-4 h-4" />
                <span>User ID</span>
              </Label>
              <Input
                id="user_id"
                type="text"
                value={formData.user_id}
                onChange={(e) => handleInputChange('user_id', e.target.value)}
                placeholder="Enter user ID"
                className="w-full"
              />
              <p className="text-xs text-gray-500">
                {user.credential_user_id ? 
                  'Current User ID for login credentials' : 
                  'No login credentials exist yet'
                }
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="flex items-center space-x-2">
                <Key className="w-4 h-4" />
                <span>New Password</span>
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Enter new password"
                  className="w-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Leave empty to keep current password
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role" className="flex items-center space-x-2">
                <Shield className="w-4 h-4" />
                <span>Role *</span>
              </Label>
              <Select
                value={formData.role}
                onValueChange={(value) => handleInputChange('role', value)}
                disabled={!canEditRole}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!canEditRole && (
                <p className="text-sm text-gray-500">
                  You don't have permission to change user roles
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status" className="flex items-center space-x-2">
                <Shield className="w-4 h-4" />
                <span>Status</span>
              </Label>
              <Select
                value={formData.is_active ? 'active' : 'inactive'}
                onValueChange={(value) => handleInputChange('is_active', value === 'active')}
                disabled={!canEditRole}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update User</span>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};


import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Phone, Mail, Shield, Key } from 'lucide-react';
import { toast } from 'sonner';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface EditCredentialFormProps {
  credential: any;
  onSuccess: () => void;
  onCancel: () => void;
}

export const EditCredentialForm: React.FC<EditCredentialFormProps> = ({ credential, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    name: credential.name || '',
    email: credential.email || '',
    phone: credential.phone || '',
    role: credential.role || 'technician',
    is_active: credential.is_active !== undefined ? credential.is_active : true,
    user_id: credential.user_id || '',
    password: '' // New password field (optional)
  });
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState([]);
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
      console.log('Updating credential with data:', formData);

      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('Authentication required');
        return;
      }

      const updateData: {
        name: string;
        phone: string;
        role: string;
        is_active: boolean;
        password?: string;
      } = {
        name: formData.name,
        phone: formData.phone,
        role: formData.role,
        is_active: formData.is_active,
      };

      if (formData.password.trim()) {
        updateData.password = formData.password;
      }

      const { error } = await rpc('update_user_credential', {
        session_token: sessionToken,
        old_user_id: credential.user_id,
        input_data: updateData as Parameters<typeof rpc<'update_user_credential'>>[1]['input_data']
      });

      if (error) {
        console.error('Error updating credential:', error);
        throw error;
      }

      console.log('Credential updated successfully');
      toast.success('User credential updated successfully!');
      onSuccess();
    } catch (error: unknown) {
      console.error('Error in handleSubmit:', error);
      const msg = error instanceof Error ? error.message : 'Unknown error';
      toast.error(`Failed to update user credential: ${msg}`);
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
          <Key className="w-5 h-5" />
          <span>Edit User Credential</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="user_id" className="flex items-center space-x-2">
                <Key className="w-4 h-4" />
                <span>User ID *</span>
              </Label>
              <Input
                id="user_id"
                type="text"
                value={formData.user_id}
                disabled
                className="w-full bg-gray-100 cursor-not-allowed"
                title="User ID cannot be changed"
              />
            </div>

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
                <span>Email Address *</span>
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                disabled
                className="w-full bg-gray-100 cursor-not-allowed"
                title="Email cannot be changed"
              />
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
              <Label htmlFor="password" className="flex items-center space-x-2">
                <Key className="w-4 h-4" />
                <span>New Password</span>
              </Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter new password (leave empty to keep current)"
                className="w-full"
              />
              <p className="text-sm text-gray-500">
                Leave empty to keep the current password
              </p>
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
                <span>Update Credential</span>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

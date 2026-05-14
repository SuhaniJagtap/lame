
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, EyeOff } from 'lucide-react';
import { useUserManagement, CreateUserData } from '@/hooks/useUserManagement';

interface AddUserFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const AddUserForm: React.FC<AddUserFormProps> = ({ onSuccess, onCancel }) => {
  const [formData, setFormData] = useState<CreateUserData>({
    name: '',
    email: '',
    phone: '',
    role: 'technician',
    permissions: {},
    userId: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  const { createUser, loading } = useUserManagement();

  // Updated roles to match signup page
  const rolePermissions = {
    'owner': ['Dashboard', 'Fleet', 'Compliance', 'Analytics', 'CRM', 'Inventory', 'Users', 'Billing', 'Checklists'],
    'manager': ['Dashboard', 'Fleet', 'Analytics', 'Inventory', 'Users', 'Checklists'],
    'fleet_manager': ['Dashboard', 'Fleet', 'Compliance', 'Analytics', 'Checklists'],
    'compliance_officer': ['Dashboard', 'Fleet', 'Compliance', 'Analytics', 'Checklists'],
    'technician': ['Dashboard', 'Fleet', 'Checklists'],
    'driver': ['Dashboard', 'Fleet', 'Checklists']
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.email.trim() || !formData.userId.trim() || !formData.password.trim()) {
      return;
    }

    console.log('Submitting form with data:', formData);
    const result = await createUser(formData);
    if (result.success) {
      onSuccess();
    }
  };

  const handleRoleChange = (role: 'owner' | 'manager' | 'fleet_manager' | 'compliance_officer' | 'technician' | 'driver') => {
    const defaultPermissions = rolePermissions[role].reduce((acc, permission) => {
      acc[permission] = true;
      return acc;
    }, {} as Record<string, boolean>);

    setFormData(prev => ({
      ...prev,
      role,
      permissions: defaultPermissions
    }));
  };

  const handlePermissionChange = (permission: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permission]: checked
      }
    }));
  };

  const allPermissions = ['Dashboard', 'Fleet', 'Compliance', 'Analytics', 'CRM', 'Inventory', 'Users', 'Billing', 'Checklists'];
  const selectedRolePermissions = rolePermissions[formData.role] || [];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Full Name *</Label>
          <Input
            id="name"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter full name"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="email">Email Address *</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            placeholder="Enter email address"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="userId">User ID *</Label>
          <Input
            id="userId"
            type="text"
            value={formData.userId}
            onChange={(e) => setFormData(prev => ({ ...prev, userId: e.target.value }))}
            placeholder="Enter unique user ID"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password *</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              placeholder="Enter password"
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
            placeholder="Enter phone number"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="role">Role *</Label>
          <Select value={formData.role} onValueChange={handleRoleChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="technician">Technician</SelectItem>
              <SelectItem value="driver">Driver</SelectItem>
              <SelectItem value="fleet_manager">Fleet Manager</SelectItem>
              <SelectItem value="compliance_officer">Compliance Officer</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="owner">Owner</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <Label>Permissions</Label>
        <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto border rounded-md p-3">
          {allPermissions.map((permission) => {
            const isDefaultForRole = selectedRolePermissions.includes(permission);
            const isChecked = formData.permissions?.[permission] ?? isDefaultForRole;
            
            return (
              <div key={permission} className="flex items-center space-x-2">
                <Checkbox
                  id={`permission-${permission}`}
                  checked={isChecked}
                  onCheckedChange={(checked) => handlePermissionChange(permission, !!checked)}
                />
                <Label 
                  htmlFor={`permission-${permission}`} 
                  className={`text-sm ${isDefaultForRole ? 'font-medium' : ''}`}
                >
                  {permission}
                </Label>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-gray-500">
          Default permissions are automatically selected based on the role
        </p>
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={loading || !formData.name.trim() || !formData.email.trim() || !formData.userId.trim() || !formData.password.trim()}
        >
          {loading ? 'Creating User...' : 'Create User'}
        </Button>
      </div>
    </form>
  );
};

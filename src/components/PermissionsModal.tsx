import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Save, X, Key, Database } from 'lucide-react';
import { toast } from 'sonner';
import { rpc } from '@/lib/rpc';
import { useAuth } from '@/contexts/AuthContext';

interface PermissionsModalProps {
  user: any;
  onClose: () => void;
  onUpdate: () => void;
}

export const PermissionsModal: React.FC<PermissionsModalProps> = ({
  user,
  onClose,
  onUpdate
}) => {
  const [permissions, setPermissions] = useState({
    can_view_reports: false,
    can_manage_users: false,
    can_manage_vehicles: false,
    can_manage_drivers: false,
    can_view_compliance: false,
    can_manage_compliance: false,
    can_view_maintenance: false,
    can_manage_maintenance: false,
    can_view_billing: false,
    can_manage_billing: false,
    can_view_crm: false,
    can_manage_crm: false,
    can_view_inventory: false,
    can_manage_inventory: false,
  });
  const [loading, setLoading] = useState(false);
  const { userProfile, customAuth } = useAuth();
  
  // Determine if user is from credential system or profile system
  const isCredentialUser = user?.source === 'credential';

  // Initialize permissions when user changes
  useEffect(() => {
    if (user?.permissions) {
      console.log('Initializing permissions for user:', user.name, user.permissions);
      setPermissions({
        can_view_reports: user.permissions.can_view_reports || false,
        can_manage_users: user.permissions.can_manage_users || false,
        can_manage_vehicles: user.permissions.can_manage_vehicles || false,
        can_manage_drivers: user.permissions.can_manage_drivers || false,
        can_view_compliance: user.permissions.can_view_compliance || false,
        can_manage_compliance: user.permissions.can_manage_compliance || false,
        can_view_maintenance: user.permissions.can_view_maintenance || false,
        can_manage_maintenance: user.permissions.can_manage_maintenance || false,
        can_view_billing: user.permissions.can_view_billing || false,
        can_manage_billing: user.permissions.can_manage_billing || false,
        can_view_crm: user.permissions.can_view_crm || false,
        can_manage_crm: user.permissions.can_manage_crm || false,
        can_view_inventory: user.permissions.can_view_inventory || false,
        can_manage_inventory: user.permissions.can_manage_inventory || false,
      });
    } else {
      // Reset to default permissions if user has no permissions
      setPermissions({
        can_view_reports: false,
        can_manage_users: false,
        can_manage_vehicles: false,
        can_manage_drivers: false,
        can_view_compliance: false,
        can_manage_compliance: false,
        can_view_maintenance: false,
        can_manage_maintenance: false,
        can_view_billing: false,
        can_manage_billing: false,
        can_view_crm: false,
        can_manage_crm: false,
        can_view_inventory: false,
        can_manage_inventory: false,
      });
    }
  }, [user]);

  const handlePermissionChange = (permission: string, value: boolean) => {
    console.log('Changing permission:', permission, 'to:', value);
    setPermissions(prev => ({
      ...prev,
      [permission]: value
    }));
  };

  const handleSave = async () => {
    if (!user?.id) {
      toast.error('No user selected');
      return;
    }

    try {
      setLoading(true);
      console.log('Saving permissions for user:', user.name, 'Type:', isCredentialUser ? 'credential' : 'profile');

      const sessionToken = customAuth.customSession?.sessionToken;
      if (!sessionToken) {
        toast.error('Authentication required. Please log in again.');
        return;
      }

      const { error: updateError } = await rpc('update_user_permissions', {
        session_token: sessionToken,
        target_user_id: user.id,
        new_permissions: permissions as Parameters<typeof rpc<'update_user_permissions'>>[1]['new_permissions'],
      });

      if (updateError) {
        console.error('Error updating permissions:', updateError);
        if (updateError.message.includes('row-level security')) {
          toast.error("You do not have permission to update this user's permissions. Contact your administrator.");
        } else if (updateError.message.includes('permission denied')) {
          toast.error('Permission denied. You may not have the required role to perform this action.');
        } else {
          toast.error(`Failed to update permissions: ${updateError.message}`);
        }
        return;
      }

      toast.success(`Permissions updated successfully for ${user.name}!`);
      onUpdate();
      onClose();
    } catch (error: unknown) {
      console.error('Unexpected error in handleSave:', error);
      const msg = error instanceof Error ? error.message : 'Unknown error';
      toast.error(`An unexpected error occurred: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const permissionGroups = [
    {
      title: 'Reports & Analytics',
      permissions: [
        { key: 'can_view_reports', label: 'View Reports', description: 'Can view system reports and analytics' }
      ]
    },
    {
      title: 'User Management',
      permissions: [
        { key: 'can_manage_users', label: 'Manage Users', description: 'Can create, edit, and manage user accounts' }
      ]
    },
    {
      title: 'Fleet Management',
      permissions: [
        { key: 'can_manage_vehicles', label: 'Manage Vehicles', description: 'Can add, edit, and manage vehicles' },
        { key: 'can_manage_drivers', label: 'Manage Drivers', description: 'Can add, edit, and manage drivers' }
      ]
    },
    {
      title: 'CRM',
      permissions: [
        { key: 'can_view_crm', label: 'View CRM', description: 'Can view customer relationships and data' },
        { key: 'can_manage_crm', label: 'Manage CRM', description: 'Can create and manage customers, orders, and support tickets' }
      ]
    },
    {
      title: 'Inventory',
      permissions: [
        { key: 'can_view_inventory', label: 'View Inventory', description: 'Can view chemical inventory and dispatch logs' },
        { key: 'can_manage_inventory', label: 'Manage Inventory', description: 'Can create, edit, and manage inventory items and dispatch' }
      ]
    },
    {
      title: 'Compliance',
      permissions: [
        { key: 'can_view_compliance', label: 'View Compliance', description: 'Can view compliance documents and reports' },
        { key: 'can_manage_compliance', label: 'Manage Compliance', description: 'Can upload and manage compliance documents' }
      ]
    },
    {
      title: 'Maintenance',
      permissions: [
        { key: 'can_view_maintenance', label: 'View Maintenance', description: 'Can view maintenance records and schedules' },
        { key: 'can_manage_maintenance', label: 'Manage Maintenance', description: 'Can schedule and manage maintenance tasks' }
      ]
    },
    {
      title: 'Billing',
      permissions: [
        { key: 'can_view_billing', label: 'View Billing', description: 'Can view billing information and invoices' },
        { key: 'can_manage_billing', label: 'Manage Billing', description: 'Can manage billing settings and payments' }
      ]
    }
  ];

  const canEditPermissions = userProfile?.role === 'owner' || userProfile?.role === 'manager';

  if (!canEditPermissions) {
    return (
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Shield className="w-5 h-5" />
              <span>User Permissions</span>
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-8">
            <Shield className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
            <p className="text-gray-600">You don't have permission to manage user permissions.</p>
            <Button onClick={onClose} className="mt-4">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Shield className="w-5 h-5" />
            <span>Manage Permissions for {user?.name}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className={`border rounded-lg p-4 ${isCredentialUser ? 'bg-purple-50 border-purple-200' : 'bg-blue-50 border-blue-200'}`}>
            <div className="flex items-center space-x-2">
              {isCredentialUser ? (
                <>
                  <Key className="w-5 h-5 text-purple-600" />
                  <Database className="w-4 h-4 text-purple-600" />
                </>
              ) : (
                <Shield className="w-5 h-5 text-blue-600" />
              )}
              <div>
                <h4 className={`font-medium ${isCredentialUser ? 'text-purple-900' : 'text-blue-900'}`}>
                  Permission Management {isCredentialUser && '(Credential User)'}
                </h4>
                <p className={`text-sm ${isCredentialUser ? 'text-purple-700' : 'text-blue-700'}`}>
                  Configure what this user can access and manage in the system.
                  {isCredentialUser && ' This user authenticates via the credential login system.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {permissionGroups.map((group) => (
              <Card key={group.title}>
                <CardHeader>
                  <CardTitle className="text-lg">{group.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {group.permissions.map((permission) => (
                    <div key={permission.key} className="flex items-center justify-between space-x-3">
                      <div className="flex-1">
                        <Label htmlFor={permission.key} className="font-medium">
                          {permission.label}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1">
                          {permission.description}
                        </p>
                      </div>
                      <Switch
                        id={permission.key}
                        checked={permissions[permission.key as keyof typeof permissions]}
                        onCheckedChange={(checked) => handlePermissionChange(permission.key, checked)}
                        disabled={loading}
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="flex items-center space-x-2"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
              className="flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Permissions</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

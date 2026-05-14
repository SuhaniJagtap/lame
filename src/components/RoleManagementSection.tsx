
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Shield, Users, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type UserRole = 'owner' | 'manager' | 'fleet_manager' | 'compliance_officer' | 'technician' | 'driver';

interface RoleManagementSectionProps {
  targetUserId?: string;
  targetUserRole?: string;
  onRoleUpdated?: () => void;
}

const ROLE_OPTIONS = [
  { value: 'owner' as const, label: 'Owner', description: 'Full system access' },
  { value: 'manager' as const, label: 'Manager', description: 'Manage teams and operations' },
  { value: 'fleet_manager' as const, label: 'Fleet Manager', description: 'Manage vehicles and drivers' },
  { value: 'compliance_officer' as const, label: 'Compliance Officer', description: 'Handle compliance matters' },
  { value: 'technician' as const, label: 'Technician', description: 'Technical maintenance tasks' },
  { value: 'driver' as const, label: 'Driver', description: 'Basic driver access' }
];

export const RoleManagementSection: React.FC<RoleManagementSectionProps> = ({
  targetUserId,
  targetUserRole,
  onRoleUpdated
}) => {
  const { userProfile } = useAuth();
  const { hasRole, hasAnyRole, hasPermission } = usePermissions();
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>(targetUserRole as UserRole || '');
  const [loading, setLoading] = useState(false);

  // Enhanced permission checking - check for can_manage_users permission OR high-level roles
  const canManageRoles = hasPermission('can_manage_users') || 
                         hasAnyRole(['owner', 'manager']) ||
                         userProfile?.role === 'super_admin' ||
                         userProfile?.role === 'system_admin';
  
  // Prevent owners from changing their own role to prevent lockout
  const isOwnProfile = !targetUserId || targetUserId === userProfile?.user_id;
  const isOwnerChangingOwnRole = isOwnProfile && (hasRole('owner') || userProfile?.role === 'owner');

  console.log('Role Management Debug:', {
    userProfile: userProfile,
    currentUserRole: userProfile?.role,
    hasManageUsersPermission: hasPermission('can_manage_users'),
    hasOwnerRole: hasRole('owner'),
    hasManagerRole: hasRole('manager'),
    canManageRoles,
    isOwnProfile,
    isOwnerChangingOwnRole
  });

  if (!canManageRoles) {
    return (
      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="pt-6">
          <div className="flex items-center space-x-2 text-orange-700">
            <AlertTriangle className="w-5 h-5" />
            <div>
              <span>You don't have permission to manage user roles.</span>
              <p className="text-sm text-orange-600 mt-1">
                Current role: {userProfile?.role || 'Unknown'} | 
                Has manage_users permission: {hasPermission('can_manage_users') ? 'Yes' : 'No'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleRoleChange = async () => {
    if (!selectedRole) {
      toast.error('Please select a role');
      return;
    }

    if (isOwnerChangingOwnRole && selectedRole !== 'owner') {
      toast.error('Owners cannot change their own role to prevent system lockout');
      return;
    }

    setLoading(true);
    try {
      // Get session token from localStorage
      const sessionData = localStorage.getItem('custom_session');
      if (!sessionData) {
        throw new Error('No active session found');
      }
      const session = JSON.parse(sessionData);

      const userId = targetUserId || userProfile?.user_id;
      
      // Use secure RPC to assign role
      const { data, error } = await supabase.rpc('assign_user_role', {
        session_token: session.sessionToken,
        target_user_id: userId,
        new_role: selectedRole
      });

      if (error) throw error;

      console.log('Role assigned successfully:', data);
      toast.success(`Role updated to ${selectedRole} successfully!`);
      onRoleUpdated?.();
    } catch (error: any) {
      console.error('Error updating role:', error);
      toast.error(`Failed to update role: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Shield className="w-5 h-5" />
          <span>Role Management</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isOwnerChangingOwnRole && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-amber-700">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm">
                As an owner, you cannot change your own role to prevent system lockout.
              </span>
            </div>
          </div>
        )}
        
        <div className="space-y-2">
          <Label>Current Role: {targetUserRole || userProfile?.role}</Label>
          <Select 
            value={selectedRole} 
            onValueChange={(value: UserRole) => setSelectedRole(value)}
            disabled={isOwnerChangingOwnRole}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a role" />
            </SelectTrigger>
            <SelectContent>
              {ROLE_OPTIONS.map((role) => (
                <SelectItem key={role.value} value={role.value}>
                  <div>
                    <div className="font-medium">{role.label}</div>
                    <div className="text-sm text-gray-500">{role.description}</div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={handleRoleChange}
          disabled={loading || isOwnerChangingOwnRole || selectedRole === targetUserRole}
          className="flex items-center space-x-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Updating Role...</span>
            </>
          ) : (
            <>
              <Users className="w-4 h-4" />
              <span>Update Role</span>
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Shield, User, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Record<string, boolean>;
  is_active: boolean;
}

interface UserPermissionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AVAILABLE_PERMISSIONS = [
  'can_view_reports',
  'can_manage_users',
  'can_manage_vehicles',
  'can_manage_drivers',
  'can_view_compliance',
  'can_manage_compliance',
  'can_view_maintenance',
  'can_manage_maintenance',
  'can_view_billing',
  'can_manage_billing',
  'can_view_crm',
  'can_manage_crm',
  'can_view_inventory',
  'can_manage_inventory'
];

export const UserPermissionsModal = ({ open, onOpenChange }: UserPermissionsModalProps) => {
  const { customAuth } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (open) {
      loadUsers();
    }
  }, [open]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('No active session found');
        return;
      }

      const { data, error } = await supabase.rpc('get_user_profiles', {
        session_token: customAuth.customSession.sessionToken
      });

      if (error) throw error;
      
      const formattedUsers = (data || []).map(user => ({
        ...user,
        permissions: (user.permissions as Record<string, boolean>) || {}
      }));
      setUsers(formattedUsers);
    } catch (error: any) {
      console.error('Error loading users:', error);
      toast.error(error.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionToggle = (permission: string, value: boolean) => {
    if (!selectedUser) return;
    
    setSelectedUser({
      ...selectedUser,
      permissions: {
        ...selectedUser.permissions,
        [permission]: value
      }
    });
  };

  const handleSavePermissions = async () => {
    if (!selectedUser) return;
    
    setSaving(true);
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('No active session found');
        return;
      }

      const { error } = await supabase.rpc('update_user_permissions', {
        session_token: customAuth.customSession.sessionToken,
        target_user_id: selectedUser.id,
        new_permissions: selectedUser.permissions
      });

      if (error) throw error;
      
      toast.success('Permissions updated successfully');
      await loadUsers();
      setSelectedUser(null);
    } catch (error: any) {
      console.error('Error updating permissions:', error);
      toast.error(error.message || 'Failed to update permissions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            User Permissions Management
          </DialogTitle>
          <DialogDescription>
            Review and modify user permissions. Total users: {users.length}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          {/* Users List */}
          <div>
            <h3 className="font-semibold mb-3">Users</h3>
            <ScrollArea className="h-[400px] border rounded-md p-2">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">Loading users...</div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No users found</div>
              ) : (
                <div className="space-y-2">
                  {users.map((user) => (
                    <div
                      key={user.id}
                      onClick={() => setSelectedUser(user)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        selectedUser?.id === user.id
                          ? 'bg-primary/10 border border-primary'
                          : 'bg-secondary hover:bg-secondary/80'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          <div>
                            <div className="font-medium">{user.name}</div>
                            <div className="text-xs text-muted-foreground">{user.email}</div>
                          </div>
                        </div>
                        <Badge variant={user.is_active ? 'default' : 'secondary'}>
                          {user.role}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Permissions Editor */}
          <div>
            <h3 className="font-semibold mb-3">Permissions</h3>
            <ScrollArea className="h-[400px] border rounded-md p-4">
              {selectedUser ? (
                <div className="space-y-4">
                  <div className="pb-3 border-b">
                    <div className="font-medium">{selectedUser.name}</div>
                    <div className="text-sm text-muted-foreground">{selectedUser.email}</div>
                    <Badge className="mt-2">{selectedUser.role}</Badge>
                  </div>

                  {selectedUser.role === 'owner' || selectedUser.role === 'super_admin' ? (
                    <div className="text-center py-8 text-muted-foreground">
                      {selectedUser.role === 'owner' ? 'Owners' : 'Super admins'} have all permissions by default
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {AVAILABLE_PERMISSIONS.map((permission) => (
                        <div key={permission} className="flex items-center gap-3">
                          <Checkbox
                            id={permission}
                            checked={selectedUser.permissions?.[permission] || false}
                            onCheckedChange={(checked) => 
                              handlePermissionToggle(permission, checked as boolean)
                            }
                          />
                          <label
                            htmlFor={permission}
                            className="text-sm cursor-pointer flex-1"
                          >
                            {permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </label>
                        </div>
                      ))}
                      
                      <Button
                        onClick={handleSavePermissions}
                        disabled={saving}
                        className="w-full mt-4"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {saving ? 'Saving...' : 'Save Permissions'}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Select a user to manage permissions
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

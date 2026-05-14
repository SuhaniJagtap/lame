import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Plus, Edit, Eye, Search, MoreVertical, UserPlus, X, Phone, Mail, Shield, UserX, Trash2, Building2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useUserManagement } from '@/hooks/useUserManagement';
import { EditUserForm } from '@/components/EditUserForm';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { PaginationBar } from '@/components/ui/pagination-bar';

const USERS_PAGE_SIZE = 20;

interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  is_active: boolean;
  created_at: string;
  company_id?: string;
  company_name?: string;
  credential_user_id?: string;
  user_id?: string;
  source?: string;
}

const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'technician' as 'technician' | 'manager' | 'owner' | 'fleet_manager' | 'driver' | 'compliance_officer',
    password: '',
    userId: ''
  });

  const { customAuth } = useAuth();
  const { createUser, fetchUsers } = useUserManagement();

  useEffect(() => {
    loadUsers();
  }, [customAuth.customSession]);

  const loadUsers = async () => {
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('Authentication required');
        return;
      }

      const userData = await fetchUsers();
      setUsers(userData || []);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async () => {
    // Input validation with zod
    const schema = z.object({
      name: z.string().trim().min(2, 'Name is too short').max(100),
      userId: z.string().trim().min(3, 'User ID is too short').max(50),
      email: z.string().trim().email('Invalid email').max(255),
      phone: z.string().trim().optional(),
      role: z.enum(['technician','manager','owner','fleet_manager','driver','compliance_officer']),
      password: z.string().min(6, 'Password must be at least 6 characters')
    });

    const parsed = schema.safeParse(newUser);
    if (!parsed.success) {
      const first = parsed.error.errors[0];
      toast.error(first.message);
      return;
    }

    try {
      const result = await createUser({
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone || '',
        role: newUser.role,
        password: newUser.password,
        userId: newUser.userId
      });

      if (result.success) {
        toast.success('User created successfully');
        setIsCreateModalOpen(false);
        setNewUser({
          name: '',
          email: '',
          phone: '',
          role: 'technician' as 'technician' | 'manager' | 'owner' | 'fleet_manager' | 'driver' | 'compliance_officer',
          password: '',
          userId: ''
        });
        await loadUsers();
      }
    } catch (error) {
      console.error('Error creating user:', error);
      toast.error('Failed to create user');
    }
  };

  const handleDeactivateUser = async () => {
    if (!selectedUser || !customAuth.customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    try {
      // Optimistically update UI
      setUsers(prev => prev.map(u => (u.id === selectedUser.id ? { ...u, is_active: false } : u)));

      const token = customAuth.customSession.sessionToken;
      const identifiers = [
        selectedUser.credential_user_id,
        selectedUser.user_id,
        selectedUser.email,
      ].filter(Boolean) as string[];

      // Try updating profile with the first identifier that actually matches
      let profileUpdated = false;
      let lastError: any = null;
      for (const ident of identifiers) {
        const { data, error } = await supabase.rpc('update_custom_profile', {
          user_identifier: ident,
          session_token: token,
          updates: { is_active: false },
        });
        if (error) {
          lastError = error;
          continue;
        }
        if (Array.isArray(data) && data.length > 0) {
          profileUpdated = true;
          break;
        }
      }

      // Deactivate within company context as well (try multiple identifiers just in case)
      let companyDeactivated = true;
      if (selectedUser.company_id) {
        const companyCalls = identifiers.map((ident) =>
          supabase.rpc('deactivate_company_user', {
            input_company_id: selectedUser.company_id as string,
            user_identifier: ident,
          })
        );
        const results = await Promise.all(companyCalls);
        const failed = results.find((r: any) => r?.error);
        if (failed?.error) {
          companyDeactivated = false;
          lastError = failed.error;
        }
      }

      if (!profileUpdated) {
        // Revert and notify
        await loadUsers();
        const msg = lastError?.message || 'No matching user identifier found for profile update';
        toast.error(`Failed to deactivate user: ${msg}`);
        return;
      }

      toast.success('User deactivated successfully');
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      await loadUsers();
    } catch (error) {
      console.error('Error deactivating user:', error);
      toast.error('Failed to deactivate user');
      await loadUsers();
    }
  };

  const handleViewUser = (user: User) => {
    setSelectedUser(user);
    setIsViewModalOpen(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = () => {
    setIsEditModalOpen(false);
    setSelectedUser(null);
    loadUsers();
    toast.success('User updated successfully');
  };

  const handleEditCancel = () => {
    setIsEditModalOpen(false);
    setSelectedUser(null);
  };

  // Define role hierarchy for sorting
  const roleHierarchy: Record<string, number> = {
    'super_admin': 1,
    'owner': 2,
    'manager': 3,
    'compliance_officer': 4,
    'fleet_manager': 5,
    'technician': 6,
    'driver': 7,
  };

  const filteredUsers = users
    .filter(user =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.company_name && user.company_name.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      // First: Active users before inactive users
      if (a.is_active !== b.is_active) {
        return a.is_active ? -1 : 1;
      }
      
      // Second: Sort by company name
      const companyA = a.company_name || 'Unassigned';
      const companyB = b.company_name || 'Unassigned';
      const companyComparison = companyA.localeCompare(companyB);
      if (companyComparison !== 0) {
        return companyComparison;
      }
      
      // Third: Sort by role hierarchy
      const roleA = roleHierarchy[a.role] || 999;
      const roleB = roleHierarchy[b.role] || 999;
      if (roleA !== roleB) {
        return roleA - roleB;
      }
      
      // Finally: Sort by name
      return a.name.localeCompare(b.name);
    });

  // Group users by company and status
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * USERS_PAGE_SIZE,
    currentPage * USERS_PAGE_SIZE,
  );

  // Group users by company and status
  const groupedUsers = paginatedUsers.reduce((acc, user) => {
    const statusKey = user.is_active ? 'Active' : 'Inactive';
    const companyKey = user.company_name || 'Unassigned';
    const groupKey = `${statusKey}_${companyKey}`;
    
    if (!acc[groupKey]) {
      acc[groupKey] = {
        status: statusKey,
        company: companyKey,
        users: []
      };
    }
    
    acc[groupKey].users.push(user);
    return acc;
  }, {} as Record<string, { status: string; company: string; users: User[] }>);

  const sortedGroups = Object.values(groupedUsers).sort((a, b) => {
    // Active groups first
    if (a.status !== b.status) {
      return a.status === 'Active' ? -1 : 1;
    }
    // Then by company name
    return a.company.localeCompare(b.company);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sticky header + search for better UX */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75 border-b">
        <div className="flex justify-between items-center p-4">
          <div>
            <h1 className="text-3xl font-bold">User Management</h1>
            <p className="text-muted-foreground">Manage system users and their permissions</p>
          </div>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New User</DialogTitle>
                <DialogDescription>
                  Add a new user to the system
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="user-name">Full Name *</Label>
                  <Input
                    id="user-name"
                    value={newUser.name}
                    onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                    placeholder="Enter full name"
                  />
                </div>
                <div>
                  <Label htmlFor="user-id">User ID *</Label>
                  <Input
                    id="user-id"
                    value={newUser.userId}
                    onChange={(e) => setNewUser({...newUser, userId: e.target.value})}
                    placeholder="Enter user ID for login"
                  />
                </div>
                <div>
                  <Label htmlFor="user-email">Email *</Label>
                  <Input
                    id="user-email"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                    placeholder="user@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="user-phone">Phone</Label>
                  <Input
                    id="user-phone"
                    value={newUser.phone}
                    onChange={(e) => setNewUser({...newUser, phone: e.target.value})}
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="user-role">Role</Label>
                  <Select value={newUser.role} onValueChange={(value: 'technician' | 'manager' | 'owner' | 'fleet_manager' | 'driver' | 'compliance_officer') => setNewUser({...newUser, role: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="technician">Technician</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="fleet_manager">Fleet Manager</SelectItem>
                      <SelectItem value="driver">Driver</SelectItem>
                      <SelectItem value="compliance_officer">Compliance Officer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="user-password">Password *</Label>
                  <Input
                    id="user-password"
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                    placeholder="Enter password"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateUser}>
                  Create User
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="p-4 pt-0">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      {/* Users Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border-emerald-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-emerald-900">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-700">
              {users.filter(u => u.is_active).length}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100/50 border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-900">Inactive Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-700">
              {users.filter(u => !u.is_active).length}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-blue-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-blue-900">Total Companies</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-700">
              {new Set(users.map(u => u.company_name).filter(Boolean)).size}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Grouped by Company and Status */}
      <div className="space-y-6">
        {sortedGroups.map((group, groupIndex) => (
          <Card key={`${group.status}-${group.company}`} className="overflow-hidden">
            {/* Group Header */}
            <div className={`px-6 py-4 border-b ${
              group.status === 'Active' 
                ? 'bg-gradient-to-r from-emerald-50 to-emerald-100/30 border-emerald-200' 
                : 'bg-gradient-to-r from-slate-50 to-slate-100/30 border-slate-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${
                    group.status === 'Active' ? 'bg-emerald-200' : 'bg-slate-200'
                  }`}>
                    <Building2 className={`w-5 h-5 ${
                      group.status === 'Active' ? 'text-emerald-700' : 'text-slate-700'
                    }`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                      {group.company}
                      <Badge 
                        variant="secondary"
                        className={`${
                          group.status === 'Active' 
                            ? 'bg-emerald-200 text-emerald-900 hover:bg-emerald-200' 
                            : 'bg-slate-200 text-slate-900 hover:bg-slate-200'
                        }`}
                      >
                        {group.status}
                      </Badge>
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {group.users.length} {group.users.length === 1 ? 'user' : 'users'} in this group
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Users in this group */}
            <CardContent className="p-6">
              <div className="space-y-3">
                {group.users.map((user) => (
                  <div 
                    key={user.id} 
                    className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                      user.is_active 
                        ? 'bg-white hover:border-emerald-300 border-emerald-100' 
                        : 'bg-slate-50/50 hover:border-slate-300 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ring-2 ${
                        user.is_active 
                          ? 'bg-emerald-100 ring-emerald-200' 
                          : 'bg-slate-200 ring-slate-300'
                      }`}>
                        <Users className={`w-6 h-6 ${
                          user.is_active ? 'text-emerald-700' : 'text-slate-600'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-bold text-base text-foreground truncate">{user.name}</h4>
                          <Badge 
                            className={`capitalize text-xs font-semibold ${
                              user.role === 'owner' ? 'bg-purple-100 text-purple-700 hover:bg-purple-100' :
                              user.role === 'manager' ? 'bg-blue-100 text-blue-700 hover:bg-blue-100' :
                              user.role === 'super_admin' ? 'bg-red-100 text-red-700 hover:bg-red-100' :
                              user.role === 'compliance_officer' ? 'bg-orange-100 text-orange-700 hover:bg-orange-100' :
                              user.role === 'fleet_manager' ? 'bg-cyan-100 text-cyan-700 hover:bg-cyan-100' :
                              user.role === 'technician' ? 'bg-green-100 text-green-700 hover:bg-green-100' :
                              'bg-gray-100 text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            <Shield className="w-3 h-3 mr-1" />
                            {user.role.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5" />
                            {user.email}
                          </span>
                          {user.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5" />
                              {user.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="h-9 w-9 p-0">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => handleViewUser(user)}>
                            <Eye className="w-4 h-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditUser(user)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Edit User
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedUser(user);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="text-destructive focus:text-destructive"
                          >
                            <UserX className="w-4 h-4 mr-2" />
                            Deactivate User
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredUsers.length === 0 && (
          <Card>
            <CardContent className="py-16">
              <div className="text-center">
                <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No users found</h3>
                <p className="text-muted-foreground">Try adjusting your search criteria</p>
              </div>
            </CardContent>
          </Card>
        )}
        <PaginationBar
          page={currentPage}
          pageSize={USERS_PAGE_SIZE}
          totalItems={filteredUsers.length}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* View User Details Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              User Details
            </DialogTitle>
            <DialogDescription>
              Complete information for {selectedUser?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Full Name</Label>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">{selectedUser.name}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Email</Label>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">{selectedUser.email}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Phone</Label>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">{selectedUser.phone || 'Not provided'}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Role</Label>
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-gray-400" />
                    <Badge variant="outline" className="capitalize">
                      {selectedUser.role}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Status</Label>
                  <Badge 
                    variant={selectedUser.is_active ? 'default' : 'secondary'}
                    className={selectedUser.is_active ? 'bg-green-100 text-green-800' : ''}
                  >
                    {selectedUser.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Company</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">
                      {selectedUser.company_name || 'No company assigned'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-500">Created</Label>
                  <span className="text-sm">
                    {new Date(selectedUser.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              
              {/* User ID Display if exists */}
              {(selectedUser as any).credential_user_id && (
                <div className="border-t pt-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-500">Login Credentials</Label>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <span className="text-sm">
                        User ID: <span className="font-mono">{(selectedUser as any).credential_user_id}</span>
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setIsViewModalOpen(false)}>
              Close
            </Button>
            <Button onClick={() => {
              setIsViewModalOpen(false);
              if (selectedUser) handleEditUser(selectedUser);
            }}>
              <Edit className="w-4 h-4 mr-2" />
              Edit User
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <EditUserForm
              user={selectedUser}
              onSuccess={handleEditSuccess}
              onCancel={handleEditCancel}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate {selectedUser?.name}? This will prevent them from accessing the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivateUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default UserManagement;
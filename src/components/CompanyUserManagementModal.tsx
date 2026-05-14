import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Plus, Edit, UserX, Search, Eye, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useCompanyUsers, CreateCompanyUserData, CompanyUser } from '@/hooks/useCompanyUsers';
import { useUserManagement } from '@/hooks/useUserManagement';
import { toast } from 'sonner';

interface Company {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  street_address: string;
  city: string;
  state: string;
  pincode: string;
  partner_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface CompanyUserManagementModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  company: Company | null;
}

const CompanyUserManagementModal: React.FC<CompanyUserManagementModalProps> = ({
  isOpen,
  onOpenChange,
  company
}) => {
  const { companyUsers, loading, fetchCompanyUsers, createCompanyUser, updateCompanyUser, deactivateCompanyUser, assignUserToCompany } = useCompanyUsers();
  const { fetchUsers } = useUserManagement();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<CompanyUser | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [newUser, setNewUser] = useState<CreateCompanyUserData>({
    user_id: '',
    email: '',
    password: '',
    name: '',
    phone: '',
    role: 'technician',
    location_id: '',
    permissions: {}
  });

  useEffect(() => {
    if (isOpen && company) {
      fetchCompanyUsers(company.id);
      loadAllUsers();
    }
  }, [isOpen, company]);

  const loadAllUsers = async () => {
    const users = await fetchUsers();
    setAllUsers(users);
  };

  const handleAssignUser = async () => {
    if (!company || !selectedUserId) {
      toast.error('Please select a user to assign');
      return;
    }

    // Resolve a stable identifier the RPC accepts (prefer credential_user_id, then email)
    const user = availableUsers.find(u => 
      u.credential_user_id === selectedUserId ||
      u.user_id === selectedUserId ||
      u.email === selectedUserId ||
      u.id === selectedUserId
    );

    if (!user?.credential_user_id) {
      toast.error('This user does not have login credentials and cannot be assigned. Create credentials from User Management first.');
      return;
    }

    const identifier = user.credential_user_id || user.email || selectedUserId;

    const result = await assignUserToCompany(company.id, identifier);
    
    if (result.success) {
      setIsAddUserOpen(false);
      setSelectedUserId('');
      await loadAllUsers(); // Refresh available users list
      await fetchCompanyUsers(company.id); // Refresh company users list
    }
  };

  const handleCreateUser = async () => {
    if (!company) return;

    const result = await createCompanyUser(company.id, newUser);
    if (result.success) {
      setIsAddUserOpen(false);
      setNewUser({
        user_id: '',
        email: '',
        password: '',
        name: '',
        phone: '',
        role: 'technician',
        location_id: '',
        permissions: {}
      });
      // Reload users list to show newly created user
      await fetchCompanyUsers(company.id);
    }
  };

  const handleEditUser = (user: CompanyUser) => {
    setSelectedUser(user);
    setNewUser({
      user_id: user.credential_user_id || user.user_id?.toString() || '',
      email: user.email,
      password: '', // Don't populate password for editing
      name: user.name,
      phone: user.phone || '',
      role: user.role,
      location_id: user.location_id || '',
      permissions: user.permissions || {}
    });
    setIsEditUserOpen(true);
  };

  const handleUpdateUser = async () => {
    if (!company || !selectedUser) return;

    const identifier = selectedUser.credential_user_id || selectedUser.user_id?.toString() || selectedUser.email;
    const updates: any = {
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
      location_id: newUser.location_id,
      permissions: newUser.permissions
    };

    // Include user_id if it changed
    if (newUser.user_id && newUser.user_id !== identifier) {
      updates.user_id = newUser.user_id;
    }

    // Include password if provided
    if (newUser.password && newUser.password.trim() !== '') {
      updates.password = newUser.password;
    }

    const result = await updateCompanyUser(company.id, identifier, updates);
    if (result.success) {
      setIsEditUserOpen(false);
      setSelectedUser(null);
      // Clear password field
      setNewUser(prev => ({ ...prev, password: '' }));
      // Reload users list to reflect changes
      await fetchCompanyUsers(company.id);
    }
  };

  const handleDeactivateUser = async (user: CompanyUser) => {
    if (!company) return;

    const identifier = user.credential_user_id || user.user_id?.toString() || user.email;
    const result = await deactivateCompanyUser(company.id, identifier);
    if (result.success) {
      // Reload users list to reflect deactivation
      await fetchCompanyUsers(company.id);
    }
  };

  const filteredUsers = companyUsers.filter(user => {
    if (!user) return false;
    const searchLower = searchTerm.toLowerCase();
    return (
      (user.name?.toLowerCase() || '').includes(searchLower) ||
      (user.email?.toLowerCase() || '').includes(searchLower) ||
      (user.role?.toLowerCase() || '').includes(searchLower)
    );
  });

  const activeUsers = filteredUsers.filter(user => user.is_active);
  const inactiveUsers = filteredUsers.filter(user => !user.is_active);

  // Get available users (not already assigned to this company)
  const availableUsers = allUsers.filter(user => {
    if (!user || !company) return false;
    
    // Exclude super admin users
    if (user.role === 'super_admin') return false;
    
    const identifiers = [user.credential_user_id, user.user_id, user.email].filter(Boolean) as string[];
    const isAlreadyAssigned = companyUsers.some(cu => {
      if (!cu) return false;
      const cuIdentifiers = [cu.credential_user_id, cu.user_id, cu.email].filter(Boolean) as string[];
      return cuIdentifiers.some(id => identifiers.includes(id));
    });
    
    // Only allow users that have custom login credentials
    if (!user.credential_user_id) return false;
    
    // If already assigned to this company, exclude
    if (isAlreadyAssigned) return false;
    
    // If user has no company or is assigned to current company, include them
    if (!user.company_id || user.company_id === company.id) return true;
    
    // If user is an owner, include them (even if assigned to another company)
    // We'll show a warning in the UI
    if (user.role === 'owner') return true;
    
    // Otherwise, exclude users assigned to other companies
    return false;
  });
  
  // Helper to get company name for a user
  const getUserCompanyName = (userId: string) => {
    const user = allUsers.find(u => 
      u.credential_user_id === userId || 
      u.user_id === userId || 
      u.email === userId
    );
    return user?.company_name || 'Another Company';
  };

  if (!company) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Manage Users - {company.name}
            </DialogTitle>
            <DialogDescription>
              Manage all users associated with {company.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Header Actions */}
            <div className="flex justify-between items-center">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={() => setIsAddUserOpen(true)} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add User
              </Button>
            </div>

            {/* Users List */}
            <Tabs defaultValue="active" className="w-full">
              <TabsList>
                <TabsTrigger value="active">
                  Active Users ({activeUsers.length})
                </TabsTrigger>
                <TabsTrigger value="inactive">
                  Inactive Users ({inactiveUsers.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="active" className="space-y-4">
                {loading ? (
                  <div className="flex justify-center p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : activeUsers.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No active users found</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {activeUsers.map((user) => user && (
                      <Card key={user.id || user.email}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                <Users className="w-5 h-5 text-primary" />
                              </div>
                              <div>
                                <h4 className="font-semibold">{user.name || 'Unknown'}</h4>
                                <p className="text-sm text-muted-foreground">{user.email || 'No email'}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline">{user.role || 'No role'}</Badge>
                                  <Badge variant="secondary" className="text-xs">
                                    {user.source || 'Unknown'}
                                  </Badge>
                                  {user.credential_user_id && (
                                    <span className="text-xs text-muted-foreground">
                                      ID: {user.credential_user_id}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <Edit className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                <DropdownMenuItem onClick={() => handleEditUser(user)} disabled={loading}>
                                  <Edit className="w-4 h-4 mr-2" />
                                  Edit User
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleDeactivateUser(user)}
                                  className="text-destructive"
                                  disabled={loading}
                                >
                                  <UserX className="w-4 h-4 mr-2" />
                                  Deactivate
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="inactive" className="space-y-4">
                {inactiveUsers.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <UserX className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No inactive users found</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {inactiveUsers.map((user) => user && (
                      <Card key={user.id || user.email} className="opacity-60">
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                              <UserX className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div>
                              <h4 className="font-semibold">{user.name || 'Unknown'}</h4>
                              <p className="text-sm text-muted-foreground">{user.email || 'No email'}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline">{user.role || 'No role'}</Badge>
                                <Badge variant="destructive" className="text-xs">
                                  Inactive
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add User Modal */}
      <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add User to Company</DialogTitle>
            <DialogDescription>
              Assign an existing user to {company.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {availableUsers.length === 0 ? (
              <Card>
                <CardContent className="text-center py-6">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-2">No available users to assign</p>
                  <p className="text-sm text-muted-foreground">
                    All users from the user management page are already assigned to this company.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <div>
                  <Label htmlFor="select-user">Select User *</Label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a user to assign..." />
                    </SelectTrigger>
                    <SelectContent className="max-w-[600px]">
                      {availableUsers.map((user) => {
                        const isOwnerWithCompany = user.role === 'owner' && user.company_id && user.company_id !== company.id;
                        return (
                          <SelectItem 
                            key={user.id} 
                            value={user.credential_user_id || user.email || user.user_id}
                            className={isOwnerWithCompany ? "border-l-4 border-l-amber-500" : ""}
                          >
                            <div className="flex flex-col gap-1 py-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{user.name}</span>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-sm">{user.email}</span>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-xs text-muted-foreground">{user.role}</span>
                              </div>
                              {isOwnerWithCompany && (
                                <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
                                  <Badge variant="outline" className="border-amber-500 text-amber-600 dark:text-amber-400">
                                    ⚠️ Already associated with: {user.company_name || 'Another Company'}
                                  </Badge>
                                </div>
                              )}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-2">
                    Showing {availableUsers.length} assignable user{availableUsers.length !== 1 ? 's' : ''} (with login credentials).
                    Users already in other companies are excluded, except owners who will show a warning.
                  </p>
                </div>

                {selectedUserId && (
                  <Card className="bg-muted/50">
                    <CardContent className="p-4">
                      {(() => {
                        const user = availableUsers.find(u => 
                          u.credential_user_id === selectedUserId ||
                          u.user_id === selectedUserId ||
                          u.email === selectedUserId ||
                          u.id === selectedUserId
                        );
                        const isOwnerWithCompany = user && user.role === 'owner' && user.company_id && user.company_id !== company.id;
                        return user ? (
                          <div className="space-y-3">
                            <h4 className="font-semibold text-sm">Selected User Details</h4>
                            <div className="text-sm space-y-1">
                              <p><span className="text-muted-foreground">Name:</span> {user.name}</p>
                              <p><span className="text-muted-foreground">Email:</span> {user.email}</p>
                              <p><span className="text-muted-foreground">Role:</span> {user.role}</p>
                              {user.phone && (
                                <p><span className="text-muted-foreground">Phone:</span> {user.phone}</p>
                              )}
                            </div>
                            {isOwnerWithCompany && (
                              <div className="border-l-4 border-amber-500 pl-3 py-2 bg-amber-50 dark:bg-amber-950/20 rounded-r">
                                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                                  ⚠️ Warning: Company Association
                                </p>
                                <p className="text-xs text-amber-600 dark:text-amber-500">
                                  This owner is currently associated with <strong>{user.company_name || 'another company'}</strong>. 
                                  Assigning them here may create conflicts or dual associations.
                                </p>
                              </div>
                            )}
                          </div>
                        ) : null;
                      })()}
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setIsAddUserOpen(false);
                setSelectedUserId('');
              }}>
                Cancel
              </Button>
              <Button 
                onClick={handleAssignUser} 
                disabled={loading || !selectedUserId || availableUsers.length === 0}
              >
                {loading ? 'Assigning...' : 'Assign User'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information for {selectedUser?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                placeholder="Enter full name"
              />
            </div>
            <div>
              <Label htmlFor="edit-email">Email *</Label>
              <Input
                id="edit-email"
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="user@example.com"
              />
            </div>
            <div>
              <Label htmlFor="edit-phone">Phone</Label>
              <Input
                id="edit-phone"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                placeholder="Enter phone number"
              />
            </div>
            <div>
              <Label htmlFor="edit-role">Role</Label>
              <Select value={newUser.role} onValueChange={(value: any) => setNewUser({ ...newUser, role: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="owner">Owner</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="fleet_manager">Fleet Manager</SelectItem>
                  <SelectItem value="compliance_officer">Compliance Officer</SelectItem>
                  <SelectItem value="technician">Technician</SelectItem>
                  <SelectItem value="driver">Driver</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsEditUserOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateUser} disabled={loading}>
                {loading ? 'Updating...' : 'Update User'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CompanyUserManagementModal;
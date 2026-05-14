import React, { useState, useEffect } from 'react';
import { CompanyManagementSkeleton } from './skeletons/PageSkeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Users, TrendingUp, Plus, Edit, Eye, Search, MoreVertical, X, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import CompanyUserManagementModal from './CompanyUserManagementModal';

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

const CompanyManagement = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUserManagementModalOpen, setIsUserManagementModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isActivateDialogOpen, setIsActivateDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyUserCounts, setCompanyUserCounts] = useState<Record<string, number>>({});
  const [newCompany, setNewCompany] = useState({
    name: '',
    email: '',
    phone: '',
    street_address: '',
    city: '',
    state: '',
    pincode: '',
    partner_type: 'logistics',
    owner_name: '',
    owner_email: '',
    owner_username: '',
    owner_password: ''
  });

  const { customAuth } = useAuth();

  const fetchCompanies = async () => {
    try {
      if (!customAuth.customSession?.sessionToken) {
        toast.error('Authentication required');
        return;
      }

      const { data, error } = await supabase.rpc('get_companies');
      
      if (error) {
        console.error('Error fetching companies:', error);
        toast.error('Failed to fetch companies');
        return;
      }

      setCompanies(data || []);
      
      // Fetch user counts for each company
      if (data && data.length > 0) {
        await fetchUserCounts(data.map(c => c.id));
      }
    } catch (error) {
      console.error('Error fetching companies:', error);
      toast.error('Failed to fetch companies');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserCounts = async (companyIds: string[]) => {
    try {
      const counts: Record<string, number> = {};
      
      for (const companyId of companyIds) {
        const { data, error } = await supabase.rpc('get_users_by_company', {
          input_company_id: companyId
        });
        
        if (!error && data) {
          // Apply same deduplication logic as useCompanyUsers hook
          const mergedMap = new Map<string, any>();
          for (const u of data) {
            const key = (u.credential_user_id || u.email).toLowerCase();
            const existing = mergedMap.get(key);
            if (!existing) {
              mergedMap.set(key, u);
              continue;
            }
            // Prefer 'profile' record, merge fields
            const base = existing.source === 'profile' ? existing : (u.source === 'profile' ? u : existing);
            const other = base === existing ? u : existing;
            const merged = {
              ...base,
              email: base.email || other.email,
              role: base.role || other.role,
              is_active: Boolean(existing.is_active && u.is_active),
            };
            mergedMap.set(key, merged);
          }
          // Count all users (both active and inactive), excluding super_admin
          // This matches what's shown in the Manage Users modal
          const companyUsers = Array.from(mergedMap.values()).filter(
            user => user.role !== 'super_admin'
          );
          counts[companyId] = companyUsers.length;
        } else {
          counts[companyId] = 0;
        }
      }
      
      setCompanyUserCounts(counts);
    } catch (error) {
      console.error('Error fetching user counts:', error);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [customAuth.customSession]);

  const handleCreateCompany = async () => {
    if (!customAuth.customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    try {
      // Create company
      const { data: companyData, error: companyError } = await supabase.rpc('create_company', {
        company_data: {
          name: newCompany.name,
          email: newCompany.email,
          phone: newCompany.phone || null,
          street_address: newCompany.street_address,
          city: newCompany.city,
          state: newCompany.state,
          pincode: newCompany.pincode,
          partner_type: newCompany.partner_type,
          status: 'active'
        }
      });

      if (companyError) {
        console.error('Error creating company:', companyError);
        toast.error('Failed to create company');
        return;
      }

      if (companyData && companyData.length > 0) {
        const company = companyData[0];
        
        // Create company owner credentials
        const { error: credentialError } = await supabase.rpc('create_user_credential', {
          session_token: customAuth.customSession.sessionToken,
          input_data: {
            user_id: newCompany.owner_username,
            email: newCompany.owner_email,
            password: newCompany.owner_password,
            name: newCompany.owner_name,
            role: 'owner',
            company_id: company.id
          }
        });

        if (credentialError) {
          console.error('Error creating owner credentials:', credentialError);
          toast.error(`Company created but failed to create owner credentials: ${credentialError.message}`);
        } else {
          toast.success('Company and owner created successfully');
          setIsCreateModalOpen(false);
          setNewCompany({
            name: '',
            email: '',
            phone: '',
            street_address: '',
            city: '',
            state: '',
            pincode: '',
            partner_type: 'logistics',
            owner_name: '',
            owner_email: '',
            owner_username: '',
            owner_password: ''
          });
          fetchCompanies();
        }
      }
    } catch (error) {
      console.error('Error creating company:', error);
      toast.error('Failed to create company');
    }
  };

  const handleViewDetails = (company: Company) => {
    setSelectedCompany(company);
    setIsViewModalOpen(true);
  };

  const handleEditCompany = (company: Company) => {
    setSelectedCompany(company);
    setNewCompany({
      name: company.name,
      email: company.email,
      phone: company.phone || '',
      street_address: company.street_address,
      city: company.city,
      state: company.state,
      pincode: company.pincode,
      partner_type: company.partner_type,
      owner_name: '',
      owner_email: '',
      owner_username: '',
      owner_password: ''
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateCompany = async () => {
    if (!selectedCompany || !customAuth.customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    try {
      const { error } = await supabase.rpc('update_company', {
        company_id: selectedCompany.id,
        company_data: {
          name: newCompany.name,
          email: newCompany.email,
          phone: newCompany.phone || null,
          street_address: newCompany.street_address,
          city: newCompany.city,
          state: newCompany.state,
          pincode: newCompany.pincode,
          partner_type: newCompany.partner_type
        }
      });

      if (error) {
        console.error('Error updating company:', error);
        toast.error('Failed to update company');
        return;
      }

      toast.success('Company updated successfully');
      setIsEditModalOpen(false);
      setSelectedCompany(null);
      fetchCompanies();
    } catch (error) {
      console.error('Error updating company:', error);
      toast.error('Failed to update company');
    }
  };

  const handleDeleteCompany = async () => {
    if (!selectedCompany || !customAuth.customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    try {
      // Update company status to inactive
      const { error } = await supabase.rpc('update_company', {
        company_id: selectedCompany.id,
        company_data: {
          ...selectedCompany,
          status: 'inactive'
        }
      });

      if (error) {
        console.error('Error deactivating company:', error);
        toast.error('Failed to deactivate company');
        return;
      }

      toast.success('Company deactivated successfully');
      setIsDeleteDialogOpen(false);
      setSelectedCompany(null);
      fetchCompanies();
    } catch (error) {
      console.error('Error deactivating company:', error);
      toast.error('Failed to deactivate company');
    }
  };

  const handleActivateCompany = async () => {
    if (!selectedCompany || !customAuth.customSession?.sessionToken) {
      toast.error('Authentication required');
      return;
    }

    try {
      const { data, error } = await supabase.rpc('activate_company', {
        session_token: customAuth.customSession.sessionToken,
        input_company_id: selectedCompany.id
      });

      if (error) {
        console.error('Error activating company:', error);
        toast.error('Failed to activate company');
        return;
      }

      if (data) {
        toast.success('Company activated successfully');
        setIsActivateDialogOpen(false);
        setSelectedCompany(null);
        fetchCompanies();
      } else {
        toast.error('Company was not found or is already active');
      }
    } catch (error) {
      console.error('Error activating company:', error);
      toast.error('Failed to activate company');
    }
  };

  const handleManageUsers = (company: Company) => {
    setSelectedCompany(company);
    setIsUserManagementModalOpen(true);
  };

  const handleUserManagementModalClose = (hasChanges: boolean) => {
    setIsUserManagementModalOpen(false);
    // Refresh user counts if there were changes
    if (hasChanges && selectedCompany) {
      fetchUserCounts([selectedCompany.id]);
    }
  };

  const filteredCompanies = companies.filter(company =>
    company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCompanies = filteredCompanies.filter(c => c.status === 'active');
  const inactiveCompanies = filteredCompanies.filter(c => c.status === 'inactive');
  const totalUsers = Object.values(companyUserCounts).reduce((sum, count) => sum + count, 0);

  if (loading) {
    return <CompanyManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Company Management</h1>
          <p className="text-muted-foreground">Manage all companies and their settings</p>
        </div>
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Company
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Company</DialogTitle>
              <DialogDescription>
                Add a new company with owner credentials
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Company Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Company Details</h3>
                <div>
                  <Label htmlFor="company-name">Company Name *</Label>
                  <Input
                    id="company-name"
                    value={newCompany.name}
                    onChange={(e) => setNewCompany({...newCompany, name: e.target.value})}
                    placeholder="Enter company name"
                  />
                </div>
                <div>
                  <Label htmlFor="company-email">Company Email *</Label>
                  <Input
                    id="company-email"
                    type="email"
                    value={newCompany.email}
                    onChange={(e) => setNewCompany({...newCompany, email: e.target.value})}
                    placeholder="company@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="company-phone">Phone</Label>
                  <Input
                    id="company-phone"
                    value={newCompany.phone}
                    onChange={(e) => setNewCompany({...newCompany, phone: e.target.value})}
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="partner-type">Partner Type</Label>
                  <Select value={newCompany.partner_type} onValueChange={(value) => setNewCompany({...newCompany, partner_type: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="logistics">Logistics</SelectItem>
                      <SelectItem value="manufacturing">Manufacturing</SelectItem>
                      <SelectItem value="distribution">Distribution</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="street-address">Street Address *</Label>
                  <Input
                    id="street-address"
                    value={newCompany.street_address}
                    onChange={(e) => setNewCompany({...newCompany, street_address: e.target.value})}
                    placeholder="Enter street address"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={newCompany.city}
                      onChange={(e) => setNewCompany({...newCompany, city: e.target.value})}
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State *</Label>
                    <Input
                      id="state"
                      value={newCompany.state}
                      onChange={(e) => setNewCompany({...newCompany, state: e.target.value})}
                      placeholder="State"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="pincode">Pincode *</Label>
                  <Input
                    id="pincode"
                    value={newCompany.pincode}
                    onChange={(e) => setNewCompany({...newCompany, pincode: e.target.value})}
                    placeholder="Enter pincode"
                  />
                </div>
              </div>

              {/* Owner Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Company Owner</h3>
                <div>
                  <Label htmlFor="owner-name">Owner Name *</Label>
                  <Input
                    id="owner-name"
                    value={newCompany.owner_name}
                    onChange={(e) => setNewCompany({...newCompany, owner_name: e.target.value})}
                    placeholder="Enter owner name"
                  />
                </div>
                <div>
                  <Label htmlFor="owner-email">Owner Email *</Label>
                  <Input
                    id="owner-email"
                    type="email"
                    value={newCompany.owner_email}
                    onChange={(e) => setNewCompany({...newCompany, owner_email: e.target.value})}
                    placeholder="owner@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="owner-username">Username *</Label>
                  <Input
                    id="owner-username"
                    value={newCompany.owner_username}
                    onChange={(e) => setNewCompany({...newCompany, owner_username: e.target.value})}
                    placeholder="Enter username for login"
                  />
                </div>
                <div>
                  <Label htmlFor="owner-password">Password *</Label>
                  <Input
                    id="owner-password"
                    type="password"
                    value={newCompany.owner_password}
                    onChange={(e) => setNewCompany({...newCompany, owner_password: e.target.value})}
                    placeholder="Enter password"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateCompany}>
                Create Company
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Companies</p>
                <h3 className="text-2xl font-bold mt-1">{companies.length}</h3>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Companies</p>
                <h3 className="text-2xl font-bold mt-1 text-green-600">{activeCompanies.length}</h3>
              </div>
              <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Inactive Companies</p>
                <h3 className="text-2xl font-bold mt-1 text-amber-600">{inactiveCompanies.length}</h3>
              </div>
              <div className="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center">
                <Building2 className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                <h3 className="text-2xl font-bold mt-1">{totalUsers}</h3>
              </div>
              <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search by name, email, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Active Companies */}
      {activeCompanies.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Active Companies</h2>
            <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-300">
              {activeCompanies.length}
            </Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCompanies.map((company) => (
              <Card key={company.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-base truncate" title={company.name}>
                          {company.name}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate" title={company.email}>
                          {company.email}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {company.city}, {company.state}
                        </p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="flex-shrink-0">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleViewDetails(company)}>
                          <Eye className="w-4 h-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditCompany(company)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Company
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleManageUsers(company)}>
                          <Users className="w-4 h-4 mr-2" />
                          Manage Users
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {company.status === 'inactive' ? (
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedCompany(company);
                              setIsActivateDialogOpen(true);
                            }}
                            className="text-green-600"
                          >
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Activate Company
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedCompany(company);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Deactivate Company
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge 
                      variant="outline"
                      className="bg-green-500/10 text-green-700 border-green-300 flex-shrink-0"
                    >
                      Active
                    </Badge>
                    <Badge variant="secondary" className="flex-shrink-0">
                      {company.partner_type}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground ml-auto flex-shrink-0">
                      <Users className="w-4 h-4" />
                      <span className="font-medium">{companyUserCounts[company.id] || 0}</span>
                      <span>users</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Inactive Companies */}
      {inactiveCompanies.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Inactive Companies</h2>
            <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-300">
              {inactiveCompanies.length}
            </Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inactiveCompanies.map((company) => (
              <Card key={company.id} className="opacity-70 hover:opacity-100 transition-opacity">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-base truncate" title={company.name}>
                          {company.name}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate" title={company.email}>
                          {company.email}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {company.city}, {company.state}
                        </p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="flex-shrink-0">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleViewDetails(company)}>
                          <Eye className="w-4 h-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditCompany(company)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Company
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleManageUsers(company)}>
                          <Users className="w-4 h-4 mr-2" />
                          Manage Users
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => {
                            setSelectedCompany(company);
                            setIsActivateDialogOpen(true);
                          }}
                          className="text-green-600"
                        >
                          <TrendingUp className="w-4 h-4 mr-2" />
                          Activate Company
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge 
                      variant="outline"
                      className="bg-amber-500/10 text-amber-700 border-amber-300 flex-shrink-0"
                    >
                      Inactive
                    </Badge>
                    <Badge variant="secondary" className="flex-shrink-0">
                      {company.partner_type}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground ml-auto flex-shrink-0">
                      <Users className="w-4 h-4" />
                      <span className="font-medium">{companyUserCounts[company.id] || 0}</span>
                      <span>users</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* No Results */}
      {filteredCompanies.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Building2 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No companies found</h3>
            <p className="text-muted-foreground">
              {searchTerm ? 'Try adjusting your search terms' : 'Get started by creating your first company'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* View Details Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Company Details</DialogTitle>
            <DialogDescription>
              View complete information for {selectedCompany?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedCompany && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Company Name</Label>
                  <p className="text-base">{selectedCompany.name}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Email</Label>
                  <p className="text-base">{selectedCompany.email}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Phone</Label>
                  <p className="text-base">{selectedCompany.phone || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Partner Type</Label>
                  <p className="text-base capitalize">{selectedCompany.partner_type}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Street Address</Label>
                  <p className="text-base">{selectedCompany.street_address}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">City</Label>
                  <p className="text-base">{selectedCompany.city}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">State</Label>
                  <p className="text-base">{selectedCompany.state}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Pincode</Label>
                  <p className="text-base">{selectedCompany.pincode}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Status</Label>
                  <Badge 
                    variant={selectedCompany.status === 'active' ? 'default' : 'secondary'}
                    className={selectedCompany.status === 'active' ? 'bg-green-100 text-green-800' : ''}
                  >
                    {selectedCompany.status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Created At</Label>
                  <p className="text-base">{new Date(selectedCompany.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setIsViewModalOpen(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Company Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Company</DialogTitle>
            <DialogDescription>
              Update company information for {selectedCompany?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-company-name">Company Name *</Label>
              <Input
                id="edit-company-name"
                value={newCompany.name}
                onChange={(e) => setNewCompany({...newCompany, name: e.target.value})}
                placeholder="Enter company name"
              />
            </div>
            <div>
              <Label htmlFor="edit-company-email">Company Email *</Label>
              <Input
                id="edit-company-email"
                type="email"
                value={newCompany.email}
                onChange={(e) => setNewCompany({...newCompany, email: e.target.value})}
                placeholder="company@example.com"
              />
            </div>
            <div>
              <Label htmlFor="edit-company-phone">Phone</Label>
              <Input
                id="edit-company-phone"
                value={newCompany.phone}
                onChange={(e) => setNewCompany({...newCompany, phone: e.target.value})}
                placeholder="Enter phone number"
              />
            </div>
            <div>
              <Label htmlFor="edit-partner-type">Partner Type</Label>
              <Select value={newCompany.partner_type} onValueChange={(value) => setNewCompany({...newCompany, partner_type: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="logistics">Logistics</SelectItem>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="distribution">Distribution</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-street-address">Street Address *</Label>
              <Input
                id="edit-street-address"
                value={newCompany.street_address}
                onChange={(e) => setNewCompany({...newCompany, street_address: e.target.value})}
                placeholder="Enter street address"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="edit-city">City *</Label>
                <Input
                  id="edit-city"
                  value={newCompany.city}
                  onChange={(e) => setNewCompany({...newCompany, city: e.target.value})}
                  placeholder="City"
                />
              </div>
              <div>
                <Label htmlFor="edit-state">State *</Label>
                <Input
                  id="edit-state"
                  value={newCompany.state}
                  onChange={(e) => setNewCompany({...newCompany, state: e.target.value})}
                  placeholder="State"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-pincode">Pincode *</Label>
              <Input
                id="edit-pincode"
                value={newCompany.pincode}
                onChange={(e) => setNewCompany({...newCompany, pincode: e.target.value})}
                placeholder="Enter pincode"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateCompany}>
              Update Company
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Company User Management Modal */}
      <CompanyUserManagementModal
        isOpen={isUserManagementModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            // Always refresh counts when closing the modal
            if (selectedCompany) {
              fetchUserCounts([selectedCompany.id]);
            }
          }
          setIsUserManagementModalOpen(open);
        }}
        company={selectedCompany}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Company</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate {selectedCompany?.name}? This will prevent all users from this company from accessing the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCompany} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Activate Confirmation Dialog */}
      <AlertDialog open={isActivateDialogOpen} onOpenChange={setIsActivateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Activate Company</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to activate {selectedCompany?.name}? This will restore access for all users from this company. All company data will remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleActivateCompany} className="bg-green-600 text-white hover:bg-green-700">
              Activate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CompanyManagement;
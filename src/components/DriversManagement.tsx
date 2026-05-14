
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, Users, Phone, Mail, Calendar, AlertCircle, Edit, Search, Filter } from 'lucide-react';
import { AddDriverModal } from './AddDriverModal';
import { EditDriverModal } from './EditDriverModal';
import { supabase } from '@/integrations/supabase/client';
import { rpc } from '@/lib/rpc';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface Driver {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  employee_id: string | null;
  license_number: string | null;
  license_expiry_date: string | null;
  hire_date: string | null;
  status: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  assignedVehicle?: {
    id: string;
    vehicle_id: string;
    make: string;
    model: string;
  } | null;
}

export const DriversManagement = () => {
  const { customAuth } = useAuth();
  const customSession = customAuth.customSession;
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [licenseFilter, setLicenseFilter] = useState('all');

  useEffect(() => {
    if (customSession?.sessionToken) {
      fetchDrivers();
      fetchVehicles();
    }
  }, [customSession?.sessionToken]);

  useEffect(() => {
    filterDrivers();
  }, [drivers, searchTerm, statusFilter, licenseFilter]);

  const fetchDrivers = async () => {
    if (!customSession?.sessionToken) return;
    
    try {
      const { data, error } = await rpc('get_drivers', {
        session_token: customSession.sessionToken
      });

      if (error) {
        console.error('Error fetching drivers:', error);
        toast.error('Failed to load drivers');
        return;
      }

      const driversData = Array.isArray(data) ? (data as any) : [];
      setDrivers(driversData);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      toast.error('Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

  const fetchVehicles = async () => {
    if (!customSession?.sessionToken) return;
    
    try {
      const { data, error } = await rpc('get_vehicles', {
        session_token: customSession.sessionToken
      });

      if (error) {
        console.error('Error fetching vehicles:', error);
        return;
      }

      setVehicles(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    }
  };

  // Update driver vehicle assignments when vehicles change
  useEffect(() => {
    if (drivers.length > 0) {
      const updatedDrivers = drivers.map(driver => {
        const assignedVehicle = vehicles.find(v => v.driver_id === driver.id);
        return {
          ...driver,
          assignedVehicle: assignedVehicle ? {
            id: assignedVehicle.id,
            vehicle_id: assignedVehicle.vehicle_id,
            make: assignedVehicle.make || '',
            model: assignedVehicle.model || ''
          } : null
        };
      });
      setDrivers(updatedDrivers);
    }
  }, [vehicles, drivers.length]);

  const filterDrivers = () => {
    let filtered = drivers;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(driver =>
        `${driver.first_name} ${driver.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        driver.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        driver.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        driver.phone?.includes(searchTerm) ||
        driver.license_number?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(driver => driver.status === statusFilter);
    }

    // License filter
    if (licenseFilter !== 'all') {
      filtered = filtered.filter(driver => {
        if (licenseFilter === 'expired') {
          return isLicenseExpired(driver.license_expiry_date);
        } else if (licenseFilter === 'expiring') {
          return isLicenseExpiring(driver.license_expiry_date) && !isLicenseExpired(driver.license_expiry_date);
        } else if (licenseFilter === 'valid') {
          return !isLicenseExpired(driver.license_expiry_date) && !isLicenseExpiring(driver.license_expiry_date);
        }
        return true;
      });
    }

    setFilteredDrivers(filtered);
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isLicenseExpiring = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry >= 0;
  };

  const isLicenseExpired = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const today = new Date();
    return expiry < today;
  };

  const handleEditDriver = (driver: Driver) => {
    setSelectedDriver(driver);
    setIsEditModalOpen(true);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setLicenseFilter('all');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading drivers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Drivers Management</h1>
          <p className="text-gray-600 mt-2">Manage your fleet drivers and their information</p>
        </div>
        <Button 
          className="flex items-center space-x-2"
          onClick={() => setIsAddModalOpen(true)}
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Driver</span>
        </Button>
      </div>

      {/* Search and Filter Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search drivers by name, employee ID, email, phone, or license..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>

            {/* License Filter */}
            <Select value={licenseFilter} onValueChange={setLicenseFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by license" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Licenses</SelectItem>
                <SelectItem value="valid">Valid</SelectItem>
                <SelectItem value="expiring">Expiring Soon</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            <Button 
              variant="outline" 
              onClick={clearFilters}
              className="flex items-center space-x-2"
            >
              <Filter className="w-4 h-4" />
              <span>Clear</span>
            </Button>
          </div>

          {/* Filter Summary */}
          {(searchTerm || statusFilter !== 'all' || licenseFilter !== 'all') && (
            <div className="mt-4 flex items-center space-x-2 text-sm text-gray-600">
              <span>Showing {filteredDrivers.length} of {drivers.length} drivers</span>
              {searchTerm && (
                <Badge variant="secondary">Search: "{searchTerm}"</Badge>
              )}
              {statusFilter !== 'all' && (
                <Badge variant="secondary">Status: {statusFilter}</Badge>
              )}
              {licenseFilter !== 'all' && (
                <Badge variant="secondary">License: {licenseFilter}</Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Users className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Total Drivers</p>
                <p className="text-2xl font-bold">{drivers.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <div className="w-3 h-3 bg-green-600 rounded-full"></div>
              </div>
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-2xl font-bold">{drivers.filter(d => d.status === 'active').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-8 h-8 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-600">License Expiring</p>
                <p className="text-2xl font-bold">
                  {drivers.filter(d => isLicenseExpiring(d.license_expiry_date)).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-8 h-8 text-red-600" />
              <div>
                <p className="text-sm text-gray-600">License Expired</p>
                <p className="text-2xl font-bold">
                  {drivers.filter(d => isLicenseExpired(d.license_expiry_date)).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Drivers List */}
      <Card>
        <CardHeader>
          <CardTitle>All Drivers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredDrivers.map((driver) => (
              <div
                key={driver.id}
                className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {driver.first_name} {driver.last_name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {driver.employee_id ? `ID: ${driver.employee_id}` : 'No employee ID'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditDriver(driver)}
                      className="flex items-center space-x-1"
                    >
                      <Edit className="w-4 h-4" />
                      <span>Edit</span>
                    </Button>
                    <Badge className={getStatusBadgeColor(driver.status)}>
                      {driver.status}
                    </Badge>
                    {isLicenseExpired(driver.license_expiry_date) && (
                      <Badge variant="destructive">License Expired</Badge>
                    )}
                    {isLicenseExpiring(driver.license_expiry_date) && !isLicenseExpired(driver.license_expiry_date) && (
                      <Badge className="bg-yellow-100 text-yellow-800">License Expiring</Badge>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{driver.phone || 'No phone'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{driver.email || 'No email'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">
                      {driver.hire_date ? `Hired: ${new Date(driver.hire_date).toLocaleDateString()}` : 'No hire date'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-gray-400 rounded"></div>
                    <span className="text-gray-600">
                      {driver.license_number || 'No license'}
                    </span>
                  </div>
                </div>

                {/* Vehicle Assignment Info */}
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-blue-500 rounded"></div>
                    <span className="text-sm font-medium text-gray-700">Vehicle Assignment:</span>
                    {driver.assignedVehicle ? (
                      <span className="text-sm text-blue-600 font-medium">
                        {driver.assignedVehicle.vehicle_id} ({driver.assignedVehicle.make} {driver.assignedVehicle.model})
                      </span>
                    ) : (
                      <span className="text-sm text-gray-500">Not assigned</span>
                    )}
                  </div>
                </div>

                {driver.license_expiry_date && (
                  <div className="mt-2 text-sm text-gray-600">
                    License expires: {new Date(driver.license_expiry_date).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}

            {filteredDrivers.length === 0 && drivers.length > 0 && (
              <div className="text-center py-8">
                <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No drivers found</h3>
                <p className="text-gray-600 mb-4">Try adjusting your search criteria or clear the filters.</p>
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              </div>
            )}

            {drivers.length === 0 && (
              <div className="text-center py-8">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No drivers found</h3>
                <p className="text-gray-600 mb-4">Get started by adding your first driver to the system.</p>
                <Button onClick={() => setIsAddModalOpen(true)}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add First Driver
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <AddDriverModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onDriverAdded={fetchDrivers}
      />

      <EditDriverModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        driver={selectedDriver}
        onDriverUpdated={fetchDrivers}
      />
    </div>
  );
};

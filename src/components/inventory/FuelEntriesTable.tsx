import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Fuel,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Truck,
  Loader2,
  BarChart3,
  TrendingUp,
  Activity
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useTripProfitability } from '@/hooks/useTripProfitability';
import { useInventory } from '@/hooks/useInventory';
import { FuelEntryModal } from './FuelEntryModal';
import { EditFuelEntryModal } from './EditFuelEntryModal';
import { toast } from 'sonner';

export const FuelEntriesTable = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [dateRange, setDateRange] = useState('7'); // days
  const [showAnalytics, setShowAnalytics] = useState(false);

  const {
    fuelEntries,
    loading,
    addFuelEntry,
    updateFuelEntry,
    deleteFuelEntry,
    refetch
  } = useTripProfitability();

  const { vehicles } = useInventory();

  // Filter fuel entries with date range
  const filteredEntries = fuelEntries.filter(entry => {
    const matchesSearch = entry.vehicle_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          entry.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          '';
    const matchesVehicle = !vehicleFilter || entry.vehicle_id === vehicleFilter;
    
    // Date range filter
    const entryDate = new Date(entry.fueling_date);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(dateRange));
    const matchesDate = entryDate >= cutoffDate;
    
    return matchesSearch && matchesVehicle && matchesDate;
  });

  // Get unique vehicles for filter
  const uniqueVehicles = Array.from(new Set(fuelEntries.map(entry => entry.vehicle_id)));

  // Analytics data processing
  const analyticsData = React.useMemo(() => {
    // Group by vehicle for efficiency metrics
    const vehicleMetrics = uniqueVehicles.map(vehicleId => {
      const vehicleEntries = fuelEntries.filter(entry => entry.vehicle_id === vehicleId);
      const totalFuel = vehicleEntries.reduce((sum, entry) => sum + entry.fuel_quantity_liters, 0);
      const totalCost = vehicleEntries.reduce((sum, entry) => sum + entry.total_fuel_cost, 0);
      const avgPrice = vehicleEntries.length > 0 ? totalCost / totalFuel : 0;
      
      return {
        vehicle: vehicleId,
        totalFuel: totalFuel.toFixed(1),
        totalCost: totalCost.toFixed(2),
        avgPrice: avgPrice.toFixed(2),
        entries: vehicleEntries.length
      };
    });

    // Daily fuel consumption trend (last 30 days)
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i));
      return date.toISOString().split('T')[0];
    });

    const dailyData = last30Days.map(date => {
      const dayEntries = fuelEntries.filter(entry => 
        entry.fueling_date.split('T')[0] === date
      );
      const dailyFuel = dayEntries.reduce((sum, entry) => sum + entry.fuel_quantity_liters, 0);
      const dailyCost = dayEntries.reduce((sum, entry) => sum + entry.total_fuel_cost, 0);
      
      return {
        date: new Date(date).getDate(),
        fuel: dailyFuel,
        cost: dailyCost
      };
    });

    return { vehicleMetrics, dailyData };
  }, [fuelEntries, uniqueVehicles]);

  const handleDeleteEntry = async (entryId: string) => {
    if (window.confirm('Are you sure you want to delete this fuel entry?')) {
      try {
        await deleteFuelEntry(entryId);
        toast.success('Fuel entry deleted successfully');
      } catch (error) {
        toast.error('Failed to delete fuel entry');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading fuel entries...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Fuel Entries</h2>
          <p className="text-gray-600 mt-1">Track fuel consumption and costs for your fleet</p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="flex items-center space-x-2">
          <Plus className="w-4 h-4" />
          <span>Add Fuel Entry</span>
        </Button>
      </div>

      {/* Filters and Analytics Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by vehicle ID or notes..."
              className="pl-10 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
          >
            <option value="">All Vehicles</option>
            {uniqueVehicles.map(vehicle => (
              <option key={vehicle} value={vehicle}>{vehicle}</option>
            ))}
          </select>
          <select
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowAnalytics(!showAnalytics)}
          className="flex items-center space-x-2"
        >
          <BarChart3 className="w-4 h-4" />
          <span>{showAnalytics ? 'Hide' : 'Show'} Analytics</span>
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Fuel className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm text-gray-600">Total Entries</p>
                <p className="text-xl font-bold">{filteredEntries.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Fuel className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm text-gray-600">Total Fuel (L)</p>
                <p className="text-xl font-bold">
                  {filteredEntries.reduce((sum, entry) => sum + entry.fuel_quantity_liters, 0).toFixed(1)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <span className="text-lg">₹</span>
              <div>
                <p className="text-sm text-gray-600">Total Cost</p>
                <p className="text-xl font-bold">
                  ₹{filteredEntries.reduce((sum, entry) => sum + entry.total_fuel_cost, 0).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <span className="text-lg">₹</span>
              <div>
                <p className="text-sm text-gray-600">Avg Price/L</p>
                <p className="text-xl font-bold">
                  ₹{filteredEntries.length > 0 
                    ? (filteredEntries.reduce((sum, entry) => sum + entry.fuel_price_per_liter, 0) / filteredEntries.length).toFixed(2)
                    : '0.00'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fuel Analytics Section */}
      {showAnalytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Fuel Consumption Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-blue-600" />
                <span>Daily Fuel Consumption (Last 30 Days)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value, name) => [
                        name === 'fuel' ? `${value}L` : `₹${value}`,
                        name === 'fuel' ? 'Fuel' : 'Cost'
                      ]}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="fuel" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      name="fuel"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="cost" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      name="cost"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Efficiency Comparison */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span>Vehicle Fuel Efficiency</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analyticsData.vehicleMetrics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="vehicle" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value, name) => [
                        name === 'totalFuel' ? `${value}L` : `₹${value}`,
                        name === 'totalFuel' ? 'Total Fuel' : 'Avg Price/L'
                      ]}
                    />
                    <Bar dataKey="totalFuel" fill="#3b82f6" name="totalFuel" />
                    <Bar dataKey="avgPrice" fill="#8b5cf6" name="avgPrice" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Metrics Table */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Fleet Fuel Efficiency Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Vehicle</th>
                      <th className="text-right p-2">Total Fuel (L)</th>
                      <th className="text-right p-2">Total Cost (₹)</th>
                      <th className="text-right p-2">Avg Price/L (₹)</th>
                      <th className="text-right p-2">Entries</th>
                      <th className="text-center p-2">Efficiency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analyticsData.vehicleMetrics.map((metric, index) => {
                      const efficiency = parseFloat(metric.avgPrice);
                      const avgEfficiency = analyticsData.vehicleMetrics.reduce((sum, m) => 
                        sum + parseFloat(m.avgPrice), 0) / analyticsData.vehicleMetrics.length;
                      const isEfficient = efficiency <= avgEfficiency;
                      
                      return (
                        <tr key={metric.vehicle} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{metric.vehicle}</td>
                          <td className="text-right p-2">{metric.totalFuel}L</td>
                          <td className="text-right p-2">₹{parseFloat(metric.totalCost).toLocaleString()}</td>
                          <td className="text-right p-2">₹{metric.avgPrice}</td>
                          <td className="text-right p-2">{metric.entries}</td>
                          <td className="text-center p-2">
                            <Badge 
                              className={isEfficient ? 
                                'bg-green-100 text-green-800' : 
                                'bg-red-100 text-red-800'
                              }
                            >
                              {isEfficient ? 'Good' : 'High Cost'}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Fuel Entries Table */}
      <Card>
        <CardHeader>
          <CardTitle>Fuel Entry Records</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredEntries.length === 0 ? (
            <div className="text-center py-8">
              <Fuel className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No fuel entries found</h3>
              <p className="text-gray-600">
                {fuelEntries.length === 0 
                  ? "Start by adding your first fuel entry." 
                  : "Try adjusting your search criteria."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Quantity (L)</TableHead>
                  <TableHead>Price/L</TableHead>
                  <TableHead>Total Cost</TableHead>
                  <TableHead>Odometer</TableHead>
                  <TableHead>Dispatch</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>{new Date(entry.fueling_date).toLocaleDateString()}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Truck className="w-4 h-4 text-blue-500" />
                        <span className="font-medium">{entry.vehicle_id}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {entry.fuel_quantity_liters.toFixed(1)}L
                    </TableCell>
                    <TableCell>₹{entry.fuel_price_per_liter.toFixed(2)}</TableCell>
                    <TableCell className="font-medium">
                      ₹{entry.total_fuel_cost.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {entry.odometer_reading ? `${entry.odometer_reading.toLocaleString()} km` : '-'}
                    </TableCell>
                    <TableCell>
                      {entry.dispatch_id ? (
                        <Badge variant="outline">Linked</Badge>
                      ) : (
                        <Badge variant="secondary">Standalone</Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {entry.notes || '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedEntry(entry);
                            setShowEditModal(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteEntry(entry.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <FuelEntryModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        vehicles={vehicles}
        onAddFuel={addFuelEntry}
      />

      <EditFuelEntryModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        fuelEntry={selectedEntry}
        onUpdate={updateFuelEntry}
      />
    </div>
  );
};
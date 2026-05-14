import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  AlertTriangle, 
  Calendar, 
  MapPin, 
  Truck,
  Search,
  Filter,
  Plus,
  Beaker,
  Thermometer,
  Zap,
  Loader2,
  Calculator,
  TrendingUp,
  TrendingDown,
  Fuel,
  Activity,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { useInventory } from '@/hooks/useInventory';
import { useTripProfitability } from '@/hooks/useTripProfitability';
import { AddChemicalModal } from './inventory/AddChemicalModal';
import { UpdateStockModal } from './inventory/UpdateStockModal';
import { CreateDispatchModal } from './inventory/CreateDispatchModal';
import { ChemicalDetailsModal } from './inventory/ChemicalDetailsModal';
import { FuelEntryModal } from './inventory/FuelEntryModal';
import { TripAnalysisModal } from './inventory/TripAnalysisModal';
import { toast } from 'sonner';
import { TrackShipmentModal } from './inventory/TrackShipmentModal';
import { DispatchDetailsModal } from './inventory/DispatchDetailsModal';
import { exportInventoryReportXLSX } from '@/utils/exportInventoryReport';
import { EditChemicalModal } from './inventory/EditChemicalModal';
import { FuelEntriesTable } from './inventory/FuelEntriesTable';
import { DataHealthModal } from './inventory/DataHealthModal';

export const InventoryModule = () => {
  const [activeTab, setActiveTab] = useState('chemicals');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChemical, setSelectedChemical] = useState(null);
  const [selectedDispatch, setSelectedDispatch] = useState(null);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showTrackShipmentModal, setShowTrackShipmentModal] = useState(false);
  const [showDispatchDetailsModal, setShowDispatchDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  
  const [showTripAnalysisModal, setShowTripAnalysisModal] = useState(false);
  const [showDataHealthModal, setShowDataHealthModal] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const {
    chemicalInventory,
    dispatchLogs,
    drivers,
    vehicles,
    loading,
    updateChemicalStock,
    updateDispatchStatus,
    createDispatch,
    addChemical,
    updateChemical
  } = useInventory();

  const {
    enhancedDispatchLogs,
    tripAnalysis,
    tripCosts,
    loading: profitabilityLoading,
    createEnhancedDispatch,
    addFuelEntry,
    calculateTripProfitability,
    getTripAnalysisForDispatch,
    getTripCostsForDispatch
  } = useTripProfitability();

  // Enhanced helper functions for more accurate calculations
  const isLowStock = (quantity: number, minThreshold: number) => quantity <= minThreshold && quantity > 0;
  const isOutOfStock = (quantity: number) => quantity <= 0;
  const isExpiringSoon = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const today = new Date();
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays > 0;
  };
  const isExpired = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const today = new Date();
    return expiry < today;
  };

  // Determine accurate status based on multiple factors
  const getAccurateStatus = (chemical: any) => {
    if (isOutOfStock(chemical.quantity)) return 'Out of Stock';
    if (isExpired(chemical.expiry_date)) return 'Expired';
    if (isExpiringSoon(chemical.expiry_date)) return 'Expiring Soon';
    if (isLowStock(chemical.quantity, chemical.min_threshold)) return 'Low Stock';
    return 'In Stock';
  };

  // Filter chemicals based on search term
  const filteredChemicals = chemicalInventory.filter(chemical =>
    chemical.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    chemical.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    chemical.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Build a display list that always reflects the latest status
  const displayDispatchLogs = useMemo(() => {
    if (enhancedDispatchLogs.length > 0) {
      const statusMap = new Map(dispatchLogs.map(d => [d.id, { status: d.status, updated_at: d.updated_at }]));
      return enhancedDispatchLogs.map(d => {
        const s = statusMap.get(d.id);
        return s ? { ...d, status: s.status, updated_at: s.updated_at } : d;
      });
    }
    return dispatchLogs;
  }, [enhancedDispatchLogs, dispatchLogs]);

  // Filter dispatch logs based on search term
  const filteredDispatchLogs = displayDispatchLogs.filter(dispatch =>
    dispatch.chemical_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dispatch.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dispatch.vehicle.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dispatch.customer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Enhanced dynamic summary calculations with real-time status updates
  const summaryStats = useMemo(() => {
    const totalChemicals = chemicalInventory.length;
    
    // Calculate accurate statuses for all chemicals
    const chemicalsWithAccurateStatus = chemicalInventory.map(chemical => ({
      ...chemical,
      accurateStatus: getAccurateStatus(chemical)
    }));
    
    const inStockCount = chemicalsWithAccurateStatus.filter(c => c.accurateStatus === 'In Stock').length;
    const lowStockCount = chemicalsWithAccurateStatus.filter(c => c.accurateStatus === 'Low Stock').length;
    const outOfStockCount = chemicalsWithAccurateStatus.filter(c => c.accurateStatus === 'Out of Stock').length;
    const expiringSoonCount = chemicalsWithAccurateStatus.filter(c => c.accurateStatus === 'Expiring Soon').length;
    const expiredCount = chemicalsWithAccurateStatus.filter(c => c.accurateStatus === 'Expired').length;
    
    // Calculate total value (excluding out of stock and expired items)
    const totalValue = chemicalsWithAccurateStatus
      .filter(c => c.accurateStatus !== 'Out of Stock' && c.accurateStatus !== 'Expired')
      .reduce((sum, chemical) => sum + (chemical.quantity * chemical.cost_per_unit), 0);
    
    // Calculate average days to expiry for in-stock items
    const inStockChemicals = chemicalsWithAccurateStatus.filter(c => 
      c.accurateStatus === 'In Stock' || c.accurateStatus === 'Low Stock'
    );
    const avgDaysToExpiry = inStockChemicals.length > 0 
      ? Math.round(inStockChemicals.reduce((sum, chemical) => {
          const expiry = new Date(chemical.expiry_date);
          const today = new Date();
          const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          return sum + Math.max(0, diffDays);
        }, 0) / inStockChemicals.length)
      : 0;

    // Calculate stock efficiency percentage
    const stockEfficiency = totalChemicals > 0 
      ? Math.round(((inStockCount + lowStockCount) / totalChemicals) * 100)
      : 0;

    // Calculate total units in stock
    const totalUnitsInStock = chemicalsWithAccurateStatus
      .filter(c => c.accurateStatus !== 'Out of Stock')
      .reduce((sum, chemical) => sum + chemical.quantity, 0);

    return {
      totalChemicals,
      inStockCount,
      lowStockCount,
      expiringSoonCount,
      outOfStockCount,
      expiredCount,
      totalValue,
      avgDaysToExpiry,
      stockEfficiency,
      totalUnitsInStock,
      chemicalsWithAccurateStatus
    };
  }, [chemicalInventory]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'in stock': return 'bg-green-100 text-green-800';
      case 'low stock': return 'bg-yellow-100 text-yellow-800';
      case 'out of stock': return 'bg-red-100 text-red-800';
      case 'expiring soon': return 'bg-orange-100 text-orange-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'in transit': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getHazardIcon = (hazardClass: string) => {
    if (hazardClass.includes('Corrosive')) return <Zap className="w-4 h-4 text-red-500" />;
    if (hazardClass.includes('Flammable')) return <AlertTriangle className="w-4 h-4 text-orange-500" />;
    return <Beaker className="w-4 h-4 text-blue-500" />;
  };

  const handleExportReport = () => {
    exportInventoryReportXLSX(summaryStats.chemicalsWithAccurateStatus);
    toast.success('Report exported successfully');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading inventory...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-gray-600 mt-2">Track chemical batches, stock levels, and dispatch operations</p>
        </div>
        <div className="flex space-x-3">
          <Button onClick={() => setShowDataHealthModal(true)} variant="outline" className="flex items-center space-x-2">
            <Activity className="w-4 h-4" />
            <span>Data Health</span>
          </Button>
          <Button onClick={() => setShowAddModal(true)} className="flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>Add Chemical</span>
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search chemicals, batch numbers, or locations..."
            className="pl-10 bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" className="flex items-center space-x-2">
          <Filter className="w-4 h-4" />
          <span>Filters</span>
        </Button>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'chemicals', label: 'Chemical Inventory', icon: Package },
            { id: 'dispatch', label: 'Dispatch Logs', icon: Truck },
            { id: 'fuel-entries', label: 'Fuel Entries', icon: Fuel }
          ].map((tab) => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Chemical Inventory Tab */}
      {activeTab === 'chemicals' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-4">
            {filteredChemicals.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No chemicals found</h3>
                  <p className="text-gray-600">
                    {chemicalInventory.length === 0 
                      ? "Start by adding your first chemical to the inventory." 
                      : "Try adjusting your search criteria."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              summaryStats.chemicalsWithAccurateStatus
                .filter(chemical =>
                  chemical.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  chemical.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  chemical.location.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map((chemical) => (
                <Card key={chemical.id} className="hover:shadow-md transition-shadow duration-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Beaker className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{chemical.name}</h3>
                          <p className="text-sm text-gray-600">{chemical.chemical_formula} • {chemical.batch_number}</p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {getHazardIcon(chemical.hazard_class)}
                        <Badge className={getStatusColor(chemical.accurateStatus)}>
                          {chemical.accurateStatus}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-lg font-bold text-gray-900">{chemical.quantity.toLocaleString()}</div>
                        <div className="text-xs text-gray-600">{chemical.unit} Available</div>
                        {isLowStock(chemical.quantity, chemical.min_threshold) && (
                          <div className="text-xs text-red-600 mt-1">Below Threshold</div>
                        )}
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-lg font-bold text-blue-600">₹{(chemical.quantity * chemical.cost_per_unit).toLocaleString()}</div>
                        <div className="text-xs text-gray-600">Total Value</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-center space-x-1">
                          <Thermometer className="w-4 h-4 text-red-500" />
                          <span className="text-lg font-bold text-gray-900">{chemical.temperature || 'N/A'}</span>
                        </div>
                        <div className="text-xs text-gray-600">Temperature</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-4">
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span>{chemical.location}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className={isExpiringSoon(chemical.expiry_date) || isExpired(chemical.expiry_date) ? 'text-red-600' : ''}>
                          Exp: {new Date(chemical.expiry_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-600">Hazard Classification:</span>
                        <span className="text-sm font-medium text-gray-900">{chemical.hazard_class}</span>
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-gray-600">Supplier:</span>
                        <span className="text-sm text-gray-900">{chemical.supplier}</span>
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedChemical(chemical);
                            setShowDetailsModal(true);
                          }}
                        >
                          View Details
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedChemical(chemical);
                            setShowEditModal(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedChemical(chemical);
                            setShowUpdateModal(true);
                          }}
                        >
                          Update Stock
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedChemical(chemical);
                            setShowDispatchModal(true);
                          }}
                        >
                          Create Dispatch
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Enhanced Summary Sidebar */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Inventory Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{summaryStats.totalChemicals}</div>
                    <div className="text-sm text-blue-700">Total Chemical Types</div>
                  </div>

                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">₹{summaryStats.totalValue.toLocaleString()}</div>
                    <div className="text-sm text-green-700">Active Inventory Value</div>
                  </div>

                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{summaryStats.stockEfficiency}%</div>
                    <div className="text-sm text-purple-700">Stock Efficiency</div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Package className="w-4 h-4 text-green-500" />
                        <span className="text-sm font-medium">In Stock</span>
                      </div>
                      <span className="text-green-600 font-bold">
                        {summaryStats.inStockCount}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        <span className="text-sm font-medium">Low Stock</span>
                      </div>
                      <span className="text-yellow-600 font-bold">
                        {summaryStats.lowStockCount}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-orange-500" />
                        <span className="text-sm font-medium">Expiring Soon</span>
                      </div>
                      <span className="text-orange-600 font-bold">
                        {summaryStats.expiringSoonCount}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Package className="w-4 h-4 text-red-500" />
                        <span className="text-sm font-medium">Out of Stock</span>
                      </div>
                      <span className="text-red-600 font-bold">
                        {summaryStats.outOfStockCount}
                      </span>
                    </div>

                    {summaryStats.expiredCount > 0 && (
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium">Expired</span>
                        </div>
                        <span className="text-gray-600 font-bold">
                          {summaryStats.expiredCount}
                        </span>
                      </div>
                    )}
                  </div>

                  {summaryStats.avgDaysToExpiry > 0 && (
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="text-lg font-bold text-blue-600">{summaryStats.avgDaysToExpiry} days</div>
                      <div className="text-xs text-blue-700">Avg. Days to Expiry</div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-gray-200">
                    <Button
                      onClick={handleExportReport}
                      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white shadow-md hover:shadow-lg transition-all duration-200 py-5 rounded-xl"
                    >
                      <FileSpreadsheet className="w-5 h-5" />
                      <span className="font-semibold">Export Report</span>
                      <Download className="w-4 h-4 opacity-80" />
                    </Button>
                    <p className="text-xs text-gray-400 text-center mt-2">Downloads as .xlsx with 6 sheets</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Dispatch Logs Tab */}
      {activeTab === 'dispatch' && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Dispatch Operations</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredDispatchLogs.length === 0 ? (
              <div className="text-center py-8">
                <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No dispatch logs found</h3>
                <p className="text-gray-600">
                  {displayDispatchLogs.length === 0 
                    ? "No dispatch operations have been created yet." 
                    : "Try adjusting your search criteria."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredDispatchLogs.map((dispatch) => (
                  <div key={dispatch.id} className="p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Truck className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{dispatch.chemical_name}</h3>
                          <p className="text-sm text-gray-600">{dispatch.batch_number} • {dispatch.quantity} {dispatch.unit}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(dispatch.status)}>
                        {dispatch.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                      <div><strong>Vehicle:</strong> {dispatch.vehicle}</div>
                      <div><strong>Driver:</strong> {dispatch.driver}</div>
                      <div><strong>Customer:</strong> {dispatch.customer}</div>
                      <div><strong>Destination:</strong> {dispatch.destination}</div>
                      <div><strong>Dispatch Time:</strong> {new Date(dispatch.dispatch_time).toLocaleString()}</div>
                      <div><strong>ETA:</strong> {new Date(dispatch.eta).toLocaleString()}</div>
                    </div>

                    <div className="flex space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setSelectedDispatch(dispatch);
                          setShowTrackShipmentModal(true);
                        }}
                      >
                        Track Shipment
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setSelectedDispatch(dispatch);
                          setShowDispatchDetailsModal(true);
                        }}
                      >
                        View Details
                      </Button>
                      {dispatch.status === 'In Transit' && (
                        <Button 
                          size="sm"
                          onClick={() => updateDispatchStatus(dispatch.id, 'Delivered')}
                        >
                          Mark Delivered
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      <AddChemicalModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={addChemical}
      />

      <EditChemicalModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        chemical={selectedChemical}
        onUpdate={updateChemical}
      />

      <UpdateStockModal
        isOpen={showUpdateModal}
        onClose={() => setShowUpdateModal(false)}
        chemical={selectedChemical}
        onUpdate={updateChemicalStock}
      />

      {/* Fuel Entries Tab */}
      {activeTab === 'fuel-entries' && (
        <FuelEntriesTable />
      )}

      {/* Trip Analysis Tab */}
      {activeTab === 'profitability' && (
        <div className="space-y-6">
          {profitabilityLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="ml-2">Loading profitability data...</span>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-semibold">Trip Profitability Analysis</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredDispatchLogs.map((dispatch) => {
                  const analysis = getTripAnalysisForDispatch(dispatch.id);
                  const costs = getTripCostsForDispatch(dispatch.id);
                  const isProfitable = analysis?.is_profitable ?? dispatch.is_profitable ?? false;

                  return (
                    <Card key={dispatch.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{dispatch.chemical_name}</CardTitle>
                          <Badge className={isProfitable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                            {isProfitable ? 'Profitable' : 'Loss'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="text-center p-3 bg-blue-50 rounded-lg">
                              <div className="font-bold text-blue-600">₹{dispatch.selling_price || 0}</div>
                              <div className="text-blue-700 text-xs">Revenue</div>
                            </div>
                            <div className="text-center p-3 bg-gray-50 rounded-lg">
                              <div className="font-bold text-gray-600">₹{dispatch.total_cost || 0}</div>
                              <div className="text-gray-700 text-xs">Total Cost</div>
                            </div>
                          </div>
                          
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className={`font-bold text-lg ${isProfitable ? 'text-green-600' : 'text-red-600'}`}>
                              {isProfitable ? <TrendingUp className="w-5 h-5 inline mr-1" /> : <TrendingDown className="w-5 h-5 inline mr-1" />}
                              {dispatch.profit_margin?.toFixed(1) || analysis?.profit_margin?.toFixed(1) || 0}%
                            </div>
                            <div className="text-gray-700 text-xs">Profit Margin</div>
                          </div>

                          <div className="space-y-2 text-xs text-gray-600">
                            <div>Distance: {dispatch.distance_km || 0} km</div>
                            <div>Duration: {dispatch.duration_hours || 0} hours</div>
                            <div>Status: {dispatch.status}</div>
                          </div>

                          <Button 
                            size="sm"
                            variant="outline" 
                            className="w-full"
                            onClick={() => {
                              setSelectedDispatch(dispatch);
                              setShowTripAnalysisModal(true);
                            }}
                          >
                            <Calculator className="w-4 h-4 mr-2" />
                            View Analysis
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}


      {/* Modals */}
      <AddChemicalModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={addChemical}
      />

      <UpdateStockModal
        isOpen={showUpdateModal}
        onClose={() => setShowUpdateModal(false)}
        chemical={selectedChemical}
        onUpdate={updateChemicalStock}
      />

      <EditChemicalModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        chemical={selectedChemical}
        onUpdate={updateChemical}
      />

      <CreateDispatchModal
        isOpen={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        chemical={selectedChemical}
        drivers={drivers}
        vehicles={vehicles}
        onCreate={createEnhancedDispatch}
      />

      <TripAnalysisModal
        isOpen={showTripAnalysisModal}
        onClose={() => setShowTripAnalysisModal(false)}
        dispatch={selectedDispatch}
        tripAnalysis={selectedDispatch ? getTripAnalysisForDispatch(selectedDispatch.id) : undefined}
        tripCosts={selectedDispatch ? getTripCostsForDispatch(selectedDispatch.id) : undefined}
      />

      <ChemicalDetailsModal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        chemical={selectedChemical}
      />

      <TrackShipmentModal
        isOpen={showTrackShipmentModal}
        onClose={() => setShowTrackShipmentModal(false)}
        dispatch={selectedDispatch}
      />

      <DispatchDetailsModal
        isOpen={showDispatchDetailsModal}
        onClose={() => setShowDispatchDetailsModal(false)}
        dispatch={selectedDispatch}
        onUpdateStatus={updateDispatchStatus}
      />

      <DataHealthModal
        isOpen={showDataHealthModal}
        onClose={() => setShowDataHealthModal(false)}
      />
    </div>
  );
};

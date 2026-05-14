import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Truck, 
  Clock, 
  MapPin,
  Fuel,
  Calculator,
  AlertTriangle,
  CheckCircle,
  Calendar,
  DropletIcon
} from 'lucide-react';
import { EnhancedDispatchLog, TripAnalysis, TripCosts } from '@/hooks/useTripProfitability';
import { useTripProfitability } from '@/hooks/useTripProfitability';

interface TripAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispatch: EnhancedDispatchLog | null;
  tripAnalysis?: TripAnalysis;
  tripCosts?: TripCosts;
}

export const TripAnalysisModal: React.FC<TripAnalysisModalProps> = ({
  isOpen,
  onClose,
  dispatch,
  tripAnalysis,
  tripCosts
}) => {
  const { getFuelEntriesForDispatch } = useTripProfitability();
  
  if (!dispatch) return null;

  const isProfitable = tripAnalysis?.is_profitable ?? false;
  const profitMargin = tripAnalysis?.profit_margin ?? 0;
  const grossProfit = tripAnalysis?.gross_profit ?? 0;
  
  // Get fuel entries for this dispatch
  const fuelEntries = getFuelEntriesForDispatch(dispatch.id);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'in transit': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            <span>Trip Profitability Analysis - {dispatch.batch_number}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Data Completeness Indicators */}
          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-blue-600" />
                <span>Data Completeness Status</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Vehicle Operating Costs:</span>
                    <Badge variant={tripCosts ? "default" : "destructive"}>
                      {tripCosts && (tripCosts.depreciation_cost > 0 || tripCosts.insurance_cost > 0) ? "✓ Available" : "✗ Missing"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Fuel Entries:</span>
                    <Badge variant={fuelEntries.length > 0 ? "default" : "secondary"}>
                      {fuelEntries.length > 0 ? `✓ ${fuelEntries.length} entries` : "No fuel data"}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Material Costs:</span>
                    <Badge variant={tripCosts?.material_cost && tripCosts.material_cost > 0 ? "default" : "secondary"}>
                      {tripCosts?.material_cost && tripCosts.material_cost > 0 ? "✓ Calculated" : "Estimated"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Direct Costs:</span>
                    <Badge variant={dispatch.driver_wage && dispatch.driver_wage > 0 ? "default" : "secondary"}>
                      {dispatch.driver_wage && dispatch.driver_wage > 0 ? "✓ Complete" : "Using defaults"}
                    </Badge>
                  </div>
                </div>
              </div>
              
              {(!tripCosts || fuelEntries.length === 0 || !dispatch.driver_wage) && (
                <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" />
                    <div className="text-sm text-amber-800">
                      <p className="font-medium">Analysis may be incomplete:</p>
                      <ul className="mt-1 text-xs space-y-1">
                        {(!tripCosts || (tripCosts.depreciation_cost === 0 && tripCosts.insurance_cost === 0)) && 
                          <li>• Set vehicle operating costs in Fleet Management for accurate analysis</li>}
                        {fuelEntries.length === 0 && <li>• Add fuel entries linked to this trip</li>}
                        {!dispatch.driver_wage && <li>• Direct costs are using estimated default values</li>}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Trip Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Trip Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="text-sm text-gray-600">Chemical & Quantity</div>
                  <div className="font-medium">{dispatch.chemical_name}</div>
                  <div className="text-sm text-gray-500">{dispatch.quantity} {dispatch.unit}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-gray-600">Customer & Destination</div>
                  <div className="font-medium">{dispatch.customer}</div>
                  <div className="text-sm text-gray-500 flex items-center">
                    <MapPin className="w-3 h-3 mr-1" />
                    {dispatch.destination}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-gray-600">Status</div>
                  <Badge className={getStatusColor(dispatch.status)}>
                    {dispatch.status}
                  </Badge>
                  <div className="text-sm text-gray-500">{dispatch.vehicle}</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4 mt-6 pt-4 border-t">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <Truck className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-lg font-bold text-blue-600">{dispatch.distance_km} km</div>
                  <div className="text-xs text-blue-700">Distance</div>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <Clock className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="text-lg font-bold text-purple-600">{dispatch.duration_hours}h</div>
                  <div className="text-xs text-purple-700">Duration</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <DollarSign className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="text-lg font-bold text-green-600">₹{dispatch.selling_price}</div>
                  <div className="text-xs text-green-700">Revenue</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <Calculator className="w-4 h-4 text-gray-600" />
                  </div>
                  <div className="text-lg font-bold text-gray-600">₹{dispatch.total_cost}</div>
                  <div className="text-xs text-gray-700">Total Cost</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profitability Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                {isProfitable ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                )}
                <span>Profitability Overview</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">₹{tripAnalysis?.total_revenue || dispatch.selling_price}</div>
                  <div className="text-sm text-gray-600">Total Revenue</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">₹{tripAnalysis?.total_cost || dispatch.total_cost}</div>
                  <div className="text-sm text-gray-600">Total Cost</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className={`text-2xl font-bold ${isProfitable ? 'text-green-600' : 'text-red-600'}`}>
                    {isProfitable ? (
                      <div className="flex items-center justify-center space-x-1">
                        <TrendingUp className="w-6 h-6" />
                        <span>₹{grossProfit.toFixed(2)}</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-1">
                        <TrendingDown className="w-6 h-6" />
                        <span>₹{grossProfit.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-sm text-gray-600">
                    Gross Profit ({profitMargin.toFixed(1)}% margin)
                  </div>
                </div>
              </div>

              {tripAnalysis && (
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-lg font-bold text-blue-600">₹{tripAnalysis.cost_per_km.toFixed(2)}</div>
                    <div className="text-sm text-blue-700">Cost per KM</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-lg font-bold text-green-600">₹{tripAnalysis.revenue_per_km.toFixed(2)}</div>
                    <div className="text-sm text-green-700">Revenue per KM</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fuel Entries Details */}
          {fuelEntries.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <DropletIcon className="w-5 h-5 text-blue-600" />
                  <span>Fuel Entries for This Trip</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Fuel Summary */}
                  <div className="grid grid-cols-4 gap-4 p-4 bg-blue-50 rounded-lg">
                    <div className="text-center">
                      <div className="text-lg font-bold text-blue-600">
                        {fuelEntries.reduce((sum, entry) => sum + entry.fuel_quantity_liters, 0).toFixed(1)}L
                      </div>
                      <div className="text-xs text-blue-700">Total Fuel</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-blue-600">
                        ₹{fuelEntries.reduce((sum, entry) => sum + entry.total_fuel_cost, 0).toLocaleString()}
                      </div>
                      <div className="text-xs text-blue-700">Total Cost</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-blue-600">
                        ₹{fuelEntries.length > 0 
                          ? (fuelEntries.reduce((sum, entry) => sum + entry.fuel_price_per_liter, 0) / fuelEntries.length).toFixed(2)
                          : '0.00'}
                      </div>
                      <div className="text-xs text-blue-700">Avg Price/L</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-blue-600">{fuelEntries.length}</div>
                      <div className="text-xs text-blue-700">Entries</div>
                    </div>
                  </div>

                  {/* Individual Fuel Entries */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-gray-900">Individual Fuel Entries:</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Quantity (L)</TableHead>
                          <TableHead>Price/L</TableHead>
                          <TableHead>Total Cost</TableHead>
                          <TableHead>Odometer</TableHead>
                          <TableHead>Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fuelEntries.map((entry) => (
                          <TableRow key={entry.id}>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <Calendar className="w-3 h-3 text-gray-400" />
                                <span className="text-sm">
                                  {new Date(entry.fueling_date).toLocaleDateString()}
                                </span>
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
                            <TableCell className="max-w-xs truncate text-sm">
                              {entry.notes || '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Cost Breakdown */}
          {tripCosts && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Detailed Cost Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  {/* Direct Costs */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Direct Costs</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Material Cost:</span>
                        <span className="font-medium">₹{tripCosts.material_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Fuel Cost:</span>
                        <span className="font-medium">₹{tripCosts.fuel_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Driver Wage:</span>
                        <span className="font-medium">₹{tripCosts.driver_wage.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Loading/Unloading:</span>
                        <span className="font-medium">₹{tripCosts.loading_unloading_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Toll Charges:</span>
                        <span className="font-medium">₹{tripCosts.toll_charges.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm border-t pt-2 font-semibold">
                        <span>Total Direct:</span>
                        <span className="text-blue-600">₹{tripCosts.total_direct_cost.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Indirect Costs */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Indirect Costs</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Depreciation:</span>
                        <span className="font-medium">₹{tripCosts.depreciation_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Insurance:</span>
                        <span className="font-medium">₹{tripCosts.insurance_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Maintenance:</span>
                        <span className="font-medium">₹{tripCosts.maintenance_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Permits:</span>
                        <span className="font-medium">₹{tripCosts.permit_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Overhead:</span>
                        <span className="font-medium">₹{tripCosts.overhead_cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm border-t pt-2 font-semibold">
                        <span>Total Indirect:</span>
                        <span className="text-purple-600">₹{tripCosts.total_indirect_cost.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-900">Total Trip Cost:</span>
                    <span className="text-2xl font-bold text-gray-900">₹{tripCosts.total_cost.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {isProfitable ? (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-green-800 font-medium">This trip is profitable!</span>
                    </div>
                    <p className="text-green-700 text-sm mt-1">
                      Great job! This trip generated a {profitMargin.toFixed(1)}% profit margin.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      <span className="text-red-800 font-medium">This trip resulted in a loss</span>
                    </div>
                    <p className="text-red-700 text-sm mt-1">
                      Consider reviewing pricing strategy or optimizing costs for future similar trips.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <h5 className="font-medium text-blue-900 mb-1">Cost Optimization</h5>
                    <p className="text-blue-800 text-sm">
                      Monitor fuel efficiency and route optimization to reduce per-km costs.
                    </p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <h5 className="font-medium text-purple-900 mb-1">Pricing Strategy</h5>
                    <p className="text-purple-800 text-sm">
                      Consider market rates and adjust pricing based on distance and cargo type.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={onClose}>Close Analysis</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
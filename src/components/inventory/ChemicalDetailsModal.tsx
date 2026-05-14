
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ChemicalInventory } from '@/hooks/useInventory';
import { Calendar, MapPin, Thermometer, AlertTriangle, Package } from 'lucide-react';

interface ChemicalDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  chemical: ChemicalInventory | null;
}

export const ChemicalDetailsModal: React.FC<ChemicalDetailsModalProps> = ({
  isOpen,
  onClose,
  chemical
}) => {
  if (!chemical) return null;

  const isExpiringSoon = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const today = new Date();
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30;
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'in stock': return 'bg-green-100 text-green-800';
      case 'low stock': return 'bg-yellow-100 text-yellow-800';
      case 'out of stock': return 'bg-red-100 text-red-800';
      case 'expiring soon': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Package className="w-5 h-5" />
            <span>Chemical Details</span>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-bold">{chemical.name}</h3>
              <p className="text-gray-600">{chemical.chemical_formula} • {chemical.batch_number}</p>
            </div>
            <Badge className={getStatusColor(chemical.status)}>
              {chemical.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Stock Information</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Current Stock:</span>
                    <span className="font-medium">{chemical.quantity.toLocaleString()} {chemical.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Min Threshold:</span>
                    <span className="font-medium">{chemical.min_threshold.toLocaleString()} {chemical.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Unit Cost:</span>
                    <span className="font-medium">₹{chemical.cost_per_unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Value:</span>
                    <span className="font-medium">₹{(chemical.quantity * chemical.cost_per_unit).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Safety Information</h4>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    <span className="text-sm">{chemical.hazard_class}</span>
                  </div>
                  {chemical.temperature && (
                    <div className="flex items-center space-x-2">
                      <Thermometer className="w-4 h-4 text-blue-500" />
                      <span className="text-sm">Storage Temperature: {chemical.temperature}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Location & Supplier</h4>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">{chemical.location}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Supplier:</span>
                    <p className="text-sm font-medium">{chemical.supplier}</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Expiry Information</h4>
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className={`text-sm ${isExpiringSoon(chemical.expiry_date) ? 'text-red-600 font-medium' : ''}`}>
                    Expires: {new Date(chemical.expiry_date).toLocaleDateString()}
                  </span>
                </div>
                {isExpiringSoon(chemical.expiry_date) && (
                  <p className="text-xs text-red-600 mt-1">⚠️ Expiring within 30 days</p>
                )}
              </div>

              <div>
                <h4 className="font-semibold mb-2">Timestamps</h4>
                <div className="space-y-1 text-xs text-gray-600">
                  <div>Created: {new Date(chemical.created_at).toLocaleString()}</div>
                  <div>Updated: {new Date(chemical.updated_at).toLocaleString()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

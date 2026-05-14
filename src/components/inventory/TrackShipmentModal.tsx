
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { DispatchLog } from '@/hooks/useInventory';
import { Truck, MapPin, Clock, Package, User, Building } from 'lucide-react';

interface TrackShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispatch: DispatchLog | null;
}

export const TrackShipmentModal: React.FC<TrackShipmentModalProps> = ({
  isOpen,
  onClose,
  dispatch
}) => {
  if (!dispatch) return null;

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'in transit': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusProgress = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 25;
      case 'in transit': return 75;
      case 'delivered': return 100;
      case 'cancelled': return 0;
      default: return 0;
    }
  };

  const trackingSteps = [
    { label: 'Dispatch Created', completed: true },
    { label: 'In Transit', completed: dispatch.status !== 'Pending' },
    { label: 'Delivered', completed: dispatch.status === 'Delivered' }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Truck className="w-5 h-5" />
            <span>Track Shipment</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Status Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold">{dispatch.chemical_name}</h3>
              <p className="text-gray-600">Batch: {dispatch.batch_number}</p>
            </div>
            <Badge className={getStatusColor(dispatch.status)}>
              {dispatch.status}
            </Badge>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${getStatusProgress(dispatch.status)}%` }}
            ></div>
          </div>

          {/* Tracking Steps */}
          <div className="space-y-4">
            {trackingSteps.map((step, index) => (
              <div key={index} className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full ${
                  step.completed ? 'bg-green-500' : 'bg-gray-300'
                }`}></div>
                <span className={`${
                  step.completed ? 'text-gray-900 font-medium' : 'text-gray-500'
                }`}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          {/* Shipment Details */}
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2 flex items-center space-x-2">
                  <Package className="w-4 h-4" />
                  <span>Shipment Details</span>
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Quantity:</span>
                    <span>{dispatch.quantity} {dispatch.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle:</span>
                    <span>{dispatch.vehicle}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2 flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span>Driver Information</span>
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Driver:</span>
                    <span>{dispatch.driver}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2 flex items-center space-x-2">
                  <MapPin className="w-4 h-4" />
                  <span>Destination</span>
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Customer:</span>
                    <span>{dispatch.customer}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Location:</span>
                    <span>{dispatch.destination}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2 flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>Timeline</span>
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dispatched:</span>
                    <span>{new Date(dispatch.dispatch_time).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">ETA:</span>
                    <span>{new Date(dispatch.eta).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Updates Section */}
          {dispatch.status === 'In Transit' && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Live Updates</h4>
              <p className="text-blue-700 text-sm">
                Shipment is currently in transit. Expected delivery: {new Date(dispatch.eta).toLocaleDateString()}
              </p>
            </div>
          )}

          {dispatch.status === 'Delivered' && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-semibold text-green-800 mb-2">Delivery Confirmed</h4>
              <p className="text-green-700 text-sm">
                Shipment has been successfully delivered to {dispatch.customer}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

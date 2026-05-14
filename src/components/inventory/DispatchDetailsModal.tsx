
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DispatchLog } from '@/hooks/useInventory';
import { Package, Truck, User, MapPin, Clock, Calendar } from 'lucide-react';

interface DispatchDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispatch: DispatchLog | null;
  onUpdateStatus: (id: string, status: DispatchLog['status']) => void;
}

export const DispatchDetailsModal: React.FC<DispatchDetailsModalProps> = ({
  isOpen,
  onClose,
  dispatch,
  onUpdateStatus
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

  const handleStatusUpdate = (newStatus: DispatchLog['status']) => {
    onUpdateStatus(dispatch.id, newStatus);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Package className="w-5 h-5" />
            <span>Dispatch Details</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Header Section */}
          <div className="flex items-center justify-between pb-4 border-b">
            <div>
              <h3 className="text-2xl font-bold">{dispatch.chemical_name}</h3>
              <p className="text-gray-600">Batch Number: {dispatch.batch_number}</p>
            </div>
            <Badge className={getStatusColor(dispatch.status)}>
              {dispatch.status}
            </Badge>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-2 gap-8">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Chemical Information */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center space-x-2">
                  <Package className="w-4 h-4 text-blue-500" />
                  <span>Chemical Information</span>
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Chemical Name:</span>
                    <span className="font-medium">{dispatch.chemical_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Batch Number:</span>
                    <span className="font-medium">{dispatch.batch_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Quantity:</span>
                    <span className="font-medium">{dispatch.quantity} {dispatch.unit}</span>
                  </div>
                </div>
              </div>

              {/* Vehicle & Driver */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center space-x-2">
                  <Truck className="w-4 h-4 text-green-500" />
                  <span>Vehicle & Driver</span>
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle:</span>
                    <span className="font-medium">{dispatch.vehicle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Driver:</span>
                    <span className="font-medium">{dispatch.driver}</span>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-purple-500" />
                  <span>Timeline</span>
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created:</span>
                    <span className="font-medium">{new Date(dispatch.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dispatch Time:</span>
                    <span className="font-medium">{new Date(dispatch.dispatch_time).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">ETA:</span>
                    <span className="font-medium">{new Date(dispatch.eta).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last Updated:</span>
                    <span className="font-medium">{new Date(dispatch.updated_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Customer & Destination */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-red-500" />
                  <span>Destination</span>
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Customer:</span>
                    <span className="font-medium">{dispatch.customer}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium">{dispatch.destination}</span>
                  </div>
                </div>
              </div>

              {/* Status Actions */}
              <div>
                <h4 className="font-semibold mb-3">Status Actions</h4>
                <div className="space-y-2">
                  {dispatch.status === 'Pending' && (
                    <Button 
                      onClick={() => handleStatusUpdate('In Transit')}
                      className="w-full"
                    >
                      Mark as In Transit
                    </Button>
                  )}
                  {dispatch.status === 'In Transit' && (
                    <Button 
                      onClick={() => handleStatusUpdate('Delivered')}
                      className="w-full"
                    >
                      Mark as Delivered
                    </Button>
                  )}
                  {(dispatch.status === 'Pending' || dispatch.status === 'In Transit') && (
                    <Button 
                      onClick={() => handleStatusUpdate('Cancelled')}
                      variant="destructive"
                      className="w-full"
                    >
                      Cancel Dispatch
                    </Button>
                  )}
                </div>
              </div>

              {/* Additional Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Additional Information</h4>
                <div className="text-sm text-gray-600">
                  <p><strong>Dispatch ID:</strong> {dispatch.id}</p>
                  <p><strong>Current Status:</strong> {dispatch.status}</p>
                  {dispatch.status === 'In Transit' && (
                    <p className="text-blue-600 mt-2">
                      🚛 This shipment is currently on the road
                    </p>
                  )}
                  {dispatch.status === 'Delivered' && (
                    <p className="text-green-600 mt-2">
                      ✅ This shipment has been successfully delivered
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

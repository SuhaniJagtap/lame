
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Customer } from '@/hooks/useCRM';
import { 
  Building, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  Star,
  TrendingUp,
  ShoppingCart
} from 'lucide-react';

interface CustomerDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onCreateOrder?: (customer: Customer) => void;
  onSendEmail?: (customer: Customer) => void;
  onScheduleCall?: (customer: Customer) => void;
}

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  open,
  onOpenChange,
  customer,
  onCreateOrder,
  onSendEmail,
  onScheduleCall
}) => {
  if (!customer) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Building className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{customer.name}</h2>
              <p className="text-sm text-gray-600">{customer.contact_person}</p>
            </div>
            <Badge className={getStatusColor(customer.status)}>
              {customer.status}
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-medium mb-3">Contact Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-gray-400" />
                <span className="text-sm">{customer.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-gray-400" />
                <span className="text-sm">{customer.email || 'N/A'}</span>
              </div>
              <div className="flex items-center space-x-2 col-span-2">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span className="text-sm">{customer.location || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Business Metrics */}
          <div>
            <h3 className="text-lg font-medium mb-3">Business Metrics</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <div className="flex items-center justify-center mb-2">
                  <ShoppingCart className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-2xl font-bold text-blue-600">{customer.total_orders}</div>
                <div className="text-sm text-gray-600">Total Orders</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg text-center">
                <div className="flex items-center justify-center mb-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
                <div className="text-2xl font-bold text-green-600">₹{(customer.revenue / 100000).toFixed(1)}L</div>
                <div className="text-sm text-gray-600">Total Revenue</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg text-center">
                <div className="flex items-center justify-center mb-2">
                  <Star className="w-5 h-5 text-yellow-600" />
                </div>
                <div className="text-2xl font-bold text-yellow-600">{customer.rating.toFixed(1)}</div>
                <div className="text-sm text-gray-600">Rating</div>
              </div>
            </div>
          </div>

          {/* Order History */}
          <div>
            <h3 className="text-lg font-medium mb-3">Order History</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">Last Order:</span>
                <span className="text-sm">
                  {customer.last_order_date ? formatDate(customer.last_order_date) : 'No orders yet'}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                Customer since: {formatDate(customer.created_at)}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4 border-t">
            <Button className="flex-1" onClick={() => onCreateOrder?.(customer)}>
              Create New Order
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => onSendEmail?.(customer)}>
              Send Email
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => onScheduleCall?.(customer)}>
              Schedule Call
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

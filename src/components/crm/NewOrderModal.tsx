
import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Customer } from '@/hooks/useCRM';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Plus, Minus } from 'lucide-react';
import { newOrderSchema } from '@/lib/validation/schemas';

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  total: number;
}

interface NewOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onOrderCreated: (orderData: {
    customer_id: string;
    total_amount: number;
    priority: string;
    expected_delivery?: string;
    notes?: string;
    items: Array<{
      item_name: string;
      quantity: number;
      unit_price: number;
      total_price: number;
    }>;
  }) => Promise<void>;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  open,
  onOpenChange,
  customer,
  onOrderCreated
}) => {
  const { toast } = useToast();
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [currentItem, setCurrentItem] = useState({
    name: '',
    quantity: 1,
    price: 0
  });
  const [orderDetails, setOrderDetails] = useState({
    priority: 'Medium',
    expectedDelivery: '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  if (!customer) return null;

  const addItem = () => {
    console.log('Adding item:', currentItem);
    if (!currentItem.name || currentItem.price <= 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all item details",
        variant: "destructive",
      });
      return;
    }

    const newItem: OrderItem = {
      id: Date.now().toString(),
      name: currentItem.name,
      quantity: currentItem.quantity,
      price: currentItem.price,
      total: currentItem.quantity * currentItem.price
    };

    setOrderItems(prev => [...prev, newItem]);
    setCurrentItem({ name: '', quantity: 1, price: 0 });
  };

  const removeItem = (id: string) => {
    setOrderItems(prev => prev.filter(item => item.id !== id));
  };

  const updateItemQuantity = (id: string, change: number) => {
    setOrderItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQuantity = Math.max(1, item.quantity + change);
        return {
          ...item,
          quantity: newQuantity,
          total: newQuantity * item.price
        };
      }
      return item;
    }));
  };

  const getTotalAmount = () => {
    return orderItems.reduce((sum, item) => sum + item.total, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted');
    console.log('Order items:', orderItems);
    console.log('Customer:', customer);
    
    const candidate = {
      customer_id: customer.id,
      total_amount: getTotalAmount(),
      priority: orderDetails.priority,
      expected_delivery: orderDetails.expectedDelivery || '',
      notes: orderDetails.notes || '',
      items: orderItems.map((i) => ({
        item_name: i.name,
        quantity: i.quantity,
        unit_price: i.price,
        total_price: i.total,
      })),
    };
    const parsed = newOrderSchema.safeParse(candidate);
    if (!parsed.success) {
      toast({
        title: 'Validation Error',
        description: parsed.error.issues[0]?.message ?? 'Invalid order',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    console.log('Setting submitting to true');
    
    try {
      const orderData = {
        customer_id: customer.id,
        total_amount: getTotalAmount(),
        priority: orderDetails.priority,
        expected_delivery: orderDetails.expectedDelivery || undefined,
        notes: orderDetails.notes || undefined,
        items: orderItems.map(item => ({
          item_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
          total_price: item.total
        }))
      };

      console.log('Order data to be created:', orderData);
      await onOrderCreated(orderData);
      console.log('Order created successfully');
      
      // Reset form
      setOrderItems([]);
      setCurrentItem({ name: '', quantity: 1, price: 0 });
      setOrderDetails({ priority: 'Medium', expectedDelivery: '', notes: '' });
      
    } catch (error) {
      console.error('Error in handleSubmit:', error);
      toast({
        title: "Error",
        description: "Failed to create order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      console.log('Setting submitting to false');
    }
  };

  // Disable "Create Order" until at least one item is added
  const canSubmit = orderItems.length > 0 && !isSubmitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <ShoppingCart className="w-5 h-5" />
            <span>New Order for {customer.name}</span>
          </DialogTitle>
          <DialogDescription>
            Add items and details, then submit to create a new order.
          </DialogDescription>
        </DialogHeader>
        
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          {/* Add Items Section */}
          <div>
            <h3 className="text-lg font-medium mb-3">Add Items</h3>
            <div className="grid grid-cols-12 gap-3 mb-4">
              <div className="col-span-5">
                <Label htmlFor="itemName">Item Name</Label>
                <Input
                  id="itemName"
                  value={currentItem.name}
                  onChange={(e) => setCurrentItem(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter item name"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={currentItem.quantity}
                  onChange={(e) => setCurrentItem(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                />
              </div>
              <div className="col-span-3">
                <Label htmlFor="price">Price (₹)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={currentItem.price}
                  onChange={(e) => setCurrentItem(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div className="col-span-2 flex items-end">
                <Button type="button" onClick={addItem} className="w-full">
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Order Items List */}
          {orderItems.length > 0 && (
            <div>
              <h3 className="text-lg font-medium mb-3">Order Items</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {orderItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <span className="font-medium">{item.name}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateItemQuantity(item.id, -1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateItemQuantity(item.id, 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <span className="w-20 text-right">₹{item.price.toFixed(2)}</span>
                      <span className="w-20 text-right font-medium">₹{item.total.toFixed(2)}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-right mt-3 p-3 bg-blue-50 rounded-lg">
                <span className="text-lg font-bold">Total: ₹{getTotalAmount().toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Order Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select value={orderDetails.priority} onValueChange={(value) => setOrderDetails(prev => ({ ...prev, priority: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="expectedDelivery">Expected Delivery</Label>
              <Input
                id="expectedDelivery"
                type="date"
                value={orderDetails.expectedDelivery}
                onChange={(e) => setOrderDetails(prev => ({ ...prev, expectedDelivery: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={orderDetails.notes}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes or special requirements"
              rows={3}
            />
          </div>
          
          <div className="flex space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={!canSubmit}
              className="flex-1"
            >
              {isSubmitting ? 'Creating Order...' : 'Create Order'}
            </Button>
          </div>

          {orderItems.length === 0 && !isSubmitting && (
            <p className="text-xs text-muted-foreground text-center pt-2">
              Add at least one item using the "+ Add" button to enable "Create Order".
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
};

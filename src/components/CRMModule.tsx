import React, { useState } from 'react';
import { Users, Plus, Filter, TicketIcon, MessageSquare, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCRM } from '@/hooks/useCRM';
import { AddCustomerModal } from '@/components/crm/AddCustomerModal';
import { AddTicketModal } from '@/components/crm/AddTicketModal';
import { AddInteractionModal } from '@/components/crm/AddInteractionModal';
import { CustomerDetailsModal } from '@/components/crm/CustomerDetailsModal';
import { NewOrderModal } from '@/components/crm/NewOrderModal';
import { ContactModal } from '@/components/crm/ContactModal';
import { UpdateTicketModal } from '@/components/crm/UpdateTicketModal';
import { TicketDetailsModal } from '@/components/crm/TicketDetailsModal';
import { UpdateOrderModal } from '@/components/crm/UpdateOrderModal';
import { InteractionDetailsModal } from '@/components/crm/InteractionDetailsModal';
import { EditCustomerModal } from '@/components/crm/EditCustomerModal';
import { EditInteractionModal } from '@/components/crm/EditInteractionModal';

export const CRMModule = () => {
  const { 
    customers, 
    tickets, 
    interactions, 
    orders,
    loading, 
    createCustomer, 
    updateCustomer, 
    createTicket, 
    updateTicket, 
    createInteraction,
    updateInteraction,
    createOrder,
    updateOrder,
    refreshData 
  } = useCRM();

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedInteraction, setSelectedInteraction] = useState(null);
  
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showAddTicket, setShowAddTicket] = useState(false);
  const [showAddInteraction, setShowAddInteraction] = useState(false);
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showUpdateTicket, setShowUpdateTicket] = useState(false);
  const [showTicketDetails, setShowTicketDetails] = useState(false);
  const [showUpdateOrder, setShowUpdateOrder] = useState(false);
  const [showInteractionDetails, setShowInteractionDetails] = useState(false);
  const [showEditCustomer, setShowEditCustomer] = useState(false);
  const [showEditInteraction, setShowEditInteraction] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Preferred contact method to initialize ContactModal when opened from specific actions
  const [contactMethodPref, setContactMethodPref] = useState<'email' | 'phone' | 'sms' | 'meeting' | null>(null);

  const handleViewDetails = (customer) => {
    setSelectedCustomer(customer);
    setShowCustomerDetails(true);
  };

  const handleNewOrder = (customer) => {
    setSelectedCustomer(customer);
    setShowNewOrder(true);
  };

  const handleEditCustomer = (customer) => {
    setSelectedCustomer(customer);
    setShowEditCustomer(true);
  };

  const handleEditInteraction = (interaction) => {
    setSelectedInteraction(interaction);
    setShowEditInteraction(true);
  };

  const handleEditTicket = (ticket) => {
    setSelectedTicket(ticket);
    setShowUpdateTicket(true);
  };

  const handleEditOrder = (order) => {
    setSelectedOrder(order);
    setShowUpdateOrder(true);
  };

  const handleContact = (customer, method: 'email' | 'phone' | 'sms' | 'meeting' = 'email') => {
    setSelectedCustomer(customer);
    setContactMethodPref(method);
    setShowContact(true);
  };

  const handleOrderCreated = async (orderData) => {
    try {
      await createOrder(orderData);
      setShowNewOrder(false);
      setSelectedCustomer(null);
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  const handleViewTicketDetails = (ticket) => {
    setSelectedTicket(ticket);
    setShowTicketDetails(true);
  };

  const handleUpdateTicketClick = (ticket) => {
    setSelectedTicket(ticket);
    setShowUpdateTicket(true);
  };

  const handleUpdateTicketFromDetails = () => {
    setShowTicketDetails(false);
    setShowUpdateTicket(true);
  };

  const handleViewOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowUpdateOrder(true);
  };

  const handleViewInteractionDetails = (interaction) => {
    setSelectedInteraction(interaction);
    setShowInteractionDetails(true);
  };

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.contact_person.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || customer.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const filteredTickets = tickets.filter(ticket => 
    ticket.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredInteractions = interactions.filter(interaction =>
    interaction.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    interaction.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredOrders = orders.filter(order => {
    const customer = customers.find(c => c.id === order.customer_id);
    return customer && (
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.order_number.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const getStatusColor = (status: string) => {
    const colors = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-red-100 text-red-800',
      pending: 'bg-yellow-100 text-yellow-800',
      open: 'bg-blue-100 text-blue-800',
      closed: 'bg-gray-100 text-gray-800',
      resolved: 'bg-green-100 text-green-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      low: 'bg-blue-100 text-blue-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    return colors[priority.toLowerCase()] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customer Relationship Management</h1>
          <p className="text-gray-600">Manage customers, support tickets, and interactions</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">{customers.length}</div>
            <p className="text-xs text-blue-700">
              {customers.filter(c => c.status === 'Active').length} active
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-yellow-800">Open Tickets</CardTitle>
            <TicketIcon className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-900">{tickets.filter(t => t.status === 'Open').length}</div>
            <p className="text-xs text-yellow-700">
              {tickets.length} total tickets
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-800">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900">{orders.length}</div>
            <p className="text-xs text-green-700">
              {orders.filter(o => o.status === 'Pending').length} pending
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">Total Revenue</CardTitle>
            <MessageSquare className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900">
              ₹{orders.reduce((sum, order) => sum + order.total_amount, 0).toFixed(2)}
            </div>
            <p className="text-xs text-purple-700">
              From {orders.length} orders
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="customers" className="space-y-4">
        <TabsList>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="tickets">Support Tickets</TabsTrigger>
          <TabsTrigger value="interactions">Interactions</TabsTrigger>
        </TabsList>

        {/* Filters and Search */}
        <div className="flex justify-between items-center">
          <div className="flex space-x-4">
            <Input
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex space-x-2">
            <Button onClick={() => setShowAddCustomer(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Customer
            </Button>
            <Button variant="outline" onClick={() => setShowAddTicket(true)}>
              <Plus className="w-4 h-4 mr-2" />
              New Ticket
            </Button>
            <Button variant="outline" onClick={() => setShowAddInteraction(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Log Interaction
            </Button>
          </div>
        </div>

        <TabsContent value="customers" className="space-y-4">
          <div className="grid gap-4">
            {filteredCustomers.map((customer) => (
              <Card key={customer.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold">{customer.name}</h3>
                        <Badge className={getStatusColor(customer.status)}>
                          {customer.status}
                        </Badge>
                      </div>
                      <p className="text-gray-600">Contact: {customer.contact_person}</p>
                      <div className="flex space-x-4 text-sm text-gray-500">
                        <span>📞 {customer.phone || 'N/A'}</span>
                        <span>📧 {customer.email || 'N/A'}</span>
                        <span>📍 {customer.location || 'N/A'}</span>
                      </div>
                      <div className="flex space-x-4 text-sm">
                        <span>Orders: {customer.total_orders}</span>
                        <span>Revenue: ₹{customer.revenue.toFixed(2)}</span>
                        <span>Rating: {customer.rating}/5</span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleViewDetails(customer)}>
                        View Details
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEditCustomer(customer)}>
                        Edit
                      </Button>
                      <Button size="sm" onClick={() => handleNewOrder(customer)}>
                        New Order
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleContact(customer)}>
                        Contact
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <div className="grid gap-4">
            {filteredOrders.map((order) => {
              const customer = customers.find(c => c.id === order.customer_id);
              return (
                <Card key={order.id}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-lg font-semibold">{order.order_number}</h3>
                          <Badge className={getStatusColor(order.status)}>
                            {order.status}
                          </Badge>
                          <Badge className={getPriorityColor(order.priority)}>
                            {order.priority}
                          </Badge>
                        </div>
                        <p className="text-gray-600">Customer: {customer?.name || 'Unknown'}</p>
                        <div className="flex space-x-4 text-sm text-gray-500">
                          <span>💰 ₹{order.total_amount.toFixed(2)}</span>
                          <span>📅 {order.expected_delivery ? new Date(order.expected_delivery).toLocaleDateString() : 'No delivery date'}</span>
                          <span>🕒 {new Date(order.created_at).toLocaleDateString()}</span>
                        </div>
                        {order.notes && (
                          <p className="text-sm text-gray-600 mt-2">Notes: {order.notes.substring(0, 100)}...</p>
                        )}
                      </div>
                      <div className="flex space-x-2">
                        <Button size="sm" onClick={() => handleEditOrder(order)}>
                          Edit
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="tickets" className="space-y-4">
          <div className="grid gap-4">
            {filteredTickets.map((ticket) => (
              <Card key={ticket.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold">{ticket.subject}</h3>
                        <Badge className={getStatusColor(ticket.status)}>
                          {ticket.status}
                        </Badge>
                        <Badge className={getPriorityColor(ticket.priority)}>
                          {ticket.priority}
                        </Badge>
                      </div>
                      <p className="text-gray-600">Customer: {ticket.customer_name}</p>
                      <div className="flex space-x-4 text-sm text-gray-500">
                        <span>Ticket: {ticket.ticket_number}</span>
                        <span>Category: {ticket.category}</span>
                        <span>Assignee: {ticket.assignee || 'Unassigned'}</span>
                      </div>
                      <div className="text-sm text-gray-500">
                        Created: {new Date(ticket.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleViewTicketDetails(ticket)}>
                        View Details
                      </Button>
                      <Button size="sm" onClick={() => handleEditTicket(ticket)}>
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="interactions" className="space-y-4">
          <div className="grid gap-4">
            {filteredInteractions.map((interaction) => (
              <Card key={interaction.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">{interaction.subject}</h3>
                      <p className="text-gray-600">Customer: {interaction.customer_name}</p>
                      <div className="flex space-x-4 text-sm text-gray-500">
                        <span>Type: {interaction.interaction_type}</span>
                        <span>Assignee: {interaction.assignee || 'Unassigned'}</span>
                        <span>Duration: {interaction.duration_minutes || 'N/A'} minutes</span>
                      </div>
                      <div className="text-sm text-gray-500">
                        Date: {new Date(interaction.created_at).toLocaleDateString()}
                      </div>
                      {interaction.notes && (
                        <p className="text-sm text-gray-600 mt-2">Notes: {interaction.notes.substring(0, 100)}...</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleViewInteractionDetails(interaction)}>
                        View Details
                      </Button>
                      <Button size="sm" onClick={() => handleEditInteraction(interaction)}>
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <AddCustomerModal
        open={showAddCustomer}
        onOpenChange={setShowAddCustomer}
        onSubmit={createCustomer}
      />

      <AddTicketModal
        open={showAddTicket}
        onOpenChange={setShowAddTicket}
        customers={customers}
        onSubmit={createTicket}
      />

      <AddInteractionModal
        open={showAddInteraction}
        onOpenChange={setShowAddInteraction}
        customers={customers}
        onSubmit={createInteraction}
      />

      <CustomerDetailsModal
        open={showCustomerDetails}
        onOpenChange={setShowCustomerDetails}
        customer={selectedCustomer}
        onCreateOrder={(customer) => handleNewOrder(customer)}
        onSendEmail={(customer) => handleContact(customer, 'email')}
        onScheduleCall={(customer) => handleContact(customer, 'phone')}
      />

      <NewOrderModal
        open={showNewOrder}
        onOpenChange={setShowNewOrder}
        customer={selectedCustomer}
        onOrderCreated={handleOrderCreated}
      />

      <ContactModal
        open={showContact}
        onOpenChange={(open) => {
          setShowContact(open);
          if (!open) setContactMethodPref(null);
        }}
        customer={selectedCustomer}
        initialMethod={contactMethodPref ?? 'email'}
        onCreateInteraction={createInteraction}
      />

      <UpdateTicketModal
        open={showUpdateTicket}
        onOpenChange={setShowUpdateTicket}
        ticket={selectedTicket}
        onSubmit={updateTicket}
      />

      <TicketDetailsModal
        open={showTicketDetails}
        onOpenChange={setShowTicketDetails}
        ticket={selectedTicket}
        onUpdateClick={handleUpdateTicketFromDetails}
      />

      <UpdateOrderModal
        open={showUpdateOrder}
        onOpenChange={setShowUpdateOrder}
        order={selectedOrder}
        onSubmit={updateOrder}
      />

      <InteractionDetailsModal
        open={showInteractionDetails}
        onOpenChange={setShowInteractionDetails}
        interaction={selectedInteraction}
      />

      <EditCustomerModal
        open={showEditCustomer}
        onOpenChange={setShowEditCustomer}
        customer={selectedCustomer}
        onSubmit={updateCustomer}
      />

      <EditInteractionModal
        open={showEditInteraction}
        onOpenChange={setShowEditInteraction}
        interaction={selectedInteraction}
        onSubmit={updateInteraction}
      />
    </div>
  );
};

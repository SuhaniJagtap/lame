
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  CreditCard, 
  DollarSign, 
  FileText, 
  Calendar, 
  Download,
  Users,
  Package,
  Check,
  Clock,
  TrendingUp,
  Plus,
  Loader2
} from 'lucide-react';
import { 
  useSubscription, 
  useBillingHistory, 
  useSubscriptionPlans, 
  useCurrentSubscription 
} from '@/hooks/useSubscription';

export const BillingModule = () => {
  const [activeTab, setActiveTab] = useState('subscription');
  
  const { checkSubscription, createCheckout, openCustomerPortal } = useSubscription();
  const { data: billingHistory = [], isLoading: historyLoading } = useBillingHistory();
  const { data: availablePlans = [], isLoading: plansLoading } = useSubscriptionPlans();
  const { data: currentSub, refetch: refetchSubscription } = useCurrentSubscription();

  // Check subscription on component mount
  useEffect(() => {
    checkSubscription.mutate(undefined, {
      onSuccess: () => {
        refetchSubscription();
      },
      onError: (error) => {
        console.error('Failed to check subscription:', error);
      }
    });
  }, []);

  const currentPlan = currentSub ? {
    name: `${currentSub.subscription_tier || 'Free'} Plan`,
    price: availablePlans.find(p => p.name === currentSub.subscription_tier)?.price || 0,
    currency: '₹',
    billingCycle: 'monthly',
    nextBilling: currentSub.subscription_end ? new Date(currentSub.subscription_end).toLocaleDateString() : 'N/A',
    status: currentSub.subscribed ? 'Active' : 'Inactive',
    features: availablePlans.find(p => p.name === currentSub.subscription_tier)?.features || [],
    usage: {
      vehicles: 47,
      vehicleLimit: 50,
      users: 25,
      userLimit: 70,
      storage: '45 GB',
      storageLimit: '100 GB'
    }
  } : null;

  const usageMetrics = currentPlan ? [
    {
      title: 'Vehicle Utilization',
      value: `${currentPlan.usage.vehicles}/${currentPlan.usage.vehicleLimit}`,
      percentage: (currentPlan.usage.vehicles / currentPlan.usage.vehicleLimit) * 100,
      icon: Package
    },
    {
      title: 'User Accounts',
      value: `${currentPlan.usage.users}/${currentPlan.usage.userLimit}`,
      percentage: (currentPlan.usage.users / currentPlan.usage.userLimit) * 100,
      icon: Users
    },
    {
      title: 'Storage Used',
      value: `${currentPlan.usage.storage}/${currentPlan.usage.storageLimit}`,
      percentage: 45,
      icon: FileText
    }
  ] : [];

  const handleCreateCheckout = async (planId: string) => {
    try {
      const result = await createCheckout.mutateAsync(planId);
      if (result.url) {
        window.open(result.url, '_blank');
      }
    } catch (error) {
      toast.error('Failed to create checkout session');
      console.error('Checkout error:', error);
    }
  };

  const handleManageSubscription = async () => {
    try {
      await openCustomerPortal.mutateAsync();
    } catch (error) {
      toast.error('Failed to open customer portal');
      console.error('Portal error:', error);
    }
  };

  const handleDownloadInvoice = async (invoiceUrl: string | null) => {
    if (!invoiceUrl) {
      toast.error('Invoice URL not available');
      return;
    }
    
    try {
      window.open(invoiceUrl, '_blank');
    } catch (error) {
      toast.error('Failed to download invoice');
    }
  };

  const handleRefreshSubscription = async () => {
    try {
      await checkSubscription.mutateAsync();
      await refetchSubscription();
      toast.success('Subscription status updated');
    } catch (error) {
      toast.error('Failed to refresh subscription status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!currentPlan) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading billing information...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Billing & Subscription</h1>
          <p className="text-gray-600 mt-2">Manage your subscription, billing, and usage</p>
        </div>
        <div className="flex space-x-3">
          <Button 
            onClick={handleManageSubscription}
            disabled={openCustomerPortal.isPending}
            className="flex items-center space-x-2"
          >
            {openCustomerPortal.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>Manage Payment</span>
          </Button>
          <Button 
            variant="outline" 
            onClick={handleRefreshSubscription}
            disabled={checkSubscription.isPending}
            className="flex items-center space-x-2"
          >
            {checkSubscription.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Refresh Status</span>
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'subscription', label: 'Current Plan', icon: CreditCard },
            { id: 'billing', label: 'Billing History', icon: FileText },
            { id: 'plans', label: 'Change Plan', icon: Package }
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

      {/* Current Subscription Tab */}
      {activeTab === 'subscription' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Current Plan Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Current Subscription</CardTitle>
                  <Badge className={getStatusColor(currentPlan.status)}>
                    {currentPlan.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">{currentPlan.name}</h3>
                    <p className="text-gray-600">Perfect for growing logistics companies</p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-blue-600">
                      {currentPlan.currency}{(currentPlan.price / 100).toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-600">per {currentPlan.billingCycle}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <h4 className="font-semibold mb-3">Plan Features</h4>
                    <ul className="space-y-2">
                      {currentPlan.features.map((feature, index) => (
                        <li key={index} className="flex items-center space-x-2 text-sm">
                          <Check className="w-4 h-4 text-green-500" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3">Billing Information</h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Next billing date:</span>
                        <span className="font-medium">{currentPlan.nextBilling}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Billing cycle:</span>
                        <span className="font-medium capitalize">{currentPlan.billingCycle}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Auto-renewal:</span>
                        <span className="font-medium text-green-600">
                          {currentPlan.status === 'Active' ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-3 pt-4 border-t">
                  <Button 
                    onClick={handleManageSubscription}
                    disabled={openCustomerPortal.isPending}
                  >
                    {openCustomerPortal.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Manage Subscription
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={handleManageSubscription}
                    disabled={openCustomerPortal.isPending}
                  >
                    Update Payment Method
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={handleManageSubscription}
                    disabled={openCustomerPortal.isPending}
                  >
                    Cancel Subscription
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Usage Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Usage Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {usageMetrics.map((metric, index) => {
                    const IconComponent = metric.icon;
                    return (
                      <div key={index} className="text-center">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <IconComponent className="w-8 h-8 text-blue-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900 mb-1">{metric.title}</h3>
                        <p className="text-2xl font-bold text-blue-600 mb-2">{metric.value}</p>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${metric.percentage}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{metric.percentage.toFixed(0)}% used</p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <DollarSign className="w-8 h-8 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-green-600">
                      ₹{billingHistory.reduce((sum, item) => sum + item.amount, 0) / 100}
                    </div>
                    <div className="text-sm text-green-700">Total Paid This Year</div>
                  </div>

                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-blue-600">94%</div>
                    <div className="text-sm text-blue-700">Plan Utilization</div>
                  </div>

                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <Calendar className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-purple-600">{billingHistory.length}</div>
                    <div className="text-sm text-purple-700">Total Invoices</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Billing History Tab */}
      {activeTab === 'billing' && (
        <Card>
          <CardHeader>
            <CardTitle>Billing History</CardTitle>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="ml-2">Loading billing history...</span>
              </div>
            ) : billingHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No billing history found
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left p-3 font-medium text-gray-900">Invoice ID</th>
                      <th className="text-left p-3 font-medium text-gray-900">Date</th>
                      <th className="text-left p-3 font-medium text-gray-900">Period</th>
                      <th className="text-left p-3 font-medium text-gray-900">Amount</th>
                      <th className="text-left p-3 font-medium text-gray-900">Payment Method</th>
                      <th className="text-left p-3 font-medium text-gray-900">Status</th>
                      <th className="text-left p-3 font-medium text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billingHistory.map((invoice) => (
                      <tr key={invoice.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="p-3 font-medium text-blue-600">{invoice.invoice_id}</td>
                        <td className="p-3 text-gray-600">
                          {new Date(invoice.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-3 text-gray-600">
                          {new Date(invoice.billing_period_start).toLocaleDateString()} - {new Date(invoice.billing_period_end).toLocaleDateString()}
                        </td>
                        <td className="p-3 font-medium text-gray-900">
                          ₹{(invoice.amount / 100).toLocaleString()}
                        </td>
                        <td className="p-3 text-gray-600">{invoice.payment_method || 'N/A'}</td>
                        <td className="p-3">
                          <Badge className={getStatusColor(invoice.status)}>
                            {invoice.status}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleDownloadInvoice(invoice.invoice_url)}
                            className="flex items-center space-x-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>Download</span>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Change Plan Tab */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plansLoading ? (
            <div className="col-span-3 flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="ml-2">Loading subscription plans...</span>
            </div>
          ) : (
            availablePlans.map((plan) => {
              const isCurrent = currentSub?.subscription_tier === plan.name;
              const isRecommended = plan.name === 'Professional';
              
              return (
                <Card 
                  key={plan.id} 
                  className={`relative ${isCurrent ? 'border-blue-500 border-2' : ''} ${isRecommended ? 'scale-105 shadow-lg' : ''}`}
                >
                  {isRecommended && (
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <Badge className="bg-blue-600 text-white px-3 py-1">Recommended</Badge>
                    </div>
                  )}
                  {isCurrent && (
                    <div className="absolute -top-3 right-4">
                      <Badge className="bg-green-600 text-white px-3 py-1">Current Plan</Badge>
                    </div>
                  )}
                  
                  <CardHeader>
                    <CardTitle className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{plan.name}</div>
                      <div className="text-3xl font-bold text-blue-600 mt-2">
                        ₹{(plan.price / 100).toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">per {plan.interval}</div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center space-x-2">
                          <Check className="w-4 h-4 text-green-500" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    
                    <Button 
                      className="w-full" 
                      variant={isCurrent ? "outline" : "default"}
                      disabled={isCurrent || createCheckout.isPending}
                      onClick={() => handleCreateCheckout(plan.id)}
                    >
                      {createCheckout.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      {isCurrent ? 'Current Plan' : 'Choose Plan'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

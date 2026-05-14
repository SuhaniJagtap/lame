import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  TrendingUp,
  Database,
  Activity
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface DataHealthMetric {
  category: string;
  metric: string;
  value: number;
  status: string;
  recommendation: string;
}

interface DataHealthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DataHealthModal: React.FC<DataHealthModalProps> = ({ isOpen, onClose }) => {
  const [healthMetrics, setHealthMetrics] = useState<DataHealthMetric[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchHealthData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('check_data_health');
      if (error) throw error;
      setHealthMetrics(data || []);
    } catch (error) {
      console.error('Error fetching health data:', error);
      toast.error('Failed to fetch data health metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHealthData();
    }
  }, [isOpen]);

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'good':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'needs attention':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'critical':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Activity className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'good':
        return 'bg-green-100 text-green-800';
      case 'needs attention':
        return 'bg-yellow-100 text-yellow-800';
      case 'critical':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const groupedMetrics = healthMetrics.reduce((acc, metric) => {
    if (!acc[metric.category]) {
      acc[metric.category] = [];
    }
    acc[metric.category].push(metric);
    return acc;
  }, {} as Record<string, DataHealthMetric[]>);

  const overallHealth = healthMetrics.length > 0 
    ? healthMetrics.every(m => m.status === 'Good') 
      ? 'Excellent' 
      : healthMetrics.some(m => m.status === 'Critical')
        ? 'Critical'
        : 'Needs Attention'
    : 'Unknown';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Database className="w-6 h-6 text-blue-600" />
            <span>Data Health Dashboard</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchHealthData}
              disabled={loading}
              className="ml-auto"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Refresh
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Overall Health Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5" />
                <span>Overall System Health</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                <div className={`px-4 py-2 rounded-lg font-semibold text-lg ${
                  overallHealth === 'Excellent' ? 'bg-green-100 text-green-800' :
                  overallHealth === 'Critical' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {overallHealth}
                </div>
                <div className="text-sm text-gray-600">
                  {healthMetrics.length} metrics analyzed • 
                  {healthMetrics.filter(m => m.status === 'Good').length} healthy • 
                  {healthMetrics.filter(m => m.status !== 'Good').length} need attention
                </div>
              </div>
            </CardContent>
          </Card>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin mr-2" />
              <span>Analyzing data health...</span>
            </div>
          ) : (
            Object.entries(groupedMetrics).map(([category, metrics]) => (
              <Card key={category}>
                <CardHeader>
                  <CardTitle className="text-lg">{category}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {metrics.map((metric, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            {getStatusIcon(metric.status)}
                            <h4 className="font-medium">{metric.metric}</h4>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-2xl font-bold text-gray-900">
                              {metric.value}
                            </span>
                            <Badge className={getStatusColor(metric.status)}>
                              {metric.status}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                          💡 {metric.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}

          {healthMetrics.length === 0 && !loading && (
            <Card>
              <CardContent className="p-8 text-center">
                <Database className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Health Data Available</h3>
                <p className="text-gray-600 mb-4">
                  Click refresh to analyze your system's data health.
                </p>
                <Button onClick={fetchHealthData}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Analyze Data Health
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
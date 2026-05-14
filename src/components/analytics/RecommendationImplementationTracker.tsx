import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  Clock, 
  PlayCircle, 
  XCircle,
  TrendingUp,
  Target,
  DollarSign
} from 'lucide-react';
import { useRecommendationImplementations } from '@/hooks/useRecommendationImplementations';

type StatusFilter = 'planned' | 'in_progress' | 'completed' | 'abandoned' | null;

export const RecommendationImplementationTracker: React.FC = () => {
  const { implementations, loading, getAccuracyMetrics, getByStatus } = useRecommendationImplementations();
  const metrics = getAccuracyMetrics();
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>(null);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'in_progress':
        return <PlayCircle className="w-4 h-4 text-blue-500" />;
      case 'planned':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'abandoned':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'planned':
        return 'bg-yellow-100 text-yellow-800';
      case 'abandoned':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading implementation tracker...</p>
        </CardContent>
      </Card>
    );
  }

  const planned = getByStatus('planned').length;
  const inProgress = getByStatus('in_progress').length;
  const completed = getByStatus('completed').length;
  const abandoned = getByStatus('abandoned').length;

  const handleStatusClick = (status: StatusFilter) => {
    // Toggle: if clicking the same status, clear filter
    setSelectedStatus(selectedStatus === status ? null : status);
  };

  // Get filtered implementations based on selected status
  const filteredImplementations = selectedStatus 
    ? getByStatus(selectedStatus)
    : implementations;

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card 
          className={`border-l-4 border-l-yellow-500 cursor-pointer transition-all hover:shadow-lg ${
            selectedStatus === 'planned' ? 'ring-2 ring-yellow-500 shadow-lg' : ''
          }`}
          onClick={() => handleStatusClick('planned')}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Planned</span>
              <Clock className="w-4 h-4 text-yellow-500" />
            </div>
            <p className="text-2xl font-bold">{planned}</p>
          </CardContent>
        </Card>

        <Card 
          className={`border-l-4 border-l-blue-500 cursor-pointer transition-all hover:shadow-lg ${
            selectedStatus === 'in_progress' ? 'ring-2 ring-blue-500 shadow-lg' : ''
          }`}
          onClick={() => handleStatusClick('in_progress')}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">In Progress</span>
              <PlayCircle className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold">{inProgress}</p>
          </CardContent>
        </Card>

        <Card 
          className={`border-l-4 border-l-green-500 cursor-pointer transition-all hover:shadow-lg ${
            selectedStatus === 'completed' ? 'ring-2 ring-green-500 shadow-lg' : ''
          }`}
          onClick={() => handleStatusClick('completed')}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Completed</span>
              <CheckCircle className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{completed}</p>
          </CardContent>
        </Card>

        <Card 
          className={`border-l-4 border-l-red-500 cursor-pointer transition-all hover:shadow-lg ${
            selectedStatus === 'abandoned' ? 'ring-2 ring-red-500 shadow-lg' : ''
          }`}
          onClick={() => handleStatusClick('abandoned')}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Abandoned</span>
              <XCircle className="w-4 h-4 text-red-500" />
            </div>
            <p className="text-2xl font-bold">{abandoned}</p>
          </CardContent>
        </Card>
      </div>

      {/* Accuracy Metrics */}
      {metrics.totalImplemented > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Implementation Success Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Average Accuracy</span>
                  <TrendingUp className="w-4 h-4 text-blue-500" />
                </div>
                <p className="text-3xl font-bold text-blue-600 mb-2">
                  {metrics.averageAccuracy.toFixed(1)}%
                </p>
                <Progress value={metrics.averageAccuracy} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  Based on {metrics.totalImplemented} completed implementations
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Expected Impact</span>
                  <DollarSign className="w-4 h-4 text-green-500" />
                </div>
                <p className="text-3xl font-bold text-green-600">
                  ₹{(metrics.totalExpectedImpact || 0).toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Projected monthly savings/revenue
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Actual Impact</span>
                  <CheckCircle className="w-4 h-4 text-purple-500" />
                </div>
                <p className="text-3xl font-bold text-purple-600">
                  ₹{(metrics.totalActualImpact || 0).toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Realized savings/revenue
                </p>
              </div>
            </div>

            <div className="mt-6 p-4 bg-accent/50 rounded-lg">
              <p className="text-sm font-medium mb-2">Success Rate</p>
              <div className="flex items-center gap-3">
                <Progress value={metrics.successRate} className="h-3 flex-1" />
                <span className="text-lg font-bold">{metrics.successRate.toFixed(1)}%</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Actual impact vs expected impact ratio
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Implementations */}
      {implementations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>
                {selectedStatus 
                  ? `${selectedStatus.replace('_', ' ').toUpperCase()} Implementations` 
                  : 'Recent Implementations'}
              </span>
              {selectedStatus && (
                <Badge 
                  variant="outline" 
                  className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => setSelectedStatus(null)}
                >
                  Clear Filter
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredImplementations.slice(0, selectedStatus ? undefined : 5).map((impl) => (
                <div
                  key={impl.id}
                  className="flex items-center justify-between p-3 bg-accent/30 rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1">
                    {getStatusIcon(impl.status)}
                    <div className="flex-1">
                      <p className="font-medium">{impl.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Expected: ₹{(impl.expected_impact_amount || 0).toLocaleString()}
                        {impl.actual_impact_amount && ` | Actual: ₹${impl.actual_impact_amount.toLocaleString()}`}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(impl.status)}>
                    {impl.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {implementations.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">No Implementations Yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Start tracking your optimization efforts by marking recommendations as planned or in progress.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
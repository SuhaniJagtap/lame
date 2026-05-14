import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle,
  Target,
  Zap,
  DollarSign,
  Info,
  Rocket,
  Wrench,
  Shield,
  Calendar,
  PlayCircle,
  XCircle,
  RotateCcw
} from 'lucide-react';
import { useRecommendationAnalytics } from '@/hooks/useRecommendationAnalytics';
import { useRecommendationImplementations } from '@/hooks/useRecommendationImplementations';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface CostOptimizationRecommendationsProps {
  className?: string;
}

export const CostOptimizationRecommendations: React.FC<CostOptimizationRecommendationsProps> = ({
  className
}) => {
  const { recommendations, analytics, loading, refetch } = useRecommendationAnalytics();
  const { createImplementation, updateImplementation, getImplementationStatus } = useRecommendationImplementations();
  const [selectedRecommendation, setSelectedRecommendation] = useState<typeof recommendations[0] | null>(null);

  const handleStatusChange = async (rec: typeof recommendations[0], newStatus: 'planned' | 'in_progress' | 'completed' | 'abandoned') => {
    try {
      await createImplementation({
        recommendation_id: rec.id,
        recommendation_type: rec.type,
        title: rec.title,
        description: rec.description,
        expected_impact_amount: rec.impact.amount,
        expected_impact_percentage: rec.impact.percentage,
        status: newStatus,
        confidence_score: rec.confidence,
        priority_score: rec.priorityScore,
        data_sources: rec.dataSources
      });
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const getStatusBadge = (rec: typeof recommendations[0]) => {
    const impl = getImplementationStatus(rec.id);
    if (!impl) return null;
    
    const statusConfig: Record<string, { label: string; className: string }> = {
      planned: { label: 'Planned', className: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
      in_progress: { label: 'In Progress', className: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' },
      completed: { label: 'Completed', className: 'bg-green-500/10 text-green-500 border-green-500/20' },
      abandoned: { label: 'Abandoned', className: 'bg-gray-500/10 text-gray-500 border-gray-500/20' }
    };
    
    const config = statusConfig[impl.status];
    return (
      <Badge variant="outline" className={`${config.className} border ml-2`}>
        {config.label}
      </Badge>
    );
  };

  const renderActionButtons = (rec: typeof recommendations[0]) => {
    const impl = getImplementationStatus(rec.id);
    
    if (!impl) {
      return (
        <Button 
          size="sm" 
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            handleStatusChange(rec, 'planned');
          }}
        >
          <Calendar className="w-3 h-3 mr-1" />
          Plan
        </Button>
      );
    }
    
    switch (impl.status) {
      case 'planned':
        return (
          <div className="flex gap-2">
            <Button 
              size="sm" 
              variant="default"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(rec, 'in_progress');
              }}
            >
              <PlayCircle className="w-3 h-3 mr-1" />
              Start
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(rec, 'abandoned');
              }}
            >
              <XCircle className="w-3 h-3 mr-1" />
              Abandon
            </Button>
          </div>
        );
        
      case 'in_progress':
        return (
          <div className="flex gap-2">
            <Button 
              size="sm" 
              variant="default"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(rec, 'completed');
              }}
            >
              <CheckCircle className="w-3 h-3 mr-1" />
              Complete
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(rec, 'abandoned');
              }}
            >
              <XCircle className="w-3 h-3 mr-1" />
              Abandon
            </Button>
          </div>
        );
        
      case 'completed':
        return (
          <div className="flex items-center gap-2 text-green-500">
            <CheckCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Completed</span>
          </div>
        );
        
      case 'abandoned':
        return (
          <Button 
            size="sm" 
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              handleStatusChange(rec, 'planned');
            }}
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            Retry
          </Button>
        );
        
      default:
        return null;
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-500/30">
            <AlertTriangle className="w-6 h-6 text-white" />
          </div>
        );
      case 'high':
        return (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/30">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
        );
      case 'medium':
        return (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center shadow-lg shadow-yellow-500/30">
            <Target className="w-6 h-6 text-white" />
          </div>
        );
      case 'low':
        return (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/30">
            <CheckCircle className="w-6 h-6 text-white" />
          </div>
        );
      default:
        return (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Zap className="w-6 h-6 text-white" />
          </div>
        );
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md shadow-red-500/30';
      case 'high':
        return 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/30';
      case 'medium':
        return 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-md shadow-yellow-500/30';
      case 'low':
        return 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-md shadow-green-500/30';
      default:
        return 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md shadow-blue-500/30';
    }
  };

  const getCardBorderColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'border-l-red-500 hover:shadow-red-500/20';
      case 'high':
        return 'border-l-orange-500 hover:shadow-orange-500/20';
      case 'medium':
        return 'border-l-yellow-500 hover:shadow-yellow-500/20';
      case 'low':
        return 'border-l-green-500 hover:shadow-green-500/20';
      default:
        return 'border-l-blue-500 hover:shadow-blue-500/20';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'cost_reduction':
        return <TrendingDown className="w-4 h-4 text-green-600" />;
      case 'growth':
        return <Rocket className="w-4 h-4 text-blue-600" />;
      case 'efficiency':
        return <Zap className="w-4 h-4 text-purple-600" />;
      case 'maintenance':
        return <Wrench className="w-4 h-4 text-orange-600" />;
      case 'risk_mitigation':
        return <Shield className="w-4 h-4 text-red-600" />;
      default:
        return <DollarSign className="w-4 h-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading recommendations...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className={`space-y-4 ${className}`}>
        <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
          <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2">
                <Target className="w-6 h-6 text-blue-600" />
                <span>Data-Driven Cost Optimization</span>
              </CardTitle>
              {analytics && (
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant="outline" className="gap-1">
                      <Info className="w-3 h-3" />
                      {recommendations.length} insights
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Based on {analytics.data_period} of data</p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {recommendations.length > 0 ? (
              <div className="space-y-4">
                {recommendations.map((rec) => (
                  <Card 
                    key={rec.id} 
                    className={`border-l-4 ${getCardBorderColor(rec.severity)} hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1`}
                    onClick={() => setSelectedRecommendation(rec)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3 flex-1">
                          {getSeverityIcon(rec.severity)}
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg mb-1">{rec.title}</h4>
                            <p className="text-sm text-muted-foreground">{rec.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge className={getSeverityColor(rec.severity)}>
                            {rec.severity.toUpperCase()}
                          </Badge>
                          <Tooltip>
                            <TooltipTrigger>
                              <div className="flex items-center space-x-1 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
                                {getTypeIcon(rec.type)}
                                <span className="text-xs font-medium capitalize">
                                  {rec.type.replace('_', ' ')}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs">Recommendation Type</p>
                            </TooltipContent>
                          </Tooltip>
                          {getStatusBadge(rec)}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                        <div className="bg-gradient-to-br from-emerald-500 to-green-600 p-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                          <div className="text-xs text-white/80 mb-1 font-medium">
                            {rec.impact.type === 'cost' ? '💰 Savings' : rec.impact.type === 'revenue' ? '📈 Revenue' : '📊 Margin'}
                          </div>
                          <div className="text-2xl font-bold text-white">
                            ₹{rec.impact.amount.toLocaleString()}
                          </div>
                          <div className="text-xs text-white/90 font-semibold mt-1">
                            {rec.impact.percentage.toFixed(1)}% impact per month
                          </div>
                        </div>
                        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                          <div className="text-xs text-white/80 mb-1 font-medium">⏱️ Timeline</div>
                          <div className="text-xl font-bold text-white">
                            {rec.estimatedTimeToImplement}
                          </div>
                          <div className="text-xs text-white/90 mt-1">to implement</div>
                        </div>
                        <div className="bg-gradient-to-br from-purple-500 to-pink-600 p-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                          <div className="text-xs text-white/80 mb-1 font-medium">🎯 Confidence</div>
                          <div className="text-2xl font-bold text-white">
                            {rec.confidence}%
                          </div>
                          <div className="text-xs text-white/90 mt-1">accuracy score</div>
                        </div>
                        <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                          <div className="text-xs text-white/80 mb-1 font-medium">⚡ Priority</div>
                          <div className="text-2xl font-bold text-white">
                            {rec.priorityScore.toFixed(0)}
                          </div>
                          <div className="text-xs text-white/90 mt-1">importance level</div>
                        </div>
                      </div>

                      <div className="mb-4">
                        <h5 className="font-medium mb-2 flex items-center gap-2">
                          Action Items
                          <Badge variant="outline" className="text-xs">
                            {rec.actionItems.length} steps
                          </Badge>
                        </h5>
                        <ul className="space-y-2">
                          {rec.actionItems.slice(0, 3).map((item, idx) => (
                            <li key={idx} className="flex items-start space-x-2 text-sm">
                              <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="flex-1">{item}</span>
                            </li>
                          ))}
                          {rec.actionItems.length > 3 && (
                            <li className="text-sm text-muted-foreground pl-6">
                              +{rec.actionItems.length - 3} more action items...
                            </li>
                          )}
                        </ul>
                      </div>

                        <div className="flex items-center justify-between pt-3 border-t">
                          <div className="flex items-center gap-3">
                            <Tooltip>
                              <TooltipTrigger>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Info className="w-3 h-3" />
                                  <span>Based on {rec.dataSources.length} data sources</span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-xs space-y-1">
                                  {rec.dataSources.map((source, idx) => (
                                    <p key={idx}>• {source}</p>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                            {analytics?.generated_at && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Calendar className="w-3 h-3" />
                                <span>Generated: {new Date(analytics.generated_at).toLocaleDateString()}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex space-x-2">
                          {renderActionButtons(rec)}
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRecommendation(rec);
                            }}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">
                  No Recommendations Yet
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Collect more operational data (trips, fuel, maintenance) to receive intelligent,
                  data-driven optimization recommendations tailored to your fleet.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail Modal */}
        <Dialog open={!!selectedRecommendation} onOpenChange={() => setSelectedRecommendation(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            {selectedRecommendation && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3 mb-2">
                    {getSeverityIcon(selectedRecommendation.severity)}
                    <DialogTitle className="text-2xl">{selectedRecommendation.title}</DialogTitle>
                  </div>
                  <DialogDescription className="text-base">
                    {selectedRecommendation.description}
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-6 py-4">
                  {/* Impact Section */}
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <DollarSign className="w-5 h-5" />
                      Expected Impact
                    </h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border">
                        <p className="text-sm text-muted-foreground mb-1">
                          {selectedRecommendation.impact.type === 'cost' ? 'Monthly Savings' : 
                           selectedRecommendation.impact.type === 'revenue' ? 'Revenue Increase' : 'Margin Improvement'}
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          ₹{selectedRecommendation.impact.amount.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {selectedRecommendation.impact.percentage.toFixed(1)}% improvement
                        </p>
                      </div>
                      <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg border">
                        <p className="text-sm text-muted-foreground mb-1">Confidence Score</p>
                        <p className="text-2xl font-bold text-purple-600">
                          {selectedRecommendation.confidence}%
                        </p>
                        <p className="text-xs text-muted-foreground">Data reliability</p>
                      </div>
                      <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border">
                        <p className="text-sm text-muted-foreground mb-1">Priority Score</p>
                        <p className="text-2xl font-bold text-blue-600">
                          {selectedRecommendation.priorityScore.toFixed(0)}
                        </p>
                        <p className="text-xs text-muted-foreground">Implementation priority</p>
                      </div>
                    </div>
                  </div>

                  {/* Action Items */}
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Action Items
                    </h4>
                    <ul className="space-y-3">
                      {selectedRecommendation.actionItems.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3 p-3 bg-accent/50 rounded-lg">
                          <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
                            {idx + 1}
                          </div>
                          <span className="flex-1 pt-0.5">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Data Sources */}
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Info className="w-5 h-5" />
                      Data Sources
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedRecommendation.dataSources.map((source, idx) => (
                        <div key={idx} className="p-3 bg-muted rounded-lg text-sm">
                          • {source}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border">
                    <h4 className="font-semibold mb-2">Implementation Timeline</h4>
                    <p className="text-lg font-bold text-blue-600">
                      {selectedRecommendation.estimatedTimeToImplement}
                    </p>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
};
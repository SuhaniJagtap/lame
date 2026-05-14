import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  History, 
  TrendingUp, 
  AlertTriangle,
  Calendar,
  ChevronRight,
  Target,
  CheckCircle2
} from 'lucide-react';
import { useRecommendationHistory } from '@/hooks/useRecommendationHistory';
import { useRecommendationImplementations } from '@/hooks/useRecommendationImplementations';
import { useRecommendationAnalytics } from '@/hooks/useRecommendationAnalytics';
import { CostOptimizationRecommendations } from '@/components/analytics/CostOptimizationRecommendations';
export const RecommendationHistoryViewer: React.FC = () => {
  const { history, currentRecommendations, loading, getHistoryGroupedByDate } = useRecommendationHistory();
  const { getImplementationStatus } = useRecommendationImplementations();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { recommendations } = useRecommendationAnalytics();
  const groupedHistory = getHistoryGroupedByDate();
  const dates = Object.keys(groupedHistory).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'growth': return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'cost_reduction': return <Target className="w-4 h-4 text-blue-600" />;
      case 'efficiency': return <TrendingUp className="w-4 h-4 text-purple-600" />;
      case 'maintenance': return <AlertTriangle className="w-4 h-4 text-orange-600" />;
      default: return <Target className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading recommendation history...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Recommendation History & Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="current" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="current">
                Current ({recommendations.length})
              </TabsTrigger>
              <TabsTrigger value="history">
                History ({dates.length} generations)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="current" className="space-y-3 mt-4">
              {recommendations.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">No Current Recommendations</h3>
                  <p className="text-muted-foreground">
                    Recommendations will be generated based on your fleet data
                  </p>
                </div>
              ) : (
                <CostOptimizationRecommendations />
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-4 mt-4">
              {dates.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">No History Yet</h3>
                  <p className="text-muted-foreground">
                    Historical recommendations will appear here
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {dates.map((date) => {
                    const recs = groupedHistory[date];
                    const isExpanded = selectedDate === date;

                    return (
                      <Card key={date} className="overflow-hidden">
                        <button
                          onClick={() => setSelectedDate(isExpanded ? null : date)}
                          className="w-full p-4 flex items-center justify-between hover:bg-accent/50 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-primary" />
                            <div>
                              <p className="font-medium">{date}</p>
                              <p className="text-sm text-muted-foreground">
                                {recs.length} recommendations
                              </p>
                            </div>
                          </div>
                          <ChevronRight 
                            className={`w-5 h-5 transition-transform ${
                              isExpanded ? 'rotate-90' : ''
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <div className="p-4 pt-0 space-y-2 border-t">
                            {recs.map((rec) => (
                              <div
                                key={rec.id}
                                className="p-3 bg-accent/30 rounded-lg"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    {getTypeIcon(rec.recommendation_type)}
                                    <p className="font-medium text-sm">{rec.title}</p>
                                  </div>
                                  <Badge className={getSeverityColor(rec.severity)}>
                                    {rec.severity}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mb-2">
                                  Impact: ₹{rec.impact_amount.toLocaleString()} | 
                                  Confidence: {rec.confidence_score}%
                                </p>
                                {!rec.is_current && rec.superseded_at && (
                                  <Badge variant="outline" className="text-xs">
                                    Superseded on {new Date(rec.superseded_at).toLocaleDateString()}
                                  </Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

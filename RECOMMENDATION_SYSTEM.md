# Smart Weekly Recommendation System

## Overview
This system automatically generates data-driven cost optimization and growth recommendations on a weekly basis. It analyzes fleet data, tracks implementation progress, and maintains historical records.

## Features

### 1. **Automated Weekly Generation**
- Recommendations are generated automatically based on real fleet data
- Priority-based ordering using a smart scoring algorithm
- Confidence scores calculated from data completeness

### 2. **Smart Duplicate Management**
- Previous recommendations are marked as "superseded" when new ones are generated
- Existing implementations are preserved and tracked separately
- Historical data is maintained for progress tracking

### 3. **Accurate Metrics**
- **Revenue Impact**: Calculated based on actual fleet performance
- **Confidence Score**: 0-100 scale based on data quality and recency
- **Priority Score**: Weighted algorithm considering impact, confidence, and urgency
- **Timeline**: Realistic implementation timeframes

### 4. **Recommendation Types**

#### Growth Opportunities
- Idle vehicle utilization
- Fleet expansion recommendations
- Market demand analysis

#### Cost Reduction
- Fuel optimization (price variance, bulk contracts)
- Preventive vs corrective maintenance balance
- Operating cost reduction

#### Efficiency Improvements
- Profit margin optimization
- Vehicle utilization enhancement
- Route optimization

#### Maintenance
- Preventive maintenance scheduling
- Equipment health monitoring
- Downtime reduction

### 5. **Implementation Tracking**
- Track recommendations through statuses: Planned → In Progress → Completed
- Record actual vs expected impact
- Calculate accuracy metrics for continuous improvement

### 6. **Historical View**
- View all past recommendations grouped by date
- See which recommendations were superseded and when
- Track implementation progress over time

## How It Works

### Data Collection
The system analyzes:
- Fleet utilization (idle vehicles, active vehicles, trip frequency)
- Cost breakdown (maintenance types, fuel costs)
- Fuel metrics (price variance, consumption patterns)
- Performance metrics (trip profitability, margins, revenue)

### Priority Calculation
```
Priority Score = (Impact × 0.4) + (Confidence × 0.3) + (Urgency × 0.3)
```

### Confidence Calculation
Based on:
- Number of trips analyzed (max 30 points)
- Fuel entry data quality (max 25 points)
- Maintenance event history (max 20 points)
- Data recency (max 15 points)
- Margin variance stability (max 10 points)

## Setting Up Weekly Generation

### Option 1: Supabase Cron (Recommended)

1. Enable the `pg_cron` extension in your Supabase project
2. Run this SQL to set up weekly generation (every Monday at 9 AM):

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule weekly recommendation generation
SELECT cron.schedule(
  'weekly-recommendation-generation',
  '0 9 * * 1', -- Every Monday at 9 AM
  $$
  -- Loop through all active companies and generate recommendations
  DO $$
  DECLARE
    company_record RECORD;
  BEGIN
    FOR company_record IN 
      SELECT DISTINCT company_id 
      FROM user_credentials 
      WHERE company_id IS NOT NULL AND is_active = true
    LOOP
      -- Call the edge function for each company
      PERFORM net.http_post(
        url := 'https://srkvgkxqkkbexuolysqn.supabase.co/functions/v1/generate-recommendations',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer YOUR_ANON_KEY'
        ),
        body := jsonb_build_object(
          'company_id', company_record.company_id
        )
      );
    END LOOP;
  END;
  $$;
  $$
);

-- Check scheduled jobs
SELECT * FROM cron.job;

-- View job run history
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
```

### Option 2: Manual Trigger

You can also trigger generation manually:

```typescript
const { data, error } = await supabase.functions.invoke('generate-recommendations', {
  body: { session_token: yourSessionToken }
});
```

## UI Components

### 1. ProfitabilityDashboard
Main analytics dashboard showing:
- Current recommendations with smart insights
- Implementation tracker
- Historical recommendations

### 2. RecommendationImplementationTracker
Track recommendation progress:
- Filter by status (Planned, In Progress, Completed, Abandoned)
- View success metrics and accuracy
- See actual vs expected impact

### 3. RecommendationHistoryViewer
View historical data:
- **Current Tab**: Active recommendations sorted by priority
- **History Tab**: All past recommendation generations
- Implementation status badges
- Confidence and impact metrics

## Database Schema

### recommendation_history
Stores all generated recommendations:
- `recommendation_id`: Unique identifier for the recommendation type
- `recommendation_type`: growth | cost_reduction | efficiency | maintenance
- `title`, `description`: Human-readable content
- `severity`: critical | high | medium | low
- `impact_type`: cost | revenue | margin
- `impact_amount`, `impact_percentage`: Expected financial impact
- `confidence_score`: Data-based confidence (0-100)
- `priority_score`: Calculated priority for ordering
- `action_items`: Array of actionable steps
- `data_sources`: Array of data points used
- `estimated_time_to_implement`: Timeline estimate
- `is_current`: Boolean flag for active recommendations
- `superseded_at`: Timestamp when replaced

### recommendation_implementations
Tracks implementation progress:
- Links to `recommendation_id`
- Status tracking (planned → in_progress → completed)
- Actual vs expected impact comparison
- Implementation and completion dates
- Notes and assignments

## Best Practices

1. **Data Quality**: Ensure regular updates to:
   - Fuel entries
   - Maintenance records
   - Trip profitability data
   - Vehicle status

2. **Implementation Tracking**: 
   - Mark recommendations as "planned" when starting
   - Update to "in_progress" during execution
   - Record actual impact when completing

3. **Review Cadence**:
   - Review new recommendations weekly
   - Update implementation status regularly
   - Analyze accuracy metrics monthly

4. **Action on High Priority**:
   - Focus on high/critical severity first
   - Consider confidence score (>70% is reliable)
   - Implement quick wins (2-4 weeks timeline)

## Future Enhancements

- Email notifications for new recommendations
- Custom recommendation rules
- Integration with task management
- Predictive trend analysis
- ROI forecasting
- Mobile app notifications

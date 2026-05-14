# Route Planning & Trip Tracking Setup

This document explains how to set up and use the new Google Maps integration for route planning and GPS trip tracking.

## Features

### 1. Route Planning
- Compute optimal driving routes between origin and destination
- Get real-time ETA and distance calculations
- Visualize routes on an interactive Google Map
- Support for waypoints (future enhancement)

### 2. Trip Tracking
- Upload GPS tracking data (CSV format)
- Snap GPS points to actual roads using Google Roads API
- Visualize historical trip paths
- Reconstruct accurate route history

## Setup Instructions

### 1. Add Google Maps API Key to Supabase Secrets

The edge functions need access to your Google Maps API Key. Add it as a Supabase secret:

1. Go to your Supabase project dashboard
2. Navigate to **Edge Functions** → **Secrets**
3. Add a new secret:
   - **Name**: `GOOGLE_MAPS_API_KEY`
   - **Value**: Your Google Maps API key (from `.env` file)

### 2. Deploy Edge Functions

Deploy the route planning edge functions:

```bash
# From your project root
supabase functions deploy compute-route
supabase functions deploy snap-to-roads
```

### 3. Enable Required Google Maps APIs

Make sure the following APIs are enabled in your Google Cloud Console:

1. **Directions API** - For route computation
2. **Roads API** - For snapping GPS points to roads
3. **Maps JavaScript API** - For map visualization

## Usage

### Route Planning

1. Navigate to **Routes & Tracking** from the sidebar
2. Click the **Route Planning** tab
3. Enter origin coordinates (latitude, longitude)
4. Enter destination coordinates (latitude, longitude)
5. Click **Compute Route**
6. View the route on the map with ETA and distance

### Trip Tracking

1. Navigate to **Routes & Tracking** from the sidebar
2. Click the **Trip Tracking** tab
3. Prepare your GPS data in CSV format:
   ```csv
   timestamp,lat,lng
   2025-01-01 08:00:00,28.7041,77.1025
   2025-01-01 08:05:00,28.7051,77.1035
   ```
4. Click **Upload GPS Data (CSV)**
5. Click **Snap to Roads** to reconstruct the actual route
6. View the original GPS path (gray) and snapped route (blue)

## GPS Data Format

The GPS tracking feature accepts CSV files with the following format:

- **Header row**: `timestamp,lat,lng`
- **timestamp**: ISO 8601 format (YYYY-MM-DD HH:MM:SS)
- **lat**: Latitude (decimal degrees)
- **lng**: Longitude (decimal degrees)
- **Minimum**: 2 GPS points required
- **Maximum**: 100 GPS points per upload

See `public/gps-sample.csv` for a sample file.

## API Endpoints

### Compute Route
- **Function**: `compute-route`
- **Method**: POST
- **Body**:
  ```json
  {
    "origin": { "lat": 28.7041, "lng": 77.1025 },
    "destination": { "lat": 28.5355, "lng": 77.3910 }
  }
  ```

### Snap to Roads
- **Function**: `snap-to-roads`
- **Method**: POST
- **Body**:
  ```json
  {
    "path": [
      { "lat": 28.7041, "lng": 77.1025 },
      { "lat": 28.7051, "lng": 77.1035 }
    ],
    "interpolate": true
  }
  ```

## Integration Details

- **Frontend**: React components with Google Maps JavaScript API
- **Backend**: Supabase Edge Functions (Deno runtime)
- **APIs Used**:
  - Google Maps Directions API
  - Google Roads API - Snap to Roads
- **Data Format**: GeoJSON for easy integration with mapping libraries

## Security Notes

- API key is stored securely in Supabase Edge Function secrets
- Never expose the API key in client-side code
- Edge functions handle all external API calls
- Client-side map uses the key from environment variables (public key)

## Future Enhancements

- Real-time GPS tracking for drivers
- Automatic trip recording
- Route optimization for multiple stops
- Traffic-aware routing
- Historical route playback with timestamps
- Integration with dispatch logs

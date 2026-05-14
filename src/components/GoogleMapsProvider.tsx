import React, { createContext, useContext, ReactNode } from 'react';
import { Wrapper, Status } from '@googlemaps/react-wrapper';
import { AlertTriangle } from 'lucide-react';

interface GoogleMapsContextType {
  isLoaded: boolean;
}

const GoogleMapsContext = createContext<GoogleMapsContextType>({ isLoaded: false });

export const useGoogleMaps = () => useContext(GoogleMapsContext);

const render = (status: Status) => {
  if (status === Status.LOADING) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading Google Maps...</p>
        </div>
      </div>
    );
  }
  if (status === Status.FAILURE) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-6 max-w-md">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-destructive mt-0.5" />
            <div>
              <h4 className="font-medium text-destructive mb-1">Error Loading Google Maps</h4>
              <p className="text-sm text-muted-foreground">
                Failed to load Google Maps API. Please check your API key and billing settings.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

interface GoogleMapsProviderProps {
  children: ReactNode;
}

export const GoogleMapsProvider: React.FC<GoogleMapsProviderProps> = ({ children }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  if (!apiKey) {
    return (
      <div className="p-6">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-amber-900">Google Maps API Key Not Configured</h4>
              <p className="text-sm text-amber-700 mt-1">
                Please add your Google Maps JavaScript API key to the .env file as VITE_GOOGLE_MAPS_API_KEY.
              </p>
              <p className="text-xs text-amber-600 mt-2">
                Get your API key from{' '}
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  Google Cloud Console
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Wrapper apiKey={apiKey} render={render}>
      <GoogleMapsContext.Provider value={{ isLoaded: true }}>
        {children}
      </GoogleMapsContext.Provider>
    </Wrapper>
  );
};

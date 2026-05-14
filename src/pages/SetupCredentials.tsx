
import React from 'react';
import { InitialCredentialSetup } from '@/components/InitialCredentialSetup';

const SetupCredentials: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Initial Setup
          </h1>
          <p className="text-gray-600">
            Set up your credential-based login system
          </p>
        </div>
        <InitialCredentialSetup />
      </div>
    </div>
  );
};

export default SetupCredentials;

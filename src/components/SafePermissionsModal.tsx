
import React from 'react';
// Import the original read-only component
import { PermissionsModal } from '@/components/PermissionsModal';

type SafePermissionsModalProps = {
  user: any;
  onClose: () => void;
  onSuccess?: () => void;
  onUpdate?: () => void;
};

/**
 * A thin wrapper to normalize callback props and avoid TS prop mismatches
 * with the read-only PermissionsModal component.
 */
const SafePermissionsModal: React.FC<SafePermissionsModalProps> = ({
  user,
  onClose,
  onSuccess,
  onUpdate,
}) => {
  const callback = onSuccess || onUpdate || (() => {});

  // Pass both onSuccess and onUpdate to be compatible with either signature
  return (
    <PermissionsModal
      user={user}
      onClose={onClose}
      onUpdate={callback}
    />
  );
};

export default SafePermissionsModal;

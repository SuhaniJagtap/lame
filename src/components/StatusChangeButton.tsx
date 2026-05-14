
import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, AlertTriangle, Calendar, RotateCcw } from 'lucide-react';

interface StatusChangeButtonProps {
  currentStatus: 'scheduled' | 'overdue' | 'completed';
  onStatusChange: (newStatus: 'scheduled' | 'overdue' | 'completed') => void;
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'outline' | 'ghost';
}

export const StatusChangeButton: React.FC<StatusChangeButtonProps> = ({
  currentStatus,
  onStatusChange,
  size = 'sm',
  variant = 'outline'
}) => {
  const getAvailableActions = () => {
    switch (currentStatus) {
      case 'scheduled':
        return [
          { status: 'completed' as const, label: 'Mark Complete', icon: CheckCircle, className: 'text-green-600 hover:text-green-700' },
          { status: 'overdue' as const, label: 'Mark Overdue', icon: AlertTriangle, className: 'text-red-600 hover:text-red-700' }
        ];
      case 'overdue':
        return [
          { status: 'completed' as const, label: 'Mark Complete', icon: CheckCircle, className: 'text-green-600 hover:text-green-700' },
          { status: 'scheduled' as const, label: 'Reschedule', icon: Calendar, className: 'text-blue-600 hover:text-blue-700' }
        ];
      case 'completed':
        return [
          { status: 'overdue' as const, label: 'Mark Overdue', icon: AlertTriangle, className: 'text-red-600 hover:text-red-700' },
          { status: 'scheduled' as const, label: 'Reopen', icon: RotateCcw, className: 'text-blue-600 hover:text-blue-700' }
        ];
      default:
        return [];
    }
  };

  const actions = getAvailableActions();

  if (actions.length === 0) return null;

  return (
    <div className="flex space-x-1">
      {actions.map((action) => {
        const IconComponent = action.icon;
        return (
          <Button
            key={action.status}
            size={size}
            variant={variant}
            onClick={() => onStatusChange(action.status)}
            className={action.className}
            title={action.label}
          >
            <IconComponent className="w-4 h-4" />
            {size !== 'sm' && <span className="ml-1">{action.label}</span>}
          </Button>
        );
      })}
    </div>
  );
};

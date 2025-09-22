import type { MissionStatus } from '../../types';
import { cn } from '../../lib/utils';

interface StatusBadgeProps {
  status: MissionStatus;
  animated?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig = {
  queued: {
    label: 'Queued',
    className: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  },
  initializing: {
    label: 'Initializing',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  },
  running: {
    label: 'Running',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  },
  succeeded: {
    label: 'Succeeded',
    className:
      'bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200',
  },
  failed: {
    label: 'Failed',
    className:
      'bg-error-100 text-error-800 dark:bg-error-900 dark:text-error-200',
  },
  warning: {
    label: 'Warning',
    className:
      'bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  },
};

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
};

export function StatusBadge({
  status,
  animated = false,
  size = 'md',
}: StatusBadgeProps) {
  const config = statusConfig[status];
  const isRunning = status === 'running' || status === 'initializing';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        config.className,
        sizeClasses[size],
        animated && isRunning && 'animate-pulse'
      )}
    >
      {isRunning && (
        <span className='mr-1.5 h-1.5 w-1.5 rounded-full bg-current animate-pulse' />
      )}
      {config.label}
    </span>
  );
}

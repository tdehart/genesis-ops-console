import type { Mission } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { Clock, User, Target, MoreVertical, Hash } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface MissionCardProps {
  mission: Mission;
  onClick: () => void;
  isSelected?: boolean;
}

export function MissionCard({
  mission,
  onClick,
  isSelected = false,
}: MissionCardProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-error-600';
      case 'medium':
        return 'text-warning-600';
      case 'low':
        return 'text-gray-600';
      default:
        return 'text-gray-600';
    }
  };

  const getProgressBarColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'bg-blue-500';
      case 'succeeded':
        return 'bg-success-500';
      case 'failed':
        return 'bg-error-500';
      case 'warning':
        return 'bg-warning-500';
      default:
        return 'bg-gray-300';
    }
  };

  const startedAt = mission.startedAt ? new Date(mission.startedAt) : null;
  const completedAt = mission.completedAt
    ? new Date(mission.completedAt)
    : null;
  const durationMinutes =
    mission.actualDuration ??
    (startedAt && completedAt
      ? Math.max(
          Math.round((completedAt.getTime() - startedAt.getTime()) / 60000),
          0
        )
      : undefined);

  return (
    <div
      onClick={onClick}
      className={`card p-4 cursor-pointer transition-all duration-200 hover:shadow-md border-l-4 ${
        isSelected
          ? 'border-l-primary-500 bg-primary-50 dark:bg-primary-900/20'
          : 'border-l-transparent'
      }`}
    >
      <div className='flex items-start justify-between mb-3'>
        <div className='flex-1 space-y-1'>
          <div className='flex items-center gap-2'>
            <Hash className='h-3.5 w-3.5 text-gray-400' />
            <span className='text-xs font-medium text-gray-500 dark:text-gray-400'>
              {mission.id}
            </span>
          </div>
          <div className='flex items-center gap-2'>
            <h3 className='font-semibold text-gray-900 dark:text-gray-100 truncate'>
              {mission.name}
            </h3>
            <span
              className={`text-xs font-medium uppercase ${getPriorityColor(mission.priority)}`}
            >
              {mission.priority}
            </span>
          </div>
          <p className='text-sm text-gray-600 dark:text-gray-400 line-clamp-2'>
            {mission.goal}
          </p>
        </div>
        <div className='flex items-center gap-2 ml-3'>
          <StatusBadge status={mission.status} animated size='sm' />
          <button className='p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded'>
            <MoreVertical className='h-4 w-4 text-gray-500' />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      {mission.status !== 'queued' && (
        <div className='mb-3'>
          <div className='flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1'>
            <span>Progress</span>
            <span>{mission.progress}%</span>
          </div>
          <div className='w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5'>
            <div
              className={`h-1.5 rounded-full transition-all duration-300 ${getProgressBarColor(mission.status)}`}
              style={{ width: `${mission.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Substatus for running missions */}
      {mission.status === 'running' && mission.substatus && (
        <div className='mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-xs text-blue-700 dark:text-blue-300'>
          {mission.substatus}
        </div>
      )}

      {/* Error message for failed missions */}
      {mission.status === 'failed' && mission.errorMessage && (
        <div className='mb-3 p-2 bg-error-50 dark:bg-error-900/20 rounded text-xs text-error-700 dark:text-error-300'>
          {mission.errorMessage}
        </div>
      )}

      <div className='grid grid-cols-2 gap-3 text-xs text-gray-500 dark:text-gray-400'>
        <div className='space-y-1'>
          <div className='flex items-center gap-1'>
            <User className='h-3 w-3' />
            <span className='capitalize'>{mission.assignedAgent}</span>
          </div>
          <div className='flex items-center gap-1'>
            <Target className='h-3 w-3' />
            <span className='capitalize'>{mission.source}</span>
          </div>
        </div>
        <div className='space-y-1 text-right'>
          <div className='flex items-center gap-1 justify-end'>
            <Clock className='h-3 w-3' />
            <span>
              {startedAt
                ? `Started ${formatDistanceToNow(startedAt, { addSuffix: true })}`
                : 'Not started'}
            </span>
          </div>
          <div>
            Duration: {durationMinutes != null ? `${durationMinutes}m` : '—'}
          </div>
        </div>
      </div>
    </div>
  );
}

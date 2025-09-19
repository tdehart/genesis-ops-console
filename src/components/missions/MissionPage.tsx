import { useRealtimeUpdates } from '../../hooks/useRealtimeUpdates';
import { MissionList } from './MissionList';
import { LogPanel } from './LogPanel';

export function MissionPage() {
  useRealtimeUpdates();

  return (
    <div className='h-full flex'>
      {/* Mission List - Left Panel */}
      <div className='w-1/2 border-r border-gray-200 dark:border-gray-700'>
        <MissionList />
      </div>

      {/* Log Panel - Right Panel */}
      <div className='w-1/2'>
        <LogPanel />
      </div>
    </div>
  );
}

import { useRealtimeUpdates } from '../../hooks/useRealtimeUpdates';
import { MissionList } from './MissionList';
import { MissionDetailPanel } from './MissionDetailPanel';

export function MissionPage() {
  useRealtimeUpdates();

  return (
    <div className='h-full flex'>
      {/* Mission List - Left Panel */}
      <div className='w-1/2 border-r border-gray-200 dark:border-gray-700'>
        <MissionList />
      </div>

      {/* Mission Detail - Right Panel */}
      <div className='w-1/2'>
        <MissionDetailPanel />
      </div>
    </div>
  );
}

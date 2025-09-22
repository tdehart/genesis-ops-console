import { useEffect } from 'react';
import { mockDataStore } from '../mocks/mockServer';
import { useMissionStore } from '../stores/missionStore';
import { useLogStore } from '../stores/logStore';

export function useRealtimeUpdates() {
  const updateMissionStatus = useMissionStore(
    (state) => state.updateMissionStatus
  );
  const addLog = useLogStore((state) => state.addLog);

  useEffect(() => {
    const unsubscribe = mockDataStore.subscribe((event) => {
      switch (event.type) {
        case 'mission_status_changed':
          updateMissionStatus(event.payload);
          break;
        case 'new_log_entry':
          addLog(event.payload.missionId, event.payload.log);
          break;
        default:
          break;
      }
    });

    return unsubscribe;
  }, [updateMissionStatus, addLog]);
}

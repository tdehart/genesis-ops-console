import { useEffect } from 'react';
import { mockDataStore } from '../mocks/mockServer';
import { useMissionStore } from '../stores/missionStore';
import { useLogStore } from '../stores/logStore';
import type { Mission, LogEntry } from '../types';

export function useRealtimeUpdates() {
  const updateMissionStatus = useMissionStore(
    (state) => state.updateMissionStatus
  );
  const addLog = useLogStore((state) => state.addLog);

  useEffect(() => {
    const unsubscribe = mockDataStore.subscribe((event) => {
      switch (event.type) {
        case 'mission_status_changed':
          updateMissionStatus(event.payload as Mission);
          break;
        case 'new_log_entry':
          {
            const payload = event.payload as { missionId: string; log: string };
            const logEntry: LogEntry = {
              id: crypto.randomUUID(),
              missionId: payload.missionId,
              message: payload.log,
              timestamp: Date.now().toString(),
              level: 'INFO', // or another appropriate default value
            };
            addLog(payload.missionId, logEntry);
          }
          break;
        default:
          break;
      }
    });

    return unsubscribe;
  }, [updateMissionStatus, addLog]);
}

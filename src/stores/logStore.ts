import { create } from 'zustand';
import type { LogEntry } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface LogStore {
  logs: Map<string, LogEntry[]>;
  activeMissionId: string | null;
  isLoading: boolean;
  error: string | null;
  autoScroll: boolean;

  // Actions
  fetchLogs: (missionId: string) => Promise<void>;
  addLog: (missionId: string, log: LogEntry) => void;
  setActiveMission: (missionId: string | null) => void;
  toggleAutoScroll: () => void;
  clearLogs: (missionId: string) => void;
}

export const useLogStore = create<LogStore>((set, get) => ({
  logs: new Map(),
  activeMissionId: null,
  isLoading: false,
  error: null,
  autoScroll: true,

  fetchLogs: async (missionId: string) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await mockDataStore.getMissionLogs(missionId);
      const { logs: currentLogs } = get();
      const newLogsMap = new Map(currentLogs);
      newLogsMap.set(missionId, logs);
      set({ logs: newLogsMap, isLoading: false });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to fetch logs', isLoading: false });
    }
  },

  addLog: (missionId: string, log: LogEntry) => {
    const { logs } = get();
    const newLogsMap = new Map(logs);
    const missionLogs = newLogsMap.get(missionId) || [];
    newLogsMap.set(missionId, [...missionLogs, log]);
    set({ logs: newLogsMap });
  },

  setActiveMission: (missionId: string | null) => {
    set({ activeMissionId: missionId });
    if (missionId) {
      get().fetchLogs(missionId);
    }
  },

  toggleAutoScroll: () => {
    set((state) => ({ autoScroll: !state.autoScroll }));
  },

  clearLogs: (missionId: string) => {
    const { logs } = get();
    const newLogsMap = new Map(logs);
    newLogsMap.set(missionId, []);
    set({ logs: newLogsMap });
  },
}));

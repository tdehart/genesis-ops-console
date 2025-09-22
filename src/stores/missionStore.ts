import { create } from 'zustand';
import type { Mission, CreateMissionDto, FilterOptions } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface MissionStore {
  missions: Mission[];
  selectedMission: Mission | null;
  selectedMissionId: string | null;
  isLoading: boolean;
  error: string | null;
  filters: FilterOptions;

  // Actions
  fetchMissions: () => Promise<void>;
  createMission: (data: CreateMissionDto) => Promise<Mission>;
  cancelMission: (missionId: string) => Promise<void>;
  retryMission: (missionId: string) => Promise<void>;
  selectMission: (mission: Mission | null) => void;
  selectMissionById: (missionId: string | null) => void;
  setFilters: (filters: FilterOptions) => void;
  updateMissionStatus: (mission: Mission) => void;
}

export const useMissionStore = create<MissionStore>((set, get) => ({
  missions: [],
  selectedMission: null,
  selectedMissionId: null,
  isLoading: false,
  error: null,
  filters: {},

  fetchMissions: async () => {
    set({ isLoading: true, error: null });
    try {
      const { filters } = get();
      const missions = await mockDataStore.getMissions(filters);
      const { selectedMissionId } = get();
      const selectedMission = selectedMissionId
        ? (missions.find((mission) => mission.id === selectedMissionId) ?? null)
        : null;
      set({ missions, selectedMission, isLoading: false });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to fetch missions', isLoading: false });
    }
  },

  createMission: async (data: CreateMissionDto) => {
    set({ isLoading: true, error: null });
    try {
      const mission = await mockDataStore.createMission(data);
      const { missions } = get();
      set({
        missions: [mission, ...missions],
        selectedMission: mission,
        selectedMissionId: mission.id,
        isLoading: false,
      });
      return mission;
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to create mission', isLoading: false });
      throw error;
    }
  },

  cancelMission: async (missionId: string) => {
    try {
      const updatedMission = await mockDataStore.cancelMission(missionId);
      if (!updatedMission) {
        return;
      }
      const missions = get().missions.map((mission) =>
        mission.id === updatedMission.id ? updatedMission : mission
      );
      set({
        missions,
        selectedMission: updatedMission,
        selectedMissionId: updatedMission.id,
      });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to cancel mission' });
    }
  },

  retryMission: async (missionId: string) => {
    try {
      const updatedMission = await mockDataStore.retryMission(missionId);
      if (!updatedMission) {
        return;
      }
      const missions = get().missions.map((mission) =>
        mission.id === updatedMission.id ? updatedMission : mission
      );
      set({
        missions,
        selectedMission: updatedMission,
        selectedMissionId: updatedMission.id,
      });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to retry mission' });
    }
  },

  selectMission: (mission: Mission | null) => {
    set({ selectedMission: mission, selectedMissionId: mission?.id ?? null });
  },

  selectMissionById: (missionId: string | null) => {
    const { missions } = get();
    const mission = missionId
      ? (missions.find((item) => item.id === missionId) ?? null)
      : null;
    set({ selectedMission: mission, selectedMissionId: missionId });
  },

  setFilters: (filters: FilterOptions) => {
    set({ filters });
    get().fetchMissions();
  },

  updateMissionStatus: (updatedMission: Mission) => {
    const { missions } = get();
    const updatedMissions = missions.map((m) =>
      m.id === updatedMission.id ? updatedMission : m
    );
    set({ missions: updatedMissions });

    // Update selected mission if it's the one that changed
    const { selectedMissionId } = get();
    if (selectedMissionId === updatedMission.id) {
      set({ selectedMission: updatedMission });
    }
  },
}));

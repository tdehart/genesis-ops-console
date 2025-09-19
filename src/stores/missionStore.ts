import { create } from 'zustand';
import type { Mission, CreateMissionDto, FilterOptions } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface MissionStore {
  missions: Mission[];
  selectedMission: Mission | null;
  isLoading: boolean;
  error: string | null;
  filters: FilterOptions;

  // Actions
  fetchMissions: () => Promise<void>;
  createMission: (data: CreateMissionDto) => Promise<Mission>;
  selectMission: (mission: Mission | null) => void;
  setFilters: (filters: FilterOptions) => void;
  updateMissionStatus: (mission: Mission) => void;
}

export const useMissionStore = create<MissionStore>((set, get) => ({
  missions: [],
  selectedMission: null,
  isLoading: false,
  error: null,
  filters: {},

  fetchMissions: async () => {
    set({ isLoading: true, error: null });
    try {
      const { filters } = get();
      const missions = await mockDataStore.getMissions(filters);
      set({ missions, isLoading: false });
    } catch (error) {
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
        isLoading: false,
      });
      return mission;
    } catch (error) {
      set({ error: 'Failed to create mission', isLoading: false });
      throw error;
    }
  },

  selectMission: (mission: Mission | null) => {
    set({ selectedMission: mission });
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
    const { selectedMission } = get();
    if (selectedMission?.id === updatedMission.id) {
      set({ selectedMission: updatedMission });
    }
  },
}));

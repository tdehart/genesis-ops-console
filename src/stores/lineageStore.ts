import { create } from 'zustand';
import type {
  DatasetLineage,
  LineageGraphResponse,
  MissionLineage,
} from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface LineageStore {
  missionLineageById: Record<string, MissionLineage>;
  datasetLineageById: Record<string, DatasetLineage>;
  lineageGraph: LineageGraphResponse | null;
  missionLineageLoading: boolean;
  datasetLineageLoading: boolean;
  lineageGraphLoading: boolean;
  missionLineageError: string | null;
  datasetLineageError: string | null;
  lineageGraphError: string | null;
  fetchMissionLineage: (missionId: string) => Promise<MissionLineage | null>;
  fetchDatasetLineage: (datasetId: string) => Promise<DatasetLineage | null>;
  fetchLineageGraph: () => Promise<LineageGraphResponse | null>;
}

export const useLineageStore = create<LineageStore>((set, get) => ({
  missionLineageById: {},
  datasetLineageById: {},
  lineageGraph: null,
  missionLineageLoading: false,
  datasetLineageLoading: false,
  lineageGraphLoading: false,
  missionLineageError: null,
  datasetLineageError: null,
  lineageGraphError: null,

  fetchMissionLineage: async (missionId: string) => {
    const { missionLineageById } = get();
    if (missionLineageById[missionId]) {
      return missionLineageById[missionId];
    }

    set({ missionLineageLoading: true, missionLineageError: null });
    try {
      const lineage = await mockDataStore.getMissionLineage(missionId);
      if (lineage) {
        set((state) => ({
          missionLineageById: {
            ...state.missionLineageById,
            [missionId]: lineage,
          },
          missionLineageLoading: false,
        }));
      } else {
        set({
          missionLineageLoading: false,
          missionLineageError: 'Lineage unavailable for this mission.',
        });
      }
      return lineage;
    } catch (error) {
      console.error(error);
      set({
        missionLineageLoading: false,
        missionLineageError: 'Failed to load mission lineage',
      });
      return null;
    }
  },

  fetchDatasetLineage: async (datasetId: string) => {
    const { datasetLineageById } = get();
    if (datasetLineageById[datasetId]) {
      return datasetLineageById[datasetId];
    }

    set({ datasetLineageLoading: true, datasetLineageError: null });
    try {
      const lineage = await mockDataStore.getDatasetLineage(datasetId);
      if (lineage) {
        set((state) => ({
          datasetLineageById: {
            ...state.datasetLineageById,
            [datasetId]: lineage,
          },
          datasetLineageLoading: false,
        }));
      } else {
        set({
          datasetLineageLoading: false,
          datasetLineageError: 'Lineage unavailable for this dataset.',
        });
      }
      return lineage;
    } catch (error) {
      console.error(error);
      set({
        datasetLineageLoading: false,
        datasetLineageError: 'Failed to load dataset lineage',
      });
      return null;
    }
  },

  fetchLineageGraph: async () => {
    const { lineageGraph } = get();
    if (lineageGraph) {
      return lineageGraph;
    }

    set({ lineageGraphLoading: true, lineageGraphError: null });
    try {
      const graph = await mockDataStore.getLineageGraph();
      set({ lineageGraph: graph, lineageGraphLoading: false });
      return graph;
    } catch (error) {
      console.error(error);
      set({
        lineageGraphLoading: false,
        lineageGraphError: 'Failed to load lineage graph',
      });
      return null;
    }
  },
}));

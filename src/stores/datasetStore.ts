import { create } from 'zustand';
import type { Dataset } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface DatasetStore {
  datasets: Dataset[];
  selectedDataset: Dataset | null;
  selectedDatasetId: string | null;
  isLoading: boolean;
  error: string | null;
  searchTerm: string;
  healthFilter: string[];

  // Actions
  fetchDatasets: () => Promise<void>;
  selectDataset: (dataset: Dataset | null) => void;
  selectDatasetById: (datasetId: string | null) => void;
  setSearchTerm: (term: string) => void;
  setHealthFilter: (filter: string[]) => void;
}

export const useDatasetStore = create<DatasetStore>((set, get) => ({
  datasets: [],
  selectedDataset: null,
  selectedDatasetId: null,
  isLoading: false,
  error: null,
  searchTerm: '',
  healthFilter: [],

  fetchDatasets: async () => {
    set({ isLoading: true, error: null });
    try {
      const { searchTerm, selectedDatasetId } = get();
      const datasets = await mockDataStore.getDatasets({
        search: searchTerm || undefined,
      });
      const selectedDataset = selectedDatasetId
        ? (datasets.find((dataset) => dataset.id === selectedDatasetId) ?? null)
        : null;
      set({ datasets, selectedDataset, isLoading: false });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to fetch datasets', isLoading: false });
    }
  },

  selectDataset: (dataset: Dataset | null) => {
    set({ selectedDataset: dataset, selectedDatasetId: dataset?.id ?? null });
  },

  selectDatasetById: (datasetId: string | null) => {
    const { datasets } = get();
    const dataset = datasetId
      ? (datasets.find((item) => item.id === datasetId) ?? null)
      : null;
    set({ selectedDataset: dataset, selectedDatasetId: datasetId });
  },

  setSearchTerm: (term: string) => {
    set({ searchTerm: term });
    get().fetchDatasets();
  },

  setHealthFilter: (filter: string[]) => {
    set({ healthFilter: filter });
  },
}));

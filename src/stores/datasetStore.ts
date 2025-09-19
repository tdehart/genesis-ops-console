import { create } from 'zustand';
import type { Dataset } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface DatasetStore {
  datasets: Dataset[];
  selectedDataset: Dataset | null;
  isLoading: boolean;
  error: string | null;
  searchTerm: string;
  healthFilter: string[];

  // Actions
  fetchDatasets: () => Promise<void>;
  selectDataset: (dataset: Dataset | null) => void;
  setSearchTerm: (term: string) => void;
  setHealthFilter: (filter: string[]) => void;
}

export const useDatasetStore = create<DatasetStore>((set, get) => ({
  datasets: [],
  selectedDataset: null,
  isLoading: false,
  error: null,
  searchTerm: '',
  healthFilter: [],

  fetchDatasets: async () => {
    set({ isLoading: true, error: null });
    try {
      const { searchTerm } = get();
      const datasets = await mockDataStore.getDatasets({
        search: searchTerm || undefined,
      });
      set({ datasets, isLoading: false });
    } catch (error) {
      set({ error: 'Failed to fetch datasets', isLoading: false });
    }
  },

  selectDataset: (dataset: Dataset | null) => {
    set({ selectedDataset: dataset });
  },

  setSearchTerm: (term: string) => {
    set({ searchTerm: term });
    get().fetchDatasets();
  },

  setHealthFilter: (filter: string[]) => {
    set({ healthFilter: filter });
  },
}));
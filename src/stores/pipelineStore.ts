import { create } from 'zustand';
import type { PipelineDAG, PipelineNode } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface PipelineStore {
  pipeline: PipelineDAG | null;
  selectedNode: PipelineNode | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchPipeline: () => Promise<void>;
  selectNode: (node: PipelineNode | null) => void;
}

export const usePipelineStore = create<PipelineStore>((set, get) => ({
  pipeline: null,
  selectedNode: null,
  isLoading: false,
  error: null,

  fetchPipeline: async () => {
    set({ isLoading: true, error: null });
    try {
      const pipeline = await mockDataStore.getPipeline();
      set({ pipeline, isLoading: false });
    } catch (error) {
      set({ error: 'Failed to fetch pipeline', isLoading: false });
    }
  },

  selectNode: (node: PipelineNode | null) => {
    set({ selectedNode: node });
  },
}));
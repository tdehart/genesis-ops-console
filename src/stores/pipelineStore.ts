import { create } from 'zustand';
import type { PipelineDAG, PipelineNode } from '../types';
import { mockDataStore } from '../mocks/mockServer';

interface PipelineStore {
  pipeline: PipelineDAG | null;
  selectedNode: PipelineNode | null;
  selectedNodeId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchPipeline: () => Promise<void>;
  selectNode: (node: PipelineNode | null) => void;
  selectNodeById: (nodeId: string | null) => void;
}

export const usePipelineStore = create<PipelineStore>((set, get) => ({
  pipeline: null,
  selectedNode: null,
  selectedNodeId: null,
  isLoading: false,
  error: null,

  fetchPipeline: async () => {
    set({ isLoading: true, error: null });
    try {
      const pipeline = await mockDataStore.getPipeline();
      const { selectedNodeId } = get();
      const selectedNode = selectedNodeId
        ? (pipeline.nodes.find((node) => node.id === selectedNodeId) ?? null)
        : null;
      set({ pipeline, selectedNode, isLoading: false });
    } catch (error) {
      console.error(error);
      set({ error: 'Failed to fetch pipeline', isLoading: false });
    }
  },

  selectNode: (node: PipelineNode | null) => {
    set({ selectedNode: node, selectedNodeId: node?.id ?? null });
  },

  selectNodeById: (nodeId: string | null) => {
    const { pipeline } = get();
    const node = nodeId
      ? (pipeline?.nodes.find((item) => item.id === nodeId) ?? null)
      : null;
    set({ selectedNode: node ?? null, selectedNodeId: nodeId });
  },
}));

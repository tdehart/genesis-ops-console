import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useMissionStore } from '../missionStore';
import { mockDataStore } from '../../mocks/mockServer';
import type {
  Mission,
  CreateMissionDto,
  MissionStatus,
  MissionPriority,
} from '../../types';

// Mock the mockDataStore
vi.mock('../../mocks/mockServer', () => ({
  mockDataStore: {
    getMissions: vi.fn(),
    createMission: vi.fn(),
  },
}));

const mockMission: Mission = {
  id: 'test-mission-1',
  name: 'Test Mission',
  description: 'Test Description',
  goal: 'Test goal',
  status: 'queued',
  priority: 'medium',
  assignedAgent: 'genesis',
  source: 'snowflake',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  estimatedDuration: 30,
  healthScore: 85,
  progress: 0,
};

describe('missionStore', () => {
  beforeEach(() => {
    // Reset store state
    useMissionStore.setState({
      missions: [],
      selectedMission: null,
      isLoading: false,
      error: null,
      filters: {},
    });

    // Reset mocks
    vi.clearAllMocks();
  });

  it('should fetch missions successfully', async () => {
    const mockMissions = [mockMission];
    vi.mocked(mockDataStore.getMissions).mockResolvedValue(mockMissions);

    const store = useMissionStore.getState();
    await store.fetchMissions();

    const newState = useMissionStore.getState();
    expect(newState.missions).toEqual(mockMissions);
    expect(newState.isLoading).toBe(false);
    expect(newState.error).toBe(null);
  });

  it('should handle fetch missions error', async () => {
    vi.mocked(mockDataStore.getMissions).mockRejectedValue(
      new Error('Network error')
    );

    const store = useMissionStore.getState();
    await store.fetchMissions();

    const newState = useMissionStore.getState();
    expect(newState.missions).toEqual([]);
    expect(newState.isLoading).toBe(false);
    expect(newState.error).toBe('Failed to fetch missions');
  });

  it('should create mission successfully', async () => {
    const newMissionData: CreateMissionDto = {
      name: 'New Mission',
      description: 'New Description',
      goal: 'New goal',
      priority: 'high',
      assignedAgent: 'genesis',
      source: 'snowflake',
      estimatedDuration: 45,
    };

    const createdMission = { ...mockMission, ...newMissionData };
    vi.mocked(mockDataStore.createMission).mockResolvedValue(createdMission);

    const store = useMissionStore.getState();
    const result = await store.createMission(newMissionData);

    expect(result).toEqual(createdMission);
    const newState = useMissionStore.getState();
    expect(newState.missions).toContain(createdMission);
    expect(newState.isLoading).toBe(false);
    expect(newState.error).toBe(null);
  });

  it('should select mission', () => {
    const store = useMissionStore.getState();
    store.selectMission(mockMission);

    const newState = useMissionStore.getState();
    expect(newState.selectedMission).toEqual(mockMission);
  });

  it('should update mission status', () => {
    const initialMissions = [mockMission];
    useMissionStore.setState({
      missions: initialMissions,
      selectedMission: mockMission,
    });

    const updatedMission = {
      ...mockMission,
      status: 'running' as const,
      progress: 50,
    };
    const store = useMissionStore.getState();
    store.updateMissionStatus(updatedMission);

    const newState = useMissionStore.getState();
    expect(newState.missions[0]).toEqual(updatedMission);
    expect(newState.selectedMission).toEqual(updatedMission);
  });

  it('should set filters and refetch missions', async () => {
    const mockMissions = [mockMission];
    vi.mocked(mockDataStore.getMissions).mockResolvedValue(mockMissions);

    const filters = {
      status: ['running' as MissionStatus],
      priority: ['high' as MissionPriority],
    };
    const store = useMissionStore.getState();
    store.setFilters(filters);

    const newState = useMissionStore.getState();
    expect(newState.filters).toEqual(filters);
    expect(mockDataStore.getMissions).toHaveBeenCalledWith(filters);
  });
});

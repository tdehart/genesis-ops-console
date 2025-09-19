import { useEffect, useState } from 'react';
import { Plus, Filter, Search, AlertCircle, RefreshCw } from 'lucide-react';
import { useMissionStore } from '../../stores/missionStore';
import { MissionCard } from './MissionCard';
import { CreateMissionModal } from './CreateMissionModal';
import type { MissionStatus, MissionPriority } from '../../types';

export function MissionList() {
  const {
    missions,
    selectedMission,
    isLoading,
    error,
    fetchMissions,
    selectMission,
    setFilters,
  } = useMissionStore();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<MissionStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<MissionPriority[]>([]);

  useEffect(() => {
    fetchMissions();
  }, [fetchMissions]);

  useEffect(() => {
    setFilters({
      search: searchTerm || undefined,
      status: statusFilter.length > 0 ? statusFilter : undefined,
      priority: priorityFilter.length > 0 ? priorityFilter : undefined,
    });
  }, [searchTerm, statusFilter, priorityFilter, setFilters]);

  const stats = {
    total: missions.length,
    running: missions.filter(m => m.status === 'running').length,
    succeeded: missions.filter(m => m.status === 'succeeded').length,
    failed: missions.filter(m => m.status === 'failed').length,
  };

  const successRate = stats.total > 0 ? Math.round((stats.succeeded / stats.total) * 100) : 0;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Ops Console
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Monitor and manage your data agent missions
            </p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            New Mission
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
            <div className="text-sm text-gray-600 dark:text-gray-400">Total</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {stats.total}
            </div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
            <div className="text-sm text-blue-600 dark:text-blue-400">Running</div>
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
              {stats.running}
            </div>
          </div>
          <div className="bg-success-50 dark:bg-success-900/20 rounded-lg p-3">
            <div className="text-sm text-success-600 dark:text-success-400">Success Rate</div>
            <div className="text-2xl font-bold text-success-700 dark:text-success-300">
              {successRate}%
            </div>
          </div>
          <div className="bg-error-50 dark:bg-error-900/20 rounded-lg p-3">
            <div className="text-sm text-error-600 dark:text-error-400">Failed</div>
            <div className="text-2xl font-bold text-error-700 dark:text-error-300">
              {stats.failed}
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search missions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
            />
          </div>
          <button className="btn-secondary flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Mission List */}
      <div className="flex-1 overflow-auto p-6">
        {error && (
          <div className="mb-6 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-error-600 dark:text-error-400 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-error-800 dark:text-error-200 font-medium">
                  Error loading missions
                </p>
                <p className="text-error-600 dark:text-error-400 text-sm mt-1">
                  {error}
                </p>
              </div>
              <button
                onClick={() => fetchMissions()}
                className="flex items-center gap-2 px-3 py-1.5 bg-error-600 hover:bg-error-700 text-white rounded-md text-sm transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          </div>
        )}

        {!isLoading && missions.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 mb-4">
              <Plus className="h-12 w-12 mx-auto mb-4" />
              <p className="text-lg">No missions found</p>
              <p className="text-sm">Create your first mission to get started</p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="btn-primary"
            >
              Create Mission
            </button>
          </div>
        )}

        <div className="space-y-4">
          {missions.map((mission) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              onClick={() => selectMission(mission)}
              isSelected={selectedMission?.id === mission.id}
            />
          ))}
        </div>
      </div>

      <CreateMissionModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
}

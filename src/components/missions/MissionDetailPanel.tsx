import { useEffect, useMemo, useState } from 'react';
import { Activity, Share2, ListTree } from 'lucide-react';
import { useMissionStore } from '../../stores/missionStore';
import { useLineageStore } from '../../stores/lineageStore';
import { useDatasetStore } from '../../stores/datasetStore';
import { usePipelineStore } from '../../stores/pipelineStore';
import { LogPanel } from './LogPanel';
import { MissionLineageTab } from './MissionLineageTab';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'lineage', label: 'Lineage', icon: Share2 },
  { id: 'logs', label: 'Logs', icon: ListTree },
] as const;

export type MissionDetailTab = typeof TABS[number]['id'];

export function MissionDetailPanel() {
  const { selectedMission } = useMissionStore();
  const { fetchMissionLineage } = useLineageStore();
  const [activeTab, setActiveTab] = useState<MissionDetailTab>('overview');

  useEffect(() => {
    if (!selectedMission) {
      setActiveTab('overview');
      return;
    }

    // Prefetch lineage so the tab is ready when opened
    fetchMissionLineage(selectedMission.id).catch(() => {
      // Swallow error; store already records state
    });
  }, [selectedMission, fetchMissionLineage]);

  useEffect(() => {
    // Reset tab when mission changes to avoid stale view
    setActiveTab('overview');
  }, [selectedMission?.id]);

  const tabs = useMemo(() => TABS.map((tab) => ({
    ...tab,
    isDisabled: !selectedMission && tab.id !== 'overview',
  })), [selectedMission]);

  if (!selectedMission) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900/50">
        <div className="text-center text-gray-500 dark:text-gray-400 max-w-sm px-6">
          <Share2 className="h-12 w-12 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Select a mission</h3>
          <p className="text-sm">
            Choose a mission from the list to see its overview, lineage scope, and live activity.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-950">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {selectedMission.name}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {selectedMission.goal}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-1 text-xs font-medium rounded-full capitalize ${getStatusBadgeClasses(selectedMission.status)}`}>
                {selectedMission.status}
              </span>
              <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 uppercase">
                {selectedMission.priority}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <div>
              Assigned agent: <span className="text-gray-900 dark:text-gray-200 font-medium capitalize">{selectedMission.assignedAgent}</span>
            </div>
            {selectedMission.startedAt && (
              <div>
                Started: {new Date(selectedMission.startedAt).toLocaleString()}
              </div>
            )}
            {selectedMission.completedAt && (
              <div>
                Completed: {new Date(selectedMission.completedAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-6">
        <div className="flex items-center gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={tab.isDisabled}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-t-md border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              } ${tab.isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'overview' && (
          <MissionOverview missionId={selectedMission.id} />
        )}
        {activeTab === 'lineage' && (
          <MissionLineageTab mission={selectedMission} />
        )}
        {activeTab === 'logs' && <LogPanel />}
      </div>
    </div>
  );
}

interface MissionOverviewProps {
  missionId: string;
}

function MissionOverview({ missionId }: MissionOverviewProps) {
  const { missionLineageById, missionLineageLoading, missionLineageError, fetchMissionLineage } = useLineageStore();
  const {
    datasets,
    selectDataset,
    fetchDatasets,
  } = useDatasetStore();
  const {
    pipeline,
    selectNode: selectPipelineNode,
    fetchPipeline,
  } = usePipelineStore();

  useEffect(() => {
    fetchMissionLineage(missionId).catch(() => undefined);
  }, [missionId, fetchMissionLineage]);

  useEffect(() => {
    if (!datasets.length) {
      fetchDatasets().catch(() => undefined);
    }
  }, [datasets.length, fetchDatasets]);

  useEffect(() => {
    if (!pipeline) {
      fetchPipeline().catch(() => undefined);
    }
  }, [pipeline, fetchPipeline]);

  const lineage = missionLineageById[missionId];
  const datasetMap = useMemo(() => new Map(datasets.map((dataset) => [dataset.id, dataset] as const)), [datasets]);
  const pipelineNodeMap = useMemo(
    () => new Map(pipeline?.nodes.map((node) => [node.id, node] as const) ?? []),
    [pipeline],
  );

  if (missionLineageLoading && !lineage) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  if (missionLineageError && !lineage) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-8">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{missionLineageError}</p>
        <button
          onClick={() => fetchMissionLineage(missionId)}
          className="px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-md"
          type="button"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!lineage) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Lineage metadata will appear here once available.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-6 py-4 space-y-6 bg-gray-50 dark:bg-gray-950">
      <section>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2">
          Pipeline Scope
        </h3>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {lineage.pipelineScope?.label || 'Targeted pipeline segment'}
          </p>
          {lineage.pipelineScope && (
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Nodes: {lineage.pipelineScope.nodeIds.join(', ')}
            </div>
          )}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2">
          Inputs
        </h3>
        <div className="grid gap-3">
          {lineage.inputs.map((input) => (
            <div key={input.datasetId} className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
              <div className="flex items-center justify-between text-sm text-gray-900 dark:text-gray-100">
                <span>{input.datasetId}</span>
                <span className={`px-2 py-0.5 text-xs rounded-full capitalize ${getHealthBadgeClasses(input.healthAtStart)}`}>
                  {input.healthAtStart}
                </span>
              </div>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Freshness at start: {input.freshnessAtStart || 'n/a'}
              </div>
              {input.pipelineNodeId && (
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Ingested at node: {input.pipelineNodeId}
                </div>
              )}
              <div className="mt-2 flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    const dataset = datasetMap.get(input.datasetId);
                    if (dataset) {
                      selectDataset(dataset);
                    }
                  }}
                  className="text-primary-600 hover:text-primary-700"
                >
                  Inspect dataset
                </button>
                {input.pipelineNodeId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const node = pipelineNodeMap.get(input.pipelineNodeId!);
                      if (node) {
                        selectPipelineNode(node);
                      }
                    }}
                    className="text-primary-600 hover:text-primary-700"
                  >
                    Highlight node
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2">
          Outputs
        </h3>
        <div className="grid gap-3">
          {lineage.outputs.map((output) => (
            <div key={output.datasetId} className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
              <div className="flex items-center justify-between text-sm text-gray-900 dark:text-gray-100">
                <span>{output.datasetId}</span>
                <span className={`px-2 py-0.5 text-xs rounded-full capitalize ${getHealthBadgeClasses(output.health)}`}>
                  {output.health}
                </span>
              </div>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Produced at: {output.producedAt || 'pending'}
              </div>
              {output.freshnessImprovement && (
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Freshness improvement: {output.freshnessImprovement}
                </div>
              )}
              <div className="mt-2 flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    const dataset = datasetMap.get(output.datasetId);
                    if (dataset) {
                      selectDataset(dataset);
                    }
                  }}
                  className="text-primary-600 hover:text-primary-700"
                >
                  Inspect dataset
                </button>
                {output.pipelineNodeId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const node = pipelineNodeMap.get(output.pipelineNodeId!);
                      if (node) {
                        selectPipelineNode(node);
                      }
                    }}
                    className="text-primary-600 hover:text-primary-700"
                  >
                    Highlight node
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>

      {lineage.downstreamImpacts?.length ? (
        <section>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2">
            Downstream Impact
          </h3>
          <div className="grid gap-3">
            {lineage.downstreamImpacts.map((impact) => (
              <div key={impact.datasetId} className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
                <div className="text-sm text-gray-900 dark:text-gray-100 font-medium">
                  {impact.datasetId}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Impact: {impact.impactType.replace('_', ' ')}
                </div>
                {impact.reason && (
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {impact.reason}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case 'succeeded':
      return 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-300';
    case 'running':
    case 'initializing':
      return 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300';
    case 'failed':
      return 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-300';
    case 'warning':
      return 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300';
    case 'queued':
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

function getHealthBadgeClasses(health: string): string {
  switch (health) {
    case 'healthy':
      return 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-300';
    case 'stale':
      return 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300';
    case 'failed':
      return 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

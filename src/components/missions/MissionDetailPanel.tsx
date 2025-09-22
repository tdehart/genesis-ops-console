import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Share2,
  ListTree,
  Package,
  RotateCcw,
  SquareX,
  CircleSlash,
  Database,
  Timer,
  TrendingUp,
  Gauge,
} from 'lucide-react';
import { useMissionStore } from '../../stores/missionStore';
import { useLineageStore } from '../../stores/lineageStore';
import { useDatasetStore } from '../../stores/datasetStore';
import { usePipelineStore } from '../../stores/pipelineStore';
import { LogPanel } from './LogPanel';
import { MissionLineageTab } from './MissionLineageTab';
import type { Mission, MissionLineage } from '../../types';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'lineage', label: 'Lineage', icon: Share2 },
  { id: 'artifacts', label: 'Artifacts', icon: Package },
  { id: 'logs', label: 'Logs', icon: ListTree },
] as const;

export type MissionDetailTab = (typeof TABS)[number]['id'];

export function MissionDetailPanel() {
  const selectedMission = useMissionStore((state) => state.selectedMission);
  const cancelMission = useMissionStore((state) => state.cancelMission);
  const retryMission = useMissionStore((state) => state.retryMission);
  const { fetchMissionLineage } = useLineageStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<MissionDetailTab>('overview');
  const [actionStatus, setActionStatus] = useState<'cancel' | 'retry' | null>(
    null
  );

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

  const tabs = useMemo(
    () =>
      TABS.map((tab) => ({
        ...tab,
        isDisabled: !selectedMission && tab.id !== 'overview',
      })),
    [selectedMission]
  );

  if (!selectedMission) {
    return (
      <div className='h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900/50'>
        <div className='text-center text-gray-500 dark:text-gray-400 max-w-sm px-6'>
          <Share2 className='h-12 w-12 mx-auto mb-4' />
          <h3 className='text-lg font-semibold mb-2'>Select a mission</h3>
          <p className='text-sm'>
            Choose a mission from the list to see its overview, lineage scope,
            and live activity.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='h-full flex flex-col bg-white dark:bg-gray-950'>
      {/* Header */}
      <div className='border-b border-gray-200 dark:border-gray-800 px-6 py-4'>
        <div className='flex flex-col gap-2'>
          <div className='flex items-center justify-between'>
            <div>
              <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
                {selectedMission.name}
              </h2>
              <p className='text-sm text-gray-500 dark:text-gray-400'>
                {selectedMission.goal}
              </p>
            </div>
            <div className='flex items-center gap-3'>
              <span
                className={`px-2.5 py-1 text-xs font-medium rounded-full capitalize ${getStatusBadgeClasses(selectedMission.status)}`}
              >
                {selectedMission.status}
              </span>
              <span className='px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 uppercase'>
                {selectedMission.priority}
              </span>
              <MissionActions
                mission={selectedMission}
                isMutating={actionStatus !== null}
                onCancel={async () => {
                  setActionStatus('cancel');
                  await cancelMission(selectedMission.id);
                  setActionStatus(null);
                }}
                onRetry={async () => {
                  setActionStatus('retry');
                  await retryMission(selectedMission.id);
                  setActionStatus(null);
                }}
              />
            </div>
          </div>

          <div className='flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400'>
            <div>
              Assigned agent:{' '}
              <span className='text-gray-900 dark:text-gray-200 font-medium capitalize'>
                {selectedMission.assignedAgent}
              </span>
            </div>
            {selectedMission.startedAt && (
              <div>
                Started: {new Date(selectedMission.startedAt).toLocaleString()}
              </div>
            )}
            {selectedMission.completedAt && (
              <div>
                Completed:{' '}
                {new Date(selectedMission.completedAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className='border-b border-gray-200 dark:border-gray-800 px-6'>
        <div className='flex items-center gap-2'>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type='button'
              disabled={tab.isDisabled}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-t-md border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              } ${tab.isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <tab.icon className='h-4 w-4' />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className='flex-1 overflow-hidden'>
        {activeTab === 'overview' && (
          <MissionOverview
            mission={selectedMission}
            missionId={selectedMission.id}
            navigate={navigate}
          />
        )}
        {activeTab === 'lineage' && (
          <MissionLineageTab mission={selectedMission} navigate={navigate} />
        )}
        {activeTab === 'artifacts' && (
          <MissionArtifactsTab mission={selectedMission} />
        )}
        {activeTab === 'logs' && <LogPanel />}
      </div>
    </div>
  );
}

interface MissionOverviewProps {
  mission: Mission;
  missionId: string;
  navigate: ReturnType<typeof useNavigate>;
}

function MissionOverview({
  mission,
  missionId,
  navigate,
}: MissionOverviewProps) {
  const missionLineageById = useLineageStore(
    (state) => state.missionLineageById
  );
  const missionLineageLoading = useLineageStore(
    (state) => state.missionLineageLoading
  );
  const missionLineageError = useLineageStore(
    (state) => state.missionLineageError
  );
  const fetchMissionLineage = useLineageStore(
    (state) => state.fetchMissionLineage
  );

  const datasets = useDatasetStore((state) => state.datasets);
  const selectDatasetById = useDatasetStore((state) => state.selectDatasetById);
  const fetchDatasets = useDatasetStore((state) => state.fetchDatasets);

  const pipeline = usePipelineStore((state) => state.pipeline);
  const selectNodeById = usePipelineStore((state) => state.selectNodeById);
  const fetchPipeline = usePipelineStore((state) => state.fetchPipeline);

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
  if (missionLineageLoading && !lineage) {
    return (
      <div className='h-full flex items-center justify-center'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500' />
      </div>
    );
  }

  if (missionLineageError && !lineage) {
    return (
      <div className='h-full flex flex-col items-center justify-center text-center px-8'>
        <p className='text-sm text-gray-500 dark:text-gray-400 mb-3'>
          {missionLineageError}
        </p>
        <button
          onClick={() => fetchMissionLineage(missionId)}
          className='px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-md'
          type='button'
        >
          Retry
        </button>
      </div>
    );
  }

  if (!lineage) {
    return (
      <div className='h-full flex items-center justify-center text-sm text-gray-500 dark:text-gray-400'>
        Lineage metadata will appear here once available.
      </div>
    );
  }

  const metrics = computeMissionMetrics(mission, lineage);
  const metricEntries = [
    {
      label: 'Rows processed',
      value: metrics.rowsProcessed.toLocaleString(),
      icon: Database,
    },
    { label: 'Run duration', value: metrics.durationLabel, icon: Timer },
    {
      label: 'Success score',
      value: `${metrics.successRate}%`,
      icon: TrendingUp,
    },
    { label: 'Records / sec', value: metrics.recordsPerSecond, icon: Gauge },
  ];

  return (
    <div className='h-full overflow-y-auto px-6 py-4 space-y-6 bg-gray-50 dark:bg-gray-950'>
      <section>
        <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2'>
          Mission Metrics
        </h3>
        <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3'>
          {metricEntries.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className='bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4'
              >
                <div className='flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400'>
                  <Icon className='h-3.5 w-3.5 text-primary-500' />
                  {metric.label}
                </div>
                <div className='mt-2 text-lg font-semibold text-gray-900 dark:text-gray-100'>
                  {metric.value}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2'>
          Pipeline Scope
        </h3>
        <div className='bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4'>
          <p className='text-sm text-gray-600 dark:text-gray-300'>
            {lineage.pipelineScope?.label || 'Targeted pipeline segment'}
          </p>
          {lineage.pipelineScope && (
            <div className='mt-2 text-xs text-gray-500 dark:text-gray-400'>
              Nodes: {lineage.pipelineScope.nodeIds.join(', ')}
            </div>
          )}
        </div>
      </section>

      <section>
        <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2'>
          Inputs
        </h3>
        <div className='grid gap-3'>
          {lineage.inputs.map((input) => (
            <div
              key={input.datasetId}
              className='bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3'
            >
              <div className='flex items-center justify-between text-sm text-gray-900 dark:text-gray-100'>
                <span>{input.datasetId}</span>
                <span
                  className={`px-2 py-0.5 text-xs rounded-full capitalize ${getHealthBadgeClasses(input.healthAtStart)}`}
                >
                  {input.healthAtStart}
                </span>
              </div>
              <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                Freshness at start: {input.freshnessAtStart || 'n/a'}
              </div>
              {input.pipelineNodeId && (
                <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                  Ingested at node: {input.pipelineNodeId}
                </div>
              )}
              <div className='mt-2 flex items-center gap-2 text-[11px]'>
                <button
                  type='button'
                  onClick={() => {
                    selectDatasetById(input.datasetId);
                    navigate('/datasets');
                  }}
                  className='text-primary-600 hover:text-primary-700'
                >
                  Inspect dataset
                </button>
                {input.pipelineNodeId ? (
                  <button
                    type='button'
                    onClick={() => {
                      selectNodeById(input.pipelineNodeId!);
                      navigate('/pipeline');
                    }}
                    className='text-primary-600 hover:text-primary-700'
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
        <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2'>
          Outputs
        </h3>
        <div className='grid gap-3'>
          {lineage.outputs.map((output) => (
            <div
              key={output.datasetId}
              className='bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3'
            >
              <div className='flex items-center justify-between text-sm text-gray-900 dark:text-gray-100'>
                <span>{output.datasetId}</span>
                <span
                  className={`px-2 py-0.5 text-xs rounded-full capitalize ${getHealthBadgeClasses(output.health)}`}
                >
                  {output.health}
                </span>
              </div>
              <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                Produced at: {output.producedAt || 'pending'}
              </div>
              {output.freshnessImprovement && (
                <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                  Freshness improvement: {output.freshnessImprovement}
                </div>
              )}
              <div className='mt-2 flex items-center gap-2 text-[11px]'>
                <button
                  type='button'
                  onClick={() => {
                    selectDatasetById(output.datasetId);
                    navigate('/datasets');
                  }}
                  className='text-primary-600 hover:text-primary-700'
                >
                  Inspect dataset
                </button>
                {output.pipelineNodeId ? (
                  <button
                    type='button'
                    onClick={() => {
                      selectNodeById(output.pipelineNodeId!);
                      navigate('/pipeline');
                    }}
                    className='text-primary-600 hover:text-primary-700'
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
          <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2'>
            Downstream Impact
          </h3>
          <div className='grid gap-3'>
            {lineage.downstreamImpacts.map((impact) => (
              <div
                key={impact.datasetId}
                className='bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3'
              >
                <div className='text-sm text-gray-900 dark:text-gray-100 font-medium'>
                  {impact.datasetId}
                </div>
                <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                  Impact: {impact.impactType.replace('_', ' ')}
                </div>
                {impact.reason && (
                  <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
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

interface MissionActionsProps {
  mission: Mission;
  isMutating: boolean;
  onCancel: () => Promise<void>;
  onRetry: () => Promise<void>;
}

function MissionActions({
  mission,
  isMutating,
  onCancel,
  onRetry,
}: MissionActionsProps) {
  const showCancel =
    mission.status === 'running' || mission.status === 'initializing';
  const showRetry = mission.status === 'failed';

  if (!showCancel && !showRetry) {
    return null;
  }

  return (
    <div className='flex items-center gap-2'>
      {showCancel ? (
        <button
          type='button'
          onClick={onCancel}
          disabled={isMutating}
          className='inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-error-50 text-error-600 hover:bg-error-100 disabled:opacity-50'
        >
          <CircleSlash className='h-3.5 w-3.5' />
          Cancel
        </button>
      ) : null}
      {showRetry ? (
        <button
          type='button'
          onClick={onRetry}
          disabled={isMutating}
          className='inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-primary-50 text-primary-600 hover:bg-primary-100 disabled:opacity-50'
        >
          <RotateCcw className='h-3.5 w-3.5' />
          Retry
        </button>
      ) : null}
    </div>
  );
}

function computeMissionMetrics(mission: Mission, lineage: MissionLineage) {
  const rowsProcessed =
    mission.outputDatasets?.reduce(
      (acc, dataset) => acc + (dataset.volume?.rows ?? 0),
      0
    ) ??
    lineage.outputs?.reduce(
      (acc, output) => acc + (output.downstreamImpacts?.length ?? 0) * 10_000,
      0
    ) ??
    0;

  const durationMinutes =
    mission.actualDuration ??
    (mission.startedAt && mission.completedAt
      ? Math.max(
          Math.round(
            (new Date(mission.completedAt).getTime() -
              new Date(mission.startedAt).getTime()) /
              60000
          ),
          1
        )
      : mission.estimatedDuration);

  const durationLabel =
    durationMinutes >= 60
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
      : `${durationMinutes}m`;

  const recordsPerSecond = durationMinutes
    ? `${Math.max(Math.round(rowsProcessed / (durationMinutes * 60)), 1).toLocaleString()} rec/s`
    : 'n/a';

  const successRate = mission.healthScore
    ? Math.min(Math.max(Math.round(mission.healthScore), 0), 100)
    : 75;

  return {
    rowsProcessed,
    durationLabel,
    successRate,
    recordsPerSecond,
  };
}

interface MissionArtifactsTabProps {
  mission: Mission;
}

function MissionArtifactsTab({ mission }: MissionArtifactsTabProps) {
  const [previewArtifact, setPreviewArtifact] =
    useState<ArtifactPreview | null>(null);
  const artifacts = buildArtifactsForMission(mission);

  if (!artifacts.length) {
    return (
      <div className='h-full flex items-center justify-center text-sm text-gray-500 dark:text-gray-400'>
        No mission artifacts yet. Run the mission to produce outputs.
      </div>
    );
  }

  return (
    <div className='h-full overflow-y-auto px-6 py-5 space-y-4 bg-gray-50 dark:bg-gray-950'>
      <div className='grid gap-3'>
        {artifacts.map((artifact) => (
          <div
            key={artifact.id}
            className='bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
          >
            <div>
              <div className='flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100'>
                <Package className='h-4 w-4 text-primary-500' />
                {artifact.label}
              </div>
              <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                {artifact.type} · {artifact.size}
              </div>
              <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                Last updated {artifact.lastUpdated}
              </div>
            </div>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                className='btn-secondary text-xs'
                onClick={() => setPreviewArtifact(artifact)}
              >
                Preview
              </button>
              <button type='button' className='btn-primary text-xs'>
                Download
              </button>
            </div>
          </div>
        ))}
      </div>

      {previewArtifact ? (
        <div className='fixed inset-0 z-50 flex items-center justify-center'>
          <div
            className='absolute inset-0 bg-black/60'
            onClick={() => setPreviewArtifact(null)}
          />
          <div className='relative bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-2xl w-full mx-4 overflow-hidden'>
            <div className='flex items-center justify-between px-5 py-3 border-b border-gray-200 dark:border-gray-700'>
              <div>
                <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
                  {previewArtifact.label}
                </h3>
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  {previewArtifact.type} · {previewArtifact.size}
                </p>
              </div>
              <button
                type='button'
                onClick={() => setPreviewArtifact(null)}
                className='p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                <SquareX className='h-4 w-4 text-gray-500' />
              </button>
            </div>
            <div className='px-5 py-4 max-h-96 overflow-auto'>
              <pre className='text-xs whitespace-pre-wrap text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 rounded-lg p-3'>
                {previewArtifact.preview}
              </pre>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface ArtifactPreview {
  id: string;
  label: string;
  type: 'JSON' | 'CSV' | 'LOG';
  size: string;
  lastUpdated: string;
  preview: string;
}

function buildArtifactsForMission(mission: Mission): ArtifactPreview[] {
  const outputs = mission.outputDatasets ?? [];
  if (!outputs.length) {
    return [];
  }

  return outputs.slice(0, 4).map((datasetRef, index) => {
    const sizeMb = Math.max(
      Math.round((datasetRef.volume?.bytes ?? 5_000_000) / 1_000_000),
      1
    );
    const rowCount = datasetRef.volume?.rows ?? 25_000 + index * 7_500;
    const sample = {
      datasetId: datasetRef.datasetId,
      rows: rowCount,
      version: datasetRef.version,
      generatedBy: mission.assignedAgent,
      health: datasetRef.statusAtRun,
    };

    return {
      id: `${mission.id}-${datasetRef.datasetId}-${index}`,
      label: datasetRef.datasetId,
      type: 'JSON',
      size: `${sizeMb} MB`,
      lastUpdated: datasetRef.version
        ? new Date(datasetRef.version).toLocaleString()
        : 'Pending',
      preview: JSON.stringify(sample, null, 2),
    } satisfies ArtifactPreview;
  });
}

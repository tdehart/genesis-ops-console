import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Clock,
  Database,
  Link as LinkIcon,
  MapPin,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useDatasetStore } from '../../stores/datasetStore';
import { useLineageStore } from '../../stores/lineageStore';
import { useMissionStore } from '../../stores/missionStore';
import { usePipelineStore } from '../../stores/pipelineStore';
import type { DatasetHealth } from '../../types';

const HEALTH_BADGE: Record<DatasetHealth, string> = {
  healthy:
    'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-300',
  stale:
    'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300',
  failed:
    'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-300',
};

export function DatasetDetailPanel() {
  const { selectedDataset, datasets, selectDatasetById } = useDatasetStore();

  const {
    datasetLineageById,
    datasetLineageLoading,
    datasetLineageError,
    fetchDatasetLineage,
  } = useLineageStore();

  const { missions, fetchMissions, selectMissionById } = useMissionStore();

  const { pipeline, fetchPipeline, selectNodeById } = usePipelineStore();

  const navigate = useNavigate();

  const datasetMap = useMemo(
    () => new Map(datasets.map((dataset) => [dataset.id, dataset] as const)),
    [datasets]
  );
  const selectedDatasetId = selectedDataset?.id;

  useEffect(() => {
    if (selectedDatasetId) {
      fetchDatasetLineage(selectedDatasetId).catch(() => undefined);
    }
  }, [selectedDatasetId, fetchDatasetLineage]);

  useEffect(() => {
    if (!missions.length) {
      fetchMissions().catch(() => undefined);
    }
  }, [missions.length, fetchMissions]);

  if (!selectedDataset) {
    return (
      <div className='h-full flex flex-col items-center justify-center text-center px-6 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/40'>
        <Database className='h-10 w-10 mb-3 text-gray-400' />
        <p>
          Select a dataset to inspect freshness, lineage, and recent missions.
        </p>
      </div>
    );
  }

  const lineage = datasetLineageById[selectedDataset.id];
  const isLoading = datasetLineageLoading && !lineage;
  const producerMission = lineage?.currentProducerMissionId
    ? missions.find(
        (mission) => mission.id === lineage.currentProducerMissionId
      )
    : undefined;
  const pipelineNode = selectedDataset.latestPipelineNodeId
    ? pipeline?.nodes.find(
        (node) => node.id === selectedDataset.latestPipelineNodeId
      )
    : undefined;

  const handleHighlightPipelineNode = () => {
    if (!selectedDataset.latestPipelineNodeId) {
      return;
    }

    if (pipelineNode) {
      selectNodeById(pipelineNode.id);
      navigate('/pipeline');
      return;
    }

    fetchPipeline()
      .then(() => {
        selectNodeById(selectedDataset.latestPipelineNodeId!);
        navigate('/pipeline');
      })
      .catch(() => undefined);
  };

  if (isLoading) {
    return (
      <div className='h-full flex items-center justify-center'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500' />
      </div>
    );
  }

  if (datasetLineageError && !lineage) {
    return (
      <div className='h-full flex flex-col items-center justify-center text-center px-6 text-sm text-gray-500 dark:text-gray-400'>
        <AlertCircle className='h-6 w-6 text-error-500 mb-3' />
        <p className='mb-3'>{datasetLineageError}</p>
        <button
          type='button'
          onClick={() => fetchDatasetLineage(selectedDataset.id)}
          className='px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-md'
        >
          Retry loading lineage
        </button>
      </div>
    );
  }

  return (
    <div className='h-full flex flex-col bg-white dark:bg-gray-950'>
      <header className='px-5 py-4 border-b border-gray-200 dark:border-gray-800'>
        <div className='flex flex-col gap-2'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <h2 className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
                {selectedDataset.name}
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                {selectedDataset.description ?? 'Curated data asset'}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-medium rounded-full capitalize ${HEALTH_BADGE[selectedDataset.health]}`}
            >
              {selectedDataset.health}
            </span>
          </div>
          <div className='flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400'>
            <span className='flex items-center gap-1'>
              <Clock className='h-3.5 w-3.5' />
              {selectedDataset.lastRefreshed
                ? `Refreshed ${formatDistanceToNow(new Date(selectedDataset.lastRefreshed), { addSuffix: true })}`
                : 'No refresh recorded'}
            </span>
            <span className='flex items-center gap-1'>
              <Users className='h-3.5 w-3.5' />
              Owner {selectedDataset.owner}
            </span>
            {selectedDataset.tags?.length ? (
              <span>{selectedDataset.tags.slice(0, 3).join(', ')}</span>
            ) : null}
          </div>
        </div>
      </header>

      <div className='flex-1 overflow-y-auto px-5 py-4 space-y-5'>
        <section>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2'>
            Quick actions
          </h3>
          <div className='flex flex-col gap-2 text-xs'>
            <button
              type='button'
              onClick={handleHighlightPipelineNode}
              className='flex items-center justify-between px-3 py-2 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'
            >
              <span className='flex items-center gap-2'>
                <MapPin className='h-3.5 w-3.5' />
                Highlight in pipeline
              </span>
              <span className='text-[11px] text-gray-400'>
                {selectedDataset.latestPipelineNodeId ?? '—'}
              </span>
            </button>
            {producerMission ? (
              <button
                type='button'
                onClick={() => {
                  selectMissionById(producerMission.id);
                  navigate('/missions');
                }}
                className='flex items-center justify-between px-3 py-2 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'
              >
                <span className='flex items-center gap-2'>
                  <ArrowRight className='h-3.5 w-3.5' />
                  Open latest mission
                </span>
                <span className='text-[11px] text-gray-400'>
                  {producerMission.id}
                </span>
              </button>
            ) : null}
          </div>
        </section>

        <section>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2'>
            Freshness
          </h3>
          <div className='rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 px-4 py-3 text-sm text-gray-600 dark:text-gray-300'>
            <div className='flex items-center gap-2'>
              <Activity className='h-4 w-4 text-primary-500' />
              <span>
                {lineage?.freshness.lastUpdated
                  ? `Last updated ${formatDistanceToNow(new Date(lineage.freshness.lastUpdated), { addSuffix: true })}`
                  : 'Awaiting first successful refresh'}
              </span>
            </div>
            {lineage?.freshness.timeSinceRefresh && (
              <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                Age:{' '}
                {lineage.freshness.timeSinceRefresh
                  .replace('PT', '')
                  .toLowerCase()}
              </p>
            )}
          </div>
        </section>

        {lineage?.currentProducerMissionId ? (
          <section>
            <div className='flex items-center justify-between mb-2'>
              <h3 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400'>
                Latest mission
              </h3>
              <button
                type='button'
                onClick={() => {
                  if (producerMission) {
                    selectMissionById(producerMission.id);
                    navigate('/missions');
                  }
                }}
                className={`flex items-center gap-1 text-xs font-medium ${producerMission ? 'text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300' : 'text-gray-400 cursor-not-allowed'}`}
              >
                View mission
                <ArrowRight className='h-3 w-3' />
              </button>
            </div>
            <div className='rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm text-gray-600 dark:text-gray-300'>
              <div className='flex items-center justify-between'>
                <span className='font-medium text-gray-900 dark:text-gray-100'>
                  {lineage.currentProducerMissionId}
                </span>
                <span className='px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 uppercase'>
                  {producerMission?.status ?? 'unknown'}
                </span>
              </div>
              {producerMission?.goal ? (
                <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
                  {producerMission.goal}
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        <section>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2'>
            Upstream datasets
          </h3>
          <div className='space-y-2'>
            {lineage?.upstream.length ? (
              lineage.upstream.map((upstream) => {
                const dataset = datasetMap.get(upstream.datasetId);
                return (
                  <div
                    key={upstream.datasetId}
                    className='flex items-center justify-between rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300'
                  >
                    <div className='flex flex-col'>
                      <span className='font-medium text-gray-900 dark:text-gray-100'>
                        {upstream.datasetId}
                      </span>
                      {upstream.producedByMissionId ? (
                        <span className='text-[11px] text-gray-500 dark:text-gray-400'>
                          by {upstream.producedByMissionId}
                        </span>
                      ) : null}
                    </div>
                    {dataset ? (
                      <span
                        className={`px-2 py-0.5 rounded-full capitalize ${HEALTH_BADGE[dataset.health]}`}
                      >
                        {dataset.health}
                      </span>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                No upstream lineage recorded.
              </p>
            )}
          </div>
        </section>

        <section>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2'>
            Downstream consumers
          </h3>
          <div className='space-y-2'>
            {lineage?.downstream.length ? (
              lineage.downstream.map((downstream) => {
                const dataset = datasetMap.get(downstream.datasetId);
                const consumingMission = downstream.consumingMissionId
                  ? missions.find(
                      (mission) => mission.id === downstream.consumingMissionId
                    )
                  : undefined;
                return (
                  <div
                    key={downstream.datasetId}
                    className='rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300 space-y-1'
                  >
                    <div className='flex items-center justify-between'>
                      <span className='font-medium text-gray-900 dark:text-gray-100'>
                        {downstream.datasetId}
                      </span>
                      {dataset ? (
                        <span
                          className={`px-2 py-0.5 rounded-full capitalize ${HEALTH_BADGE[dataset.health]}`}
                        >
                          {dataset.health}
                        </span>
                      ) : null}
                    </div>
                    <div className='flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400'>
                      <span>
                        {downstream.consumingMissionId
                          ? `via mission ${downstream.consumingMissionId}`
                          : 'No mission linked'}
                      </span>
                      <div className='flex items-center gap-2'>
                        <button
                          type='button'
                          onClick={() => {
                            selectDatasetById(downstream.datasetId);
                            navigate('/datasets');
                          }}
                          className='text-primary-600 hover:text-primary-700'
                        >
                          Inspect dataset
                        </button>
                        {consumingMission ? (
                          <button
                            type='button'
                            onClick={() => {
                              selectMissionById(consumingMission.id);
                              navigate('/missions');
                            }}
                            className='text-primary-600 hover:text-primary-700'
                          >
                            View mission
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                No downstream dependencies tracked.
              </p>
            )}
          </div>
        </section>

        <section>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2'>
            Version history
          </h3>
          <div className='space-y-2'>
            {lineage?.versionHistory.length ? (
              lineage.versionHistory.slice(0, 6).map((entry) => (
                <div
                  key={`${entry.version}-${entry.missionId}`}
                  className='rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2 text-xs text-gray-600 dark:text-gray-300'
                >
                  <div className='flex items-center justify-between'>
                    <span className='font-medium text-gray-900 dark:text-gray-100'>
                      {new Date(entry.producedAt).toLocaleString()}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full capitalize ${HEALTH_BADGE[entry.status]}`}
                    >
                      {entry.status}
                    </span>
                  </div>
                  <div className='flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400 mt-1'>
                    <LinkIcon className='h-3 w-3' />
                    <span>{entry.missionId}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                No historical versions captured.
              </p>
            )}
          </div>
        </section>
      </div>

      <footer className='px-5 py-3 border-t border-gray-200 dark:border-gray-800'>
        <button
          type='button'
          onClick={() => fetchDatasetLineage(selectedDataset.id)}
          className='w-full flex items-center justify-center gap-2 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
        >
          <RefreshCw className='h-3.5 w-3.5' />
          Refresh lineage snapshot
        </button>
      </footer>
    </div>
  );
}

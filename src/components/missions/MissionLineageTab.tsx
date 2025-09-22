import { useEffect, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  type Edge,
  type Node,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertCircle } from 'lucide-react';
import type { Mission, DatasetHealth, MissionStatus } from '../../types';
import { useLineageStore } from '../../stores/lineageStore';
import { usePipelineStore } from '../../stores/pipelineStore';
import { useDatasetStore } from '../../stores/datasetStore';
import type { NavigateFunction } from 'react-router-dom';

const DATASET_COLORS: Record<DatasetHealth, string> = {
  healthy: '#10B981',
  stale: '#F59E0B',
  failed: '#EF4444',
};

const PIPELINE_COLORS = {
  fresh: '#2563EB',
  stale: '#F59E0B',
  failed: '#EF4444',
  disabled: '#6B7280',
};

const MISSION_COLORS: Partial<Record<MissionStatus, string>> = {
  succeeded: '#10B981',
  running: '#2563EB',
  initializing: '#2563EB',
  warning: '#F59E0B',
  failed: '#EF4444',
  queued: '#6B7280',
};

const COLUMN_X = {
  inputs: 0,
  mission: 260,
  pipeline: 260,
  outputs: 520,
};

const ROW_HEIGHT = 160;

interface MissionLineageTabProps {
  mission: Mission;
  navigate: NavigateFunction;
}

export function MissionLineageTab({
  mission,
  navigate,
}: MissionLineageTabProps) {
  const {
    missionLineageById,
    missionLineageLoading,
    missionLineageError,
    fetchMissionLineage,
  } = useLineageStore();
  const {
    pipeline,
    isLoading: pipelineLoading,
    error: pipelineError,
    fetchPipeline,
    selectNodeById,
  } = usePipelineStore();
  const {
    datasets,
    isLoading: datasetsLoading,
    error: datasetsError,
    fetchDatasets,
    selectDatasetById,
  } = useDatasetStore();

  useEffect(() => {
    if (!pipeline) {
      fetchPipeline().catch(() => undefined);
    }
  }, [pipeline, fetchPipeline]);

  useEffect(() => {
    if (!datasets.length) {
      fetchDatasets().catch(() => undefined);
    }
  }, [datasets.length, fetchDatasets]);

  useEffect(() => {
    fetchMissionLineage(mission.id).catch(() => undefined);
  }, [mission.id, fetchMissionLineage]);

  const lineage = missionLineageById[mission.id];
  const pipelineNodeMap = useMemo(() => {
    const map = new Map();
    (pipeline?.nodes ?? []).forEach((node) => map.set(node.id, node));
    return map;
  }, [pipeline]);

  const datasetMap = useMemo(() => {
    const map = new Map<string, (typeof datasets)[number]>();
    datasets.forEach((dataset) => map.set(dataset.id, dataset));
    return map;
  }, [datasets]);

  const focusDataset = (datasetId: string) => {
    selectDatasetById(datasetId);
    navigate('/datasets');
  };

  const focusNode = (nodeId: string) => {
    selectNodeById(nodeId);
    navigate('/pipeline');
  };

  const { nodes, edges } = useMemo(() => {
    if (!lineage) {
      return { nodes: [] as Node[], edges: [] as Edge[] };
    }

    const computedNodes: Node[] = [];
    const computedEdges: Edge[] = [];

    const missionNodeId = `mission:${mission.id}`;
    computedNodes.push({
      id: missionNodeId,
      data: { label: mission.name },
      position: { x: COLUMN_X.mission, y: -120 },
      style: {
        padding: '12px 16px',
        borderRadius: 12,
        border: '2px solid #111827',
        background: MISSION_COLORS[mission.status] || '#0F172A',
        color: '#F9FAFB',
        fontWeight: 600,
        boxShadow: '0px 10px 30px rgba(15, 23, 42, 0.16)',
      },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Left,
    });

    const inputs = lineage.inputs ?? [];
    inputs.forEach((input, index) => {
      const dataset = datasetMap.get(input.datasetId);
      const nodeId = `input:${input.datasetId}`;
      computedNodes.push({
        id: nodeId,
        data: { label: dataset?.name || input.datasetId },
        position: { x: COLUMN_X.inputs, y: index * ROW_HEIGHT },
        style: {
          padding: '10px 14px',
          borderRadius: 12,
          border: '1px solid rgba(15, 23, 42, 0.08)',
          background: `${DATASET_COLORS[input.healthAtStart]}20`,
          color: '#0F172A',
        },
        sourcePosition: Position.Right,
      });

      computedEdges.push({
        id: `${nodeId}->${missionNodeId}`,
        source: nodeId,
        target: missionNodeId,
        label: 'reads',
        style: { stroke: '#6B7280', strokeDasharray: '6 4' },
        animated: false,
      });
    });

    const scopeNodes = lineage.pipelineScope?.nodeIds ?? [];
    scopeNodes.forEach((nodeId, index) => {
      const pipelineNode = pipelineNodeMap.get(nodeId);
      const flowNodeId = `pipeline:${nodeId}`;
      const color = pipelineNode
        ? (PIPELINE_COLORS[
            pipelineNode.status as keyof typeof PIPELINE_COLORS
          ] ?? '#4B5563')
        : '#4B5563';
      computedNodes.push({
        id: flowNodeId,
        data: { label: pipelineNode?.name || nodeId },
        position: { x: COLUMN_X.pipeline, y: index * ROW_HEIGHT + 80 },
        style: {
          padding: '10px 16px',
          borderRadius: 12,
          background: `${color}30`,
          border: `1px solid ${color}`,
          color: '#0F172A',
        },
        targetPosition: index === 0 ? Position.Top : Position.Left,
        sourcePosition: Position.Right,
      });

      if (index === 0) {
        computedEdges.push({
          id: `${missionNodeId}->${flowNodeId}`,
          source: missionNodeId,
          target: flowNodeId,
          label: 'executes',
          animated: mission.status === 'running',
          style: { stroke: '#2563EB' },
        });
      }

      const nextNodeId = scopeNodes[index + 1];
      if (nextNodeId) {
        computedEdges.push({
          id: `${flowNodeId}->pipeline:${nextNodeId}`,
          source: flowNodeId,
          target: `pipeline:${nextNodeId}`,
          animated: pipelineNode?.status === 'fresh',
          style: { stroke: '#4B5563', strokeWidth: 2 },
        });
      }
    });

    const outputs = lineage.outputs ?? [];
    outputs.forEach((output, index) => {
      const dataset = datasetMap.get(output.datasetId);
      const nodeId = `output:${output.datasetId}`;
      computedNodes.push({
        id: nodeId,
        data: { label: dataset?.name || output.datasetId },
        position: { x: COLUMN_X.outputs, y: index * ROW_HEIGHT + 60 },
        style: {
          padding: '10px 14px',
          borderRadius: 12,
          background: `${DATASET_COLORS[output.health]}20`,
          border: `1px solid ${DATASET_COLORS[output.health]}`,
          color: '#0F172A',
        },
        targetPosition: scopeNodes.length ? Position.Left : Position.Top,
      });

      const sourceNodeId = scopeNodes.length
        ? `pipeline:${scopeNodes[scopeNodes.length - 1]}`
        : missionNodeId;

      computedEdges.push({
        id: `${sourceNodeId}->${nodeId}`,
        source: sourceNodeId,
        target: nodeId,
        label: 'writes',
        animated: mission.status === 'running',
        style: { stroke: '#10B981' },
      });
    });

    if (!scopeNodes.length) {
      // Connect mission to outputs when there is no pipeline scope defined
      outputs.forEach((output) => {
        computedEdges.push({
          id: `${missionNodeId}->output:${output.datasetId}:direct`,
          source: missionNodeId,
          target: `output:${output.datasetId}`,
          animated: mission.status === 'running',
          style: { stroke: '#10B981', strokeDasharray: '2 2' },
        });
      });
    }

    return { nodes: computedNodes, edges: computedEdges };
  }, [mission, lineage, datasetMap, pipelineNodeMap]);

  const isLoading =
    (missionLineageLoading && !lineage) || pipelineLoading || datasetsLoading;

  const errorMessage = missionLineageError || pipelineError || datasetsError;

  if (isLoading) {
    return (
      <div className='h-full flex items-center justify-center'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500' />
      </div>
    );
  }

  if (!lineage) {
    return (
      <div className='h-full flex flex-col items-center justify-center text-center px-8 gap-3'>
        {errorMessage ? (
          <AlertCircle className='h-10 w-10 text-error-500 mx-auto' />
        ) : null}
        <p className='text-sm text-gray-500 dark:text-gray-400'>
          {errorMessage ??
            'Lineage data is not available for this mission yet.'}
        </p>
        <button
          type='button'
          onClick={() => fetchMissionLineage(mission.id)}
          className='px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-md'
        >
          Retry loading lineage
        </button>
      </div>
    );
  }

  return (
    <div className='h-full flex'>
      <div className='flex-1 h-full bg-gray-50 dark:bg-gray-950 relative'>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView
          nodesDraggable={false}
          nodesConnectable={false}
          panOnScroll
          zoomOnScroll
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={24} />
          <Controls showFitView showInteractive={false} />
        </ReactFlow>
      </div>

      <aside className='w-80 border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-y-auto'>
        <div className='px-4 py-4 border-b border-gray-200 dark:border-gray-800'>
          <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Execution timeline
          </h3>
          <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
            Node-level status from mission lineage metadata.
          </p>
        </div>
        <div className='px-4 py-4 space-y-4'>
          {lineage.nodeTimings.map((timing) => (
            <div
              key={timing.nodeId}
              className='p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950'
            >
              <div className='flex items-center justify-between text-sm text-gray-900 dark:text-gray-100'>
                <span>{timing.nodeId}</span>
                <span
                  className={`px-2 py-0.5 text-xs rounded-full capitalize ${getStatusBadgeClasses(timing.status)}`}
                >
                  {timing.status}
                </span>
              </div>
              <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                Started: {formatTimestamp(timing.startedAt)}
              </div>
              {timing.completedAt && (
                <div className='text-xs text-gray-500 dark:text-gray-400'>
                  Completed: {formatTimestamp(timing.completedAt)}
                </div>
              )}
              {timing.durationSeconds ? (
                <div className='text-xs text-gray-500 dark:text-gray-400'>
                  Duration: {Math.round(timing.durationSeconds / 60)} min
                </div>
              ) : null}
              <button
                type='button'
                onClick={() => focusNode(timing.nodeId)}
                className='mt-2 text-[11px] font-medium text-primary-600 hover:text-primary-700'
              >
                Highlight node
              </button>
            </div>
          ))}

          {lineage.downstreamImpacts?.length ? (
            <div>
              <h4 className='text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide mb-2'>
                Downstream impact
              </h4>
              <div className='space-y-3'>
                {lineage.downstreamImpacts.map((impact) => (
                  <div
                    key={impact.datasetId}
                    className='p-3 rounded-lg border border-gray-200 dark:border-gray-800'
                  >
                    <div className='text-sm text-gray-900 dark:text-gray-100 font-medium'>
                      {impact.datasetId}
                    </div>
                    <div className='mt-1 text-xs text-gray-500 dark:text-gray-400 capitalize'>
                      {impact.impactType.replace('_', ' ')}
                    </div>
                    {impact.reason && (
                      <div className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                        {impact.reason}
                      </div>
                    )}
                    <div className='mt-2 flex items-center gap-2 text-[11px]'>
                      <button
                        type='button'
                        onClick={() => focusDataset(impact.datasetId)}
                        className='text-primary-600 hover:text-primary-700'
                      >
                        Inspect dataset
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function formatTimestamp(timestamp?: string) {
  if (!timestamp) {
    return '—';
  }
  return new Date(timestamp).toLocaleString();
}

function getStatusBadgeClasses(status: MissionStatus): string {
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
    case 'cancelled':
      return 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

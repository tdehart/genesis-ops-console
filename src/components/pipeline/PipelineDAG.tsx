import { useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MiniMap,
  MarkerType,
  BackgroundVariant,
  type Node,
  type Edge,
  type OnConnect,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertCircle, RefreshCw, Activity, Rocket } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { usePipelineStore } from '../../stores/pipelineStore';
import { useMissionStore } from '../../stores/missionStore';
import { useLineageStore } from '../../stores/lineageStore';
import type { Mission } from '../../types';
import { CustomNode } from './CustomNode';

const nodeTypes = {
  custom: CustomNode,
};

const STATUS_COLORS = {
  fresh: '#10B981', // success-500
  stale: '#F59E0B', // warning-500
  failed: '#EF4444', // error-500
  disabled: '#6B7280', // gray-500
};

const EDGE_COLORS: typeof STATUS_COLORS = {
  fresh: '#34d399',
  stale: '#f59e0b',
  failed: '#f87171',
  disabled: '#94a3b8',
};

export function PipelineDAG() {
  const {
    pipeline,
    selectedNode,
    isLoading,
    error,
    fetchPipeline,
    selectNode,
  } = usePipelineStore();
  const { missions, fetchMissions, selectMissionById } = useMissionStore();
  const { lineageGraph, fetchLineageGraph, lineageGraphLoading } =
    useLineageStore();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPipeline();
  }, [fetchPipeline]);

  useEffect(() => {
    if (!missions.length) {
      fetchMissions().catch(() => undefined);
    }
  }, [missions.length, fetchMissions]);

  useEffect(() => {
    if (!lineageGraph) {
      fetchLineageGraph().catch(() => undefined);
    }
  }, [lineageGraph, fetchLineageGraph]);

  const activeMissions = useMemo(
    () =>
      missions.filter(
        (mission) =>
          mission.status === 'running' || mission.status === 'initializing'
      ),
    [missions]
  );

  const missionOverlayByNode = useMemo(() => {
    const map = new Map<string, Mission[]>();
    activeMissions.forEach((mission) => {
      (mission.pipelineScope?.nodeIds ?? []).forEach((nodeId) => {
        const list = map.get(nodeId);
        if (list) {
          list.push(mission);
        } else {
          map.set(nodeId, [mission]);
        }
      });
    });
    return map;
  }, [activeMissions]);

  useEffect(() => {
    if (!pipeline) {
      return;
    }

    const flowNodes: Node[] = pipeline.nodes.map((node) => {
      const nodeActiveMissions = missionOverlayByNode.get(node.id) ?? [];
      const isSelected = selectedNode?.id === node.id;

      return {
        id: node.id,
        type: 'custom',
        position: node.position,
        data: {
          ...node,
          isSelected,
          onSelect: () => selectNode(node),
          activeMissions: nodeActiveMissions.map((mission) => ({
            id: mission.id,
            status: mission.status,
            name: mission.name,
          })),
        },
        style: {
          background: STATUS_COLORS[node.status],
          color: 'white',
          border: isSelected
            ? '2px solid #29B5E8'
            : nodeActiveMissions.length
              ? '2px solid rgba(37, 99, 235, 0.85)'
              : '1px solid transparent',
          boxShadow: nodeActiveMissions.length
            ? '0 0 0 3px rgba(59, 130, 246, 0.25)'
            : undefined,
        },
      } satisfies Node;
    });

    const flowEdges: Edge[] = pipeline.edges.map((edge) => {
      const targetNode = pipeline.nodes.find((node) => node.id === edge.target);
      const hue = targetNode ? EDGE_COLORS[targetNode.status] : '#9ca3af';

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: edge.animated || false,
        style: {
          stroke: hue,
          strokeWidth: 2.4,
          opacity: 0.9,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: hue,
          width: 18,
          height: 18,
        },
      } satisfies Edge;
    });

    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [
    pipeline,
    selectedNode,
    selectNode,
    missionOverlayByNode,
    setNodes,
    setEdges,
  ]);

  const onConnect: OnConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const selectedNodeActiveMissions = useMemo(() => {
    if (!selectedNode) {
      return [];
    }
    return missionOverlayByNode.get(selectedNode.id) ?? [];
  }, [selectedNode, missionOverlayByNode]);

  if (error) {
    return (
      <div className='h-full flex items-center justify-center'>
        <div className='text-center'>
          <AlertCircle className='h-12 w-12 text-error-500 mx-auto mb-4' />
          <h3 className='text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2'>
            Error loading pipeline
          </h3>
          <p className='text-gray-600 dark:text-gray-400 mb-4'>{error}</p>
          <button
            onClick={() => fetchPipeline()}
            className='flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors mx-auto'
          >
            <RefreshCw className='h-4 w-4' />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className='h-full flex items-center justify-center'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500' />
      </div>
    );
  }

  return (
    <div className='h-full flex bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950'>
      <div className='flex-1 relative'>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          panOnScroll
          panOnDrag
          zoomOnScroll
          className='rounded-2xl'
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(148, 163, 184, 0.08) 0, rgba(148, 163, 184, 0.08) 12px, transparent 12px)',
            backgroundSize: '36px 36px',
          }}
          attributionPosition='bottom-left'
        >
          <Background
            gap={32}
            color='#e2e8f0'
            variant={BackgroundVariant.Dots}
          />
          <Controls position='bottom-right' showFitView showInteractive />
          <MiniMap
            style={{
              height: 120,
              background: '#f8fafc',
              border: '1px solid #d1d5db',
            }}
            nodeStrokeColor={(n) =>
              STATUS_COLORS[n.data?.status as keyof typeof STATUS_COLORS] ||
              STATUS_COLORS.disabled
            }
            nodeColor={(n) =>
              STATUS_COLORS[n.data?.status as keyof typeof STATUS_COLORS] ||
              STATUS_COLORS.disabled
            }
            nodeBorderRadius={4}
          />
        </ReactFlow>

        <div className='absolute top-4 right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 border border-gray-200 dark:border-gray-700'>
          <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3'>
            Node status
          </h3>
          <div className='space-y-2'>
            {Object.entries(STATUS_COLORS).map(([status, color]) => (
              <div key={status} className='flex items-center gap-2'>
                <div
                  className='w-3 h-3 rounded'
                  style={{ backgroundColor: color }}
                />
                <span className='text-xs text-gray-600 dark:text-gray-400 capitalize'>
                  {status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {selectedNode && (
          <div className='absolute bottom-4 left-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 border border-gray-200 dark:border-gray-700 max-w-sm'>
            <div className='flex items-center justify-between mb-3'>
              <h3 className='font-semibold text-gray-900 dark:text-gray-100'>
                {selectedNode.name}
              </h3>
              <button
                onClick={() => selectNode(null)}
                className='text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              >
                ×
              </button>
            </div>

            <div className='space-y-2 text-sm'>
              <div className='flex justify-between'>
                <span className='text-gray-600 dark:text-gray-400'>Type:</span>
                <span className='text-gray-900 dark:text-gray-100 capitalize'>
                  {selectedNode.type}
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-600 dark:text-gray-400'>
                  Status:
                </span>
                <span className='text-gray-900 dark:text-gray-100 capitalize'>
                  {selectedNode.status}
                </span>
              </div>
              {selectedNode.lastRun && (
                <div className='flex justify-between'>
                  <span className='text-gray-600 dark:text-gray-400'>
                    Last run:
                  </span>
                  <span className='text-gray-900 dark:text-gray-100'>
                    {formatDistanceToNow(new Date(selectedNode.lastRun), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              )}
              {selectedNode.duration && (
                <div className='flex justify-between'>
                  <span className='text-gray-600 dark:text-gray-400'>
                    Duration:
                  </span>
                  <span className='text-gray-900 dark:text-gray-100'>
                    {Math.round(selectedNode.duration / 60)} min
                  </span>
                </div>
              )}
              <div>
                <span className='text-gray-600 dark:text-gray-400 block'>
                  Dependencies:
                </span>
                <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
                  {selectedNode.dependencies.length
                    ? selectedNode.dependencies.join(', ')
                    : 'No upstream nodes'}
                </p>
              </div>
              {selectedNode.description ? (
                <p className='text-xs text-gray-500 dark:text-gray-400 mt-2'>
                  {selectedNode.description}
                </p>
              ) : null}
            </div>

            <div className='mt-4'>
              <h4 className='text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2'>
                Active missions
              </h4>
              {selectedNodeActiveMissions.length ? (
                <div className='space-y-2'>
                  {selectedNodeActiveMissions.map((mission) => (
                    <button
                      key={mission.id}
                      type='button'
                      onClick={() => {
                        selectMissionById(mission.id);
                        navigate('/missions');
                      }}
                      className='w-full text-left px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-xs text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600 transition-colors'
                    >
                      <div className='flex items-center justify-between'>
                        <span className='font-medium text-gray-900 dark:text-gray-100'>
                          {mission.name}
                        </span>
                        <span className='px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 capitalize'>
                          {mission.status}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  No running missions impacting this node.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <aside className='w-80 border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 flex flex-col'>
        <div className='px-5 py-4 border-b border-gray-200 dark:border-gray-800'>
          <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Mission activity
          </h3>
          <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
            Live missions interacting with the pipeline.
          </p>
        </div>

        <div className='grid grid-cols-1 gap-2 px-5 py-4 border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400'>
          <div className='flex items-center justify-between'>
            <span className='flex items-center gap-2'>
              <Activity className='h-4 w-4 text-primary-500' />
              Active missions
            </span>
            <span className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
              {activeMissions.length}
            </span>
          </div>
          <div className='flex items-center justify-between'>
            <span className='flex items-center gap-2'>
              <Rocket className='h-4 w-4 text-success-500' />
              Nodes impacted
            </span>
            <span className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
              {missionOverlayByNode.size}
            </span>
          </div>
          <div className='flex items-center justify-between'>
            <span className='flex items-center gap-2'>
              <RefreshCw className='h-4 w-4 text-gray-500' />
              Lineage refresh
            </span>
            <span className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
              {lineageGraphLoading
                ? 'Loading…'
                : lineageGraph?.metadata.updatedAt
                  ? formatDistanceToNow(
                      new Date(lineageGraph.metadata.updatedAt),
                      { addSuffix: true }
                    )
                  : '—'}
            </span>
          </div>
        </div>

        <div className='flex-1 overflow-y-auto px-5 py-4 space-y-3'>
          {activeMissions.length ? (
            activeMissions.map((mission) => (
              <div
                key={mission.id}
                className='rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 px-3 py-3 text-xs text-gray-600 dark:text-gray-300'
              >
                <div className='flex items-center justify-between mb-1.5'>
                  <span className='font-semibold text-gray-900 dark:text-gray-100'>
                    {mission.name}
                  </span>
                  <span className='px-2 py-0.5 rounded-full capitalize bg-primary-100 text-primary-700'>
                    {mission.status}
                  </span>
                </div>
                <p className='text-[11px] text-gray-500 dark:text-gray-400 mb-2'>
                  Progress {mission.progress}% · Agent {mission.assignedAgent}
                </p>
                <div className='flex flex-wrap gap-1 mb-2'>
                  {(mission.pipelineScope?.nodeIds ?? [])
                    .slice(0, 4)
                    .map((nodeId) => (
                      <span
                        key={nodeId}
                        className='px-2 py-0.5 bg-white dark:bg-gray-800 rounded-full text-[10px] text-gray-500'
                      >
                        {nodeId}
                      </span>
                    ))}
                  {(mission.pipelineScope?.nodeIds?.length ?? 0) > 4 ? (
                    <span className='px-2 py-0.5 bg-white dark:bg-gray-800 rounded-full text-[10px] text-gray-500'>
                      +{mission.pipelineScope!.nodeIds.length - 4}
                    </span>
                  ) : null}
                </div>
                <button
                  type='button'
                  onClick={() => {
                    selectMissionById(mission.id);
                    navigate('/missions');
                  }}
                  className='w-full text-center text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300'
                >
                  Inspect mission
                </button>
              </div>
            ))
          ) : (
            <p className='text-xs text-gray-500 dark:text-gray-400'>
              No running missions. Select a node to explore historical lineage.
            </p>
          )}
        </div>

        {lineageGraph?.metadata ? (
          <div className='px-5 py-3 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400'>
            <div className='flex items-center justify-between'>
              <span>Graph coverage</span>
              <span className='text-sm text-gray-900 dark:text-gray-100'>
                {lineageGraph.metadata.missionCount} missions ·{' '}
                {lineageGraph.metadata.datasetCount} datasets
              </span>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

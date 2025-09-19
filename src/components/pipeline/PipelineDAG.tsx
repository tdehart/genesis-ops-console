import { useEffect, useCallback } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MiniMap,
  type Node,
  type Edge,
  type OnConnect,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { usePipelineStore } from '../../stores/pipelineStore';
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

export function PipelineDAG() {
  const { pipeline, selectedNode, isLoading, error, fetchPipeline, selectNode } = usePipelineStore();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    fetchPipeline();
  }, [fetchPipeline]);

  useEffect(() => {
    if (pipeline) {
      // Convert pipeline nodes to React Flow nodes
      const flowNodes: Node[] = pipeline.nodes.map((node) => ({
        id: node.id,
        type: 'custom',
        position: node.position,
        data: {
          ...node,
          isSelected: selectedNode?.id === node.id,
          onSelect: () => selectNode(node),
        },
        style: {
          background: STATUS_COLORS[node.status],
          color: 'white',
          border: selectedNode?.id === node.id ? '2px solid #29B5E8' : '1px solid transparent',
        },
      }));

      // Convert pipeline edges to React Flow edges
      const flowEdges: Edge[] = pipeline.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        animated: edge.animated || false,
        style: {
          stroke: '#6B7280',
          strokeWidth: 2,
        },
        markerEnd: {
          type: 'arrowclosed',
          color: '#6B7280',
        },
      }));

      setNodes(flowNodes);
      setEdges(flowEdges);
    }
  }, [pipeline, selectedNode, setNodes, setEdges, selectNode]);

  const onConnect: OnConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-error-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Error loading pipeline
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {error}
          </p>
          <button
            onClick={() => fetchPipeline()}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors mx-auto"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gray-50 dark:bg-gray-900">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
      >
        <Background />
        <Controls />
        <MiniMap
          style={{
            height: 120,
            background: '#f3f4f6',
            border: '1px solid #d1d5db',
          }}
          nodeStrokeColor={(n) => STATUS_COLORS[n.data?.status as keyof typeof STATUS_COLORS] || STATUS_COLORS.disabled}
          nodeColor={(n) => STATUS_COLORS[n.data?.status as keyof typeof STATUS_COLORS] || STATUS_COLORS.disabled}
          nodeBorderRadius={2}
        />
      </ReactFlow>

      {/* Legend */}
      <div className="absolute top-4 right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
          Node Status
        </h3>
        <div className="space-y-2">
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <div key={status} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded"
                style={{ backgroundColor: color }}
              />
              <span className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                {status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Node Details Panel */}
      {selectedNode && (
        <div className="absolute bottom-4 left-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 border border-gray-200 dark:border-gray-700 max-w-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              {selectedNode.name}
            </h3>
            <button
              onClick={() => selectNode(null)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              ×
            </button>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Type:</span>
              <span className="text-gray-900 dark:text-gray-100 capitalize">
                {selectedNode.type}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Status:</span>
              <span className="text-gray-900 dark:text-gray-100 capitalize">
                {selectedNode.status}
              </span>
            </div>

            {selectedNode.lastRun && (
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Last Run:</span>
                <span className="text-gray-900 dark:text-gray-100">
                  {new Date(selectedNode.lastRun).toLocaleString()}
                </span>
              </div>
            )}

            {selectedNode.duration && (
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Duration:</span>
                <span className="text-gray-900 dark:text-gray-100">
                  {selectedNode.duration}s
                </span>
              </div>
            )}

            {selectedNode.description && (
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                <p className="text-gray-600 dark:text-gray-400 text-xs">
                  {selectedNode.description}
                </p>
              </div>
            )}

            {selectedNode.dependencies.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-400 text-xs">Dependencies:</span>
                <div className="mt-1 space-y-1">
                  {selectedNode.dependencies.map(dep => (
                    <div key={dep} className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                      {dep}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
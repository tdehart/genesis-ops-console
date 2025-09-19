import { Handle, Position } from '@xyflow/react';
import { Database, GitBranch, CheckCircle, Package } from 'lucide-react';
import type { PipelineNode } from '../../types';

interface CustomNodeProps {
  data: PipelineNode & {
    isSelected: boolean;
    onSelect: () => void;
  };
}

const NODE_ICONS = {
  source: Database,
  transform: GitBranch,
  test: CheckCircle,
  output: Package,
};

const NODE_COLORS = {
  fresh: 'bg-success-500 border-success-600',
  stale: 'bg-warning-500 border-warning-600',
  failed: 'bg-error-500 border-error-600',
  disabled: 'bg-gray-500 border-gray-600',
};

export function CustomNode({ data }: CustomNodeProps) {
  const Icon = NODE_ICONS[data.type];

  return (
    <div
      className={`px-4 py-2 shadow-md rounded-md border-2 cursor-pointer transition-all duration-200 hover:shadow-lg ${
        NODE_COLORS[data.status]
      } ${
        data.isSelected ? 'ring-2 ring-primary-400 ring-offset-2' : ''
      }`}
      onClick={data.onSelect}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: 'rgba(255, 255, 255, 0.8)' }}
      />

      <div className="flex items-center gap-2 text-white">
        <Icon className="h-4 w-4" />
        <div>
          <div className="text-sm font-medium">{data.name}</div>
          <div className="text-xs opacity-80">{data.type}</div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: 'rgba(255, 255, 255, 0.8)' }}
      />
    </div>
  );
}
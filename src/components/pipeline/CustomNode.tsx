import { Handle, Position } from '@xyflow/react';
import { Database, GitBranch, CheckCircle, Package } from 'lucide-react';
import type { MissionStatus, PipelineNode } from '../../types';

interface CustomNodeProps {
  data: PipelineNode & {
    isSelected: boolean;
    onSelect: () => void;
    activeMissions?: Array<{
      id: string;
      status: MissionStatus;
      name: string;
    }>;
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
  const activeMissions = data.activeMissions ?? [];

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

      {activeMissions.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {activeMissions.slice(0, 2).map((mission) => (
            <span
              key={mission.id}
              className={`px-2 py-0.5 text-[10px] font-semibold rounded-full capitalize bg-white/90 text-gray-800`}
              title={mission.name}
            >
              {mission.status}
            </span>
          ))}
          {activeMissions.length > 2 ? (
            <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-white/60 text-gray-700">
              +{activeMissions.length - 2}
            </span>
          ) : null}
        </div>
      ) : null}

      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: 'rgba(255, 255, 255, 0.8)' }}
      />
    </div>
  );
}

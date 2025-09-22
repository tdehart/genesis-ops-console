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

const TYPE_GRADIENTS: Record<PipelineNode['type'], string> = {
  source: 'linear-gradient(135deg, #34d399, #15803d)',
  transform: 'linear-gradient(135deg, #38bdf8, #0ea5e9)',
  test: 'linear-gradient(135deg, #fbbf24, #f97316)',
  output: 'linear-gradient(135deg, #a855f7, #7c3aed)',
};

const STATUS_ACCENTS: Record<PipelineNode['status'], string> = {
  fresh: '#34d399',
  stale: '#f59e0b',
  failed: '#f87171',
  disabled: '#94a3b8',
};

const STATUS_BADGE_BG: Record<PipelineNode['status'], string> = {
  fresh: 'bg-emerald-100 text-emerald-700',
  stale: 'bg-amber-100 text-amber-700',
  failed: 'bg-rose-100 text-rose-700',
  disabled: 'bg-slate-200 text-slate-600',
};

export function CustomNode({ data }: CustomNodeProps) {
  const Icon = NODE_ICONS[data.type];
  const activeMissions = data.activeMissions ?? [];
  const accent = STATUS_ACCENTS[data.status] ?? '#94a3b8';
  const background = TYPE_GRADIENTS[data.type];
  const boxShadow = data.isSelected
    ? `0 12px 30px rgba(14, 116, 144, 0.35), 0 0 0 4px rgba(56, 189, 248, 0.45)`
    : `0 12px 24px rgba(15, 23, 42, 0.18)`;

  return (
    <div
      className='relative px-4 py-3 rounded-xl border cursor-pointer transition-all duration-200 text-white'
      style={{
        background,
        borderColor: accent,
        boxShadow,
      }}
      onClick={data.onSelect}
    >
      {data.isSelected ? (
        <span className='absolute inset-0 rounded-xl border-2 border-white/50 pointer-events-none' />
      ) : null}
      <Handle
        type='target'
        position={Position.Top}
        style={{
          background: 'rgba(255, 255, 255, 0.85)',
          width: 10,
          height: 10,
        }}
      />

      <div className='flex items-start justify-between gap-3'>
        <div className='flex items-center gap-2'>
          <span className='flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 backdrop-blur-sm'>
            <Icon className='h-4 w-4' />
          </span>
          <div>
            <div className='text-sm font-semibold leading-snug drop-shadow-sm'>
              {data.name}
            </div>
            <div className='text-xs uppercase tracking-wide text-white/80'>
              {data.type}
            </div>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 text-[11px] font-semibold rounded-full shadow-sm ${STATUS_BADGE_BG[data.status]}`}
        >
          {data.status}
        </span>
      </div>

      {activeMissions.length ? (
        <div className='mt-2 flex flex-wrap gap-1'>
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
            <span className='px-2 py-0.5 text-[10px] font-semibold rounded-full bg-white/60 text-gray-700'>
              +{activeMissions.length - 2}
            </span>
          ) : null}
        </div>
      ) : null}

      <Handle
        type='source'
        position={Position.Bottom}
        style={{
          background: 'rgba(255, 255, 255, 0.85)',
          width: 10,
          height: 10,
        }}
      />
    </div>
  );
}

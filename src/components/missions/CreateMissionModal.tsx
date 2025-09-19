import { useEffect, useMemo, useState } from 'react';
import { X, Plus, Loader2 } from 'lucide-react';
import type {
  CreateMissionDto,
  DataSource,
  MissionPriority,
  AgentName,
  MissionPipelineScope,
} from '../../types';
import { useMissionStore } from '../../stores/missionStore';
import { useDatasetStore } from '../../stores/datasetStore';
import { usePipelineStore } from '../../stores/pipelineStore';

interface CreateMissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DATA_SOURCES: { value: DataSource; label: string }[] = [
  { value: 'snowflake', label: 'Snowflake' },
  { value: 's3', label: 'Amazon S3' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mongodb', label: 'MongoDB' },
  { value: 'kafka', label: 'Apache Kafka' },
  { value: 'oracle', label: 'Oracle Database' },
  { value: 'bigquery', label: 'Google BigQuery' },
];

const PRIORITIES: { value: MissionPriority; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const AGENTS: { value: AgentName; label: string }[] = [
  { value: 'janice', label: 'Janice' },
  { value: 'eliza', label: 'Eliza' },
  { value: 'stuart', label: 'Stuart' },
  { value: 'genesis', label: 'Genesis' },
];

const GOAL_SUGGESTIONS = [
  'Migrate legacy Oracle tables to Snowflake',
  'Optimize dbt models for performance',
  'Catalog semantic layer metadata',
  'Build real-time analytics pipeline',
  'Implement data quality checks',
  'Create customer 360 view',
  'Establish data lineage tracking',
  'Migrate ETL to ELT patterns',
];

function createEmptyMissionForm(): CreateMissionDto {
  return {
    name: '',
    description: '',
    source: 'snowflake',
    goal: '',
    priority: 'medium',
    assignedAgent: 'genesis',
    estimatedDuration: 60,
  };
}

export function CreateMissionModal({
  isOpen,
  onClose,
}: CreateMissionModalProps) {
  const createMission = useMissionStore((state) => state.createMission);
  const isLoading = useMissionStore((state) => state.isLoading);

  const datasets = useDatasetStore((state) => state.datasets);
  const datasetsLoading = useDatasetStore((state) => state.isLoading);
  const fetchDatasets = useDatasetStore((state) => state.fetchDatasets);

  const pipeline = usePipelineStore((state) => state.pipeline);
  const pipelineLoading = usePipelineStore((state) => state.isLoading);
  const fetchPipeline = usePipelineStore((state) => state.fetchPipeline);

  const [formData, setFormData] = useState<CreateMissionDto>(() => createEmptyMissionForm());
  const [errors, setErrors] = useState<Partial<CreateMissionDto>>({});
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedInputDatasetIds, setSelectedInputDatasetIds] = useState<string[]>([]);
  const [selectedOutputDatasetIds, setSelectedOutputDatasetIds] = useState<string[]>([]);
  const [scopeLabel, setScopeLabel] = useState('');
  const [scopeType, setScopeType] = useState<MissionPipelineScope['scopeType']>('node');

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (!datasets.length && !datasetsLoading) {
      fetchDatasets().catch(() => undefined);
    }

    if (!pipeline && !pipelineLoading) {
      fetchPipeline().catch(() => undefined);
    }
  }, [isOpen, datasets.length, datasetsLoading, fetchDatasets, pipeline, pipelineLoading, fetchPipeline]);

  const pipelineNodes = useMemo(() => {
    if (!pipeline) {
      return [] as typeof pipeline.nodes;
    }

    return [...pipeline.nodes].sort((a, b) => {
      if (a.position.x === b.position.x) {
        return a.position.y - b.position.y;
      }
      return a.position.x - b.position.x;
    });
  }, [pipeline]);

  const pipelineNodeOrder = useMemo(() => {
    const order = new Map<string, number>();
    pipelineNodes.forEach((node, index) => {
      order.set(node.id, index);
    });
    return order;
  }, [pipelineNodes]);

  const datasetOptions = useMemo(
    () => [...datasets].sort((a, b) => a.name.localeCompare(b.name)),
    [datasets],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Partial<CreateMissionDto> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.goal.trim()) newErrors.goal = 'Goal is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const uniqueNodeIds = Array.from(new Set(selectedNodeIds));
      const derivedScopeType: MissionPipelineScope['scopeType'] = uniqueNodeIds.length > 1 && scopeType === 'node'
        ? 'path'
        : scopeType;

      const pipelineScope = uniqueNodeIds.length
        ? {
            scopeType: derivedScopeType,
            nodeIds: uniqueNodeIds,
            entryNodeId: uniqueNodeIds[0],
            terminalNodeIds: uniqueNodeIds.length > 1 ? [uniqueNodeIds[uniqueNodeIds.length - 1]] : undefined,
            label: scopeLabel || undefined,
          }
        : undefined;

      const payload: CreateMissionDto = {
        ...formData,
        pipelineScope,
        inputDatasetIds: selectedInputDatasetIds.length ? selectedInputDatasetIds : undefined,
        outputDatasetIds: selectedOutputDatasetIds.length ? selectedOutputDatasetIds : undefined,
      };

      await createMission(payload);
      resetFormState();
      onClose();
    } catch (error) {
      console.error('Failed to create mission:', error);
    }
  };

  const updateField = <K extends keyof CreateMissionDto>(field: K, value: CreateMissionDto[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const toggleNodeSelection = (nodeId: string) => {
    setSelectedNodeIds((prev) => {
      if (prev.includes(nodeId)) {
        return prev.filter((id) => id !== nodeId);
      }
      const next = [...prev, nodeId];
      return next.sort((a, b) => (pipelineNodeOrder.get(a) ?? 0) - (pipelineNodeOrder.get(b) ?? 0));
    });
  };

  const toggleInputDataset = (datasetId: string) => {
    setSelectedInputDatasetIds((prev) => (
      prev.includes(datasetId)
        ? prev.filter((id) => id !== datasetId)
        : [...prev, datasetId]
    ));
  };

  const toggleOutputDataset = (datasetId: string) => {
    setSelectedOutputDatasetIds((prev) => (
      prev.includes(datasetId)
        ? prev.filter((id) => id !== datasetId)
        : [...prev, datasetId]
    ));
  };

  const resetFormState = () => {
    setFormData(createEmptyMissionForm());
    setErrors({});
    setSelectedNodeIds([]);
    setSelectedInputDatasetIds([]);
    setSelectedOutputDatasetIds([]);
    setScopeLabel('');
    setScopeType('node');
  };

  const handleClose = () => {
    resetFormState();
    onClose();
  };

  const relationshipsLoading = isOpen && (pipelineLoading || datasetsLoading);

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 z-50 overflow-y-auto'>
      <div className='flex min-h-screen items-center justify-center p-4'>
        <div
          className='fixed inset-0 bg-black bg-opacity-50 transition-opacity'
          onClick={handleClose}
        />

        <div className='relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl'>
          <div className='flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700'>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Create New Mission
            </h2>
            <button
              onClick={handleClose}
              className='p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors'
            >
              <X className='h-5 w-5 text-gray-500' />
            </button>
          </div>

          <form onSubmit={handleSubmit} className='p-6 space-y-6'>
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Mission Name *
              </label>
              <input
                type='text'
                value={formData.name}
                onChange={(event) => updateField('name', event.target.value)}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.name ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='e.g., Customer Data Migration'
              />
              {errors.name && (
                <p className='mt-1 text-sm text-error-600'>{errors.name}</p>
              )}
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(event) => updateField('description', event.target.value)}
                rows={3}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.description ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='Describe what this mission will accomplish...'
              />
              {errors.description && (
                <p className='mt-1 text-sm text-error-600'>
                  {errors.description}
                </p>
              )}
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                  Data Source
                </label>
                <select
                  value={formData.source}
                  onChange={(event) => updateField('source', event.target.value as DataSource)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100'
                >
                  {DATA_SOURCES.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(event) => updateField('priority', event.target.value as MissionPriority)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100'
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Goal *
              </label>
              <input
                type='text'
                value={formData.goal}
                onChange={(event) => updateField('goal', event.target.value)}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.goal ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='What should this mission achieve?'
                list='goal-suggestions'
              />
              <datalist id='goal-suggestions'>
                {GOAL_SUGGESTIONS.map((suggestion, index) => (
                  <option key={index} value={suggestion} />
                ))}
              </datalist>
              {errors.goal && (
                <p className='mt-1 text-sm text-error-600'>{errors.goal}</p>
              )}
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                  Assigned Agent
                </label>
                <select
                  value={formData.assignedAgent}
                  onChange={(event) => updateField('assignedAgent', event.target.value as AgentName)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100'
                >
                  {AGENTS.map((agent) => (
                    <option key={agent.value} value={agent.value}>
                      {agent.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                  Estimated Duration (minutes)
                </label>
                <input
                  type='number'
                  min='5'
                  max='1440'
                  value={formData.estimatedDuration}
                  onChange={(event) => updateField('estimatedDuration', parseInt(event.target.value, 10) || 0)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100'
                />
              </div>
            </div>

            <div className='border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-4'>
              <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
                <div>
                  <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
                    Pipeline scope
                  </h3>
                  <p className='text-xs text-gray-500 dark:text-gray-400'>
                    Select which pipeline nodes and datasets this mission should target.
                  </p>
                </div>
                <div className='flex items-center gap-2'>
                  <label htmlFor='mission-scope-type' className='text-xs font-medium text-gray-600 dark:text-gray-300'>
                    Scope type
                  </label>
                  <select
                    id='mission-scope-type'
                    value={scopeType}
                    onChange={(event) => setScopeType(event.target.value as MissionPipelineScope['scopeType'])}
                    className='px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-100'
                  >
                    <option value='node'>Single node</option>
                    <option value='path'>Segment / path</option>
                    <option value='stage'>Stage</option>
                    <option value='full'>Entire pipeline</option>
                  </select>
                </div>
              </div>

              <div className='space-y-3'>
                <div>
                  <label className='block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1'>
                    Scope label (optional)
                  </label>
                  <input
                    type='text'
                    value={scopeLabel}
                    onChange={(event) => setScopeLabel(event.target.value)}
                    placeholder='e.g., Customer analytics refresh'
                    className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
                  />
                </div>

                <div>
                  <div className='flex items-center justify-between mb-2'>
                    <span className='text-xs font-medium text-gray-600 dark:text-gray-300'>
                      Target pipeline nodes
                    </span>
                    <span className='text-[11px] text-gray-500 dark:text-gray-400'>
                      {selectedNodeIds.length} selected
                    </span>
                  </div>
                  <div className='max-h-40 overflow-y-auto rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 space-y-2 text-xs text-gray-600 dark:text-gray-300'>
                    {relationshipsLoading ? (
                      <div className='flex items-center gap-2 text-gray-500 dark:text-gray-400'>
                        <Loader2 className='h-3.5 w-3.5 animate-spin' />
                        Loading pipeline nodes…
                      </div>
                    ) : pipelineNodes.length ? (
                      pipelineNodes.map((node) => (
                        <label
                          key={node.id}
                          className='flex items-center gap-2 cursor-pointer select-none'
                        >
                          <input
                            type='checkbox'
                            className='rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500'
                            checked={selectedNodeIds.includes(node.id)}
                            onChange={() => toggleNodeSelection(node.id)}
                          />
                          <span className='flex-1 truncate'>
                            {node.name}
                          </span>
                        </label>
                      ))
                    ) : (
                      <p className='text-gray-500 dark:text-gray-400'>No pipeline metadata available.</p>
                    )}
                  </div>
                </div>

                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <div>
                    <div className='flex items-center justify-between mb-2'>
                      <span className='text-xs font-medium text-gray-600 dark:text-gray-300'>
                        Input datasets
                      </span>
                      <span className='text-[11px] text-gray-500 dark:text-gray-400'>
                        {selectedInputDatasetIds.length} selected
                      </span>
                    </div>
                    <div className='max-h-40 overflow-y-auto rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 space-y-2 text-xs text-gray-600 dark:text-gray-300'>
                      {relationshipsLoading ? (
                        <div className='flex items-center gap-2 text-gray-500 dark:text-gray-400'>
                          <Loader2 className='h-3.5 w-3.5 animate-spin' />
                          Loading datasets…
                        </div>
                      ) : datasetOptions.length ? (
                        datasetOptions.map((dataset) => (
                          <label
                            key={`input-${dataset.id}`}
                            className='flex items-center gap-2 cursor-pointer select-none'
                          >
                            <input
                              type='checkbox'
                              className='rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500'
                              checked={selectedInputDatasetIds.includes(dataset.id)}
                              onChange={() => toggleInputDataset(dataset.id)}
                            />
                            <span className='flex-1 truncate'>
                              {dataset.name}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className='text-gray-500 dark:text-gray-400'>No datasets available.</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className='flex items-center justify-between mb-2'>
                      <span className='text-xs font-medium text-gray-600 dark:text-gray-300'>
                        Output datasets
                      </span>
                      <span className='text-[11px] text-gray-500 dark:text-gray-400'>
                        {selectedOutputDatasetIds.length} selected
                      </span>
                    </div>
                    <div className='max-h-40 overflow-y-auto rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 space-y-2 text-xs text-gray-600 dark:text-gray-300'>
                      {relationshipsLoading ? (
                        <div className='flex items-center gap-2 text-gray-500 dark:text-gray-400'>
                          <Loader2 className='h-3.5 w-3.5 animate-spin' />
                          Loading datasets…
                        </div>
                      ) : datasetOptions.length ? (
                        datasetOptions.map((dataset) => (
                          <label
                            key={`output-${dataset.id}`}
                            className='flex items-center gap-2 cursor-pointer select-none'
                          >
                            <input
                              type='checkbox'
                              className='rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500'
                              checked={selectedOutputDatasetIds.includes(dataset.id)}
                              onChange={() => toggleOutputDataset(dataset.id)}
                            />
                            <span className='flex-1 truncate'>
                              {dataset.name}
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className='text-gray-500 dark:text-gray-400'>No datasets available.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className='flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700'>
              <button
                type='button'
                onClick={handleClose}
                className='btn-secondary'
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type='submit'
                className='btn-primary flex items-center gap-2'
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Plus className='h-4 w-4' />
                )}
                Create Mission
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

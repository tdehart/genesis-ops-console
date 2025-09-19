import { useState } from 'react';
import { X, Plus, Loader2 } from 'lucide-react';
import type {
  CreateMissionDto,
  DataSource,
  MissionPriority,
  AgentName,
} from '../../types';
import { useMissionStore } from '../../stores/missionStore';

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

export function CreateMissionModal({
  isOpen,
  onClose,
}: CreateMissionModalProps) {
  const createMission = useMissionStore((state) => state.createMission);
  const isLoading = useMissionStore((state) => state.isLoading);

  const [formData, setFormData] = useState<CreateMissionDto>({
    name: '',
    description: '',
    source: 'snowflake',
    goal: '',
    priority: 'medium',
    assignedAgent: 'genesis',
    estimatedDuration: 60,
  });

  const [errors, setErrors] = useState<Partial<CreateMissionDto>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Simple validation
    const newErrors: Partial<CreateMissionDto> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.description.trim())
      newErrors.description = 'Description is required';
    if (!formData.goal.trim()) newErrors.goal = 'Goal is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      await createMission(formData);
      onClose();
      // Reset form
      setFormData({
        name: '',
        description: '',
        source: 'snowflake',
        goal: '',
        priority: 'medium',
        assignedAgent: 'genesis',
        estimatedDuration: 60,
      });
      setErrors({});
    } catch (error) {
      console.error('Failed to create mission:', error);
    }
  };

  const updateField = <K extends keyof CreateMissionDto>(
    field: K,
    value: CreateMissionDto[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 z-50 overflow-y-auto'>
      <div className='flex min-h-screen items-center justify-center p-4'>
        {/* Backdrop */}
        <div
          className='fixed inset-0 bg-black bg-opacity-50 transition-opacity'
          onClick={onClose}
        />

        {/* Modal */}
        <div className='relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl'>
          {/* Header */}
          <div className='flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700'>
            <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
              Create New Mission
            </h2>
            <button
              onClick={onClose}
              className='p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors'
            >
              <X className='h-5 w-5 text-gray-500' />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className='p-6 space-y-6'>
            {/* Name */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Mission Name *
              </label>
              <input
                type='text'
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.name ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='e.g., Customer Data Migration'
              />
              {errors.name && (
                <p className='mt-1 text-sm text-error-600'>{errors.name}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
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

            {/* Source and Priority */}
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                  Data Source
                </label>
                <select
                  value={formData.source}
                  onChange={(e) =>
                    updateField('source', e.target.value as DataSource)
                  }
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
                  onChange={(e) =>
                    updateField('priority', e.target.value as MissionPriority)
                  }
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

            {/* Goal */}
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Goal *
              </label>
              <input
                type='text'
                value={formData.goal}
                onChange={(e) => updateField('goal', e.target.value)}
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

            {/* Agent and Duration */}
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                  Assigned Agent
                </label>
                <select
                  value={formData.assignedAgent}
                  onChange={(e) =>
                    updateField('assignedAgent', e.target.value as AgentName)
                  }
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
                  onChange={(e) =>
                    updateField('estimatedDuration', parseInt(e.target.value))
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100'
                />
              </div>
            </div>

            {/* Actions */}
            <div className='flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700'>
              <button
                type='button'
                onClick={onClose}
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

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
  'Stabilize the customer analytics refresh',
  'Investigate order quality alerts',
  'Backfill revenue metrics for last quarter',
  'Fix freshness issues on downstream dashboards',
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

  const [formData, setFormData] = useState<CreateMissionDto>(() =>
    createEmptyMissionForm()
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof CreateMissionDto | 'intent', string>>
  >({});
  const [missionIntent, setMissionIntent] = useState('');

  const updateField = <K extends keyof CreateMissionDto>(
    field: K,
    value: CreateMissionDto[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const resetFormState = () => {
    setFormData(createEmptyMissionForm());
    setMissionIntent('');
    setErrors({});
  };

  const handleClose = () => {
    resetFormState();
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const newErrors: typeof errors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.description.trim())
      newErrors.description = 'Description is required';
    if (!formData.goal.trim()) newErrors.goal = 'Goal is required';
    if (!missionIntent.trim())
      newErrors.intent = 'Describe what the agent should do';

    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    try {
      await createMission({
        ...formData,
        description: `${formData.description}\n\nIntent: ${missionIntent.trim()}`,
      });
      resetFormState();
      onClose();
    } catch (error) {
      console.error('Failed to create mission:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 z-50 overflow-y-auto'>
      <div className='flex min-h-screen items-center justify-center p-4'>
        <div
          className='fixed inset-0 bg-black bg-opacity-50 transition-opacity'
          onClick={handleClose}
        />

        <div className='relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-xl'>
          <header className='flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700'>
            <div>
              <h2 className='text-xl font-semibold text-gray-900 dark:text-gray-100'>
                Create Mission
              </h2>
              <p className='text-sm text-gray-500 dark:text-gray-400'>
                Describe the outcome you want—the agent will infer the rest.
              </p>
            </div>
            <button
              type='button'
              onClick={handleClose}
              className='p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors'
            >
              <X className='h-5 w-5 text-gray-500' />
            </button>
          </header>

          <form onSubmit={handleSubmit} className='p-6 space-y-6'>
            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Mission name *
              </label>
              <input
                type='text'
                value={formData.name}
                onChange={(event) => updateField('name', event.target.value)}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.name ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='Customer Insights Refresh'
              />
              {errors.name && (
                <p className='mt-1 text-sm text-error-600'>{errors.name}</p>
              )}
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Short description *
              </label>
              <textarea
                value={formData.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                rows={3}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.description ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder="Briefly explain why you're starting this mission"
              />
              {errors.description && (
                <p className='mt-1 text-sm text-error-600'>
                  {errors.description}
                </p>
              )}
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
                placeholder='Keep the customer analytics mart fresh for GTM'
                list='goal-suggestions'
              />
              <datalist id='goal-suggestions'>
                {GOAL_SUGGESTIONS.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
              {errors.goal && (
                <p className='mt-1 text-sm text-error-600'>{errors.goal}</p>
              )}
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
              <FieldSelect
                label='Source'
                value={formData.source}
                onChange={(value) => updateField('source', value as DataSource)}
                options={DATA_SOURCES}
              />
              <FieldSelect
                label='Priority'
                value={formData.priority}
                onChange={(value) =>
                  updateField('priority', value as MissionPriority)
                }
                options={PRIORITIES}
              />
              <FieldSelect
                label='Agent'
                value={formData.assignedAgent}
                onChange={(value) =>
                  updateField('assignedAgent', value as AgentName)
                }
                options={AGENTS}
              />
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Estimated duration (minutes)
              </label>
              <input
                type='number'
                min={5}
                max={1440}
                value={formData.estimatedDuration}
                onChange={(event) =>
                  updateField(
                    'estimatedDuration',
                    parseInt(event.target.value, 10) || 0
                  )
                }
                className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
              />
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                Mission intent *
              </label>
              <textarea
                value={missionIntent}
                onChange={(event) => {
                  setMissionIntent(event.target.value);
                  if (errors.intent) {
                    setErrors((prev) => ({ ...prev, intent: undefined }));
                  }
                }}
                rows={4}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.intent ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='Describe the query, anomaly, or business question. The agent will select the relevant pipeline nodes and datasets automatically.'
              />
              {errors.intent && (
                <p className='mt-1 text-sm text-error-600'>{errors.intent}</p>
              )}
            </div>

            <footer className='flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700'>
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
            </footer>
          </form>
        </div>
      </div>
    </div>
  );
}

interface FieldSelectProps<TValue extends string> {
  label: string;
  value: TValue;
  onChange: (value: string) => void;
  options: { value: TValue; label: string }[];
}

function FieldSelect<TValue extends string>({
  label,
  value,
  onChange,
  options,
}: FieldSelectProps<TValue>) {
  return (
    <div className='flex flex-col'>
      <label className='text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
        {label}
      </label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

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

const GOAL_SUGGESTIONS = [
  'Refresh customer churn analytics with latest behavioral data',
  'Investigate order quality alerts and fix data pipeline issues',
  'Backfill revenue metrics for Q4 board presentation',
  'Fix freshness issues on downstream customer dashboards',
  'Update inventory forecasting model with recent sales trends',
  'Validate and clean customer support ticket data',
];

// Auto-populate logic based on goal keywords
function inferMissionDefaults(goal: string): {
  source: DataSource;
  priority: MissionPriority;
  assignedAgent: AgentName;
  estimatedDuration: number;
} {
  const goalLower = goal.toLowerCase();

  // Infer data source
  let source: DataSource = 'snowflake'; // default
  if (goalLower.includes('s3') || goalLower.includes('file')) source = 's3';
  else if (goalLower.includes('mongo') || goalLower.includes('document'))
    source = 'mongodb';
  else if (goalLower.includes('kafka') || goalLower.includes('stream'))
    source = 'kafka';
  else if (goalLower.includes('postgres') || goalLower.includes('pg'))
    source = 'postgresql';
  else if (goalLower.includes('bigquery') || goalLower.includes('gcp'))
    source = 'bigquery';
  else if (goalLower.includes('oracle')) source = 'oracle';

  // Infer priority
  let priority: MissionPriority = 'medium'; // default
  if (
    goalLower.includes('urgent') ||
    goalLower.includes('critical') ||
    goalLower.includes('broken') ||
    goalLower.includes('fix')
  ) {
    priority = 'high';
  } else if (
    goalLower.includes('maintenance') ||
    goalLower.includes('cleanup') ||
    goalLower.includes('optimize')
  ) {
    priority = 'low';
  }

  // Infer agent
  let assignedAgent: AgentName = 'genesis'; // default
  if (
    goalLower.includes('analytics') ||
    goalLower.includes('dashboard') ||
    goalLower.includes('metric')
  ) {
    assignedAgent = 'janice';
  } else if (
    goalLower.includes('quality') ||
    goalLower.includes('validation') ||
    goalLower.includes('clean')
  ) {
    assignedAgent = 'eliza';
  } else if (
    goalLower.includes('pipeline') ||
    goalLower.includes('transform') ||
    goalLower.includes('etl')
  ) {
    assignedAgent = 'stuart';
  }

  // Infer duration
  let estimatedDuration = 60; // default 1 hour
  if (
    goalLower.includes('backfill') ||
    goalLower.includes('historical') ||
    goalLower.includes('model')
  ) {
    estimatedDuration = 180; // 3 hours
  } else if (
    goalLower.includes('fix') ||
    goalLower.includes('investigate') ||
    goalLower.includes('urgent')
  ) {
    estimatedDuration = 45; // 45 minutes
  } else if (goalLower.includes('refresh') || goalLower.includes('update')) {
    estimatedDuration = 90; // 1.5 hours
  }

  return { source, priority, assignedAgent, estimatedDuration };
}

function createEmptyMissionForm(): CreateMissionDto {
  return {
    name: '',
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
    Partial<Record<keyof CreateMissionDto, string>>
  >({});

  const updateField = <K extends keyof CreateMissionDto>(
    field: K,
    value: CreateMissionDto[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // Auto-populate fields when goal changes
  const updateGoal = (goal: string) => {
    const inferred = inferMissionDefaults(goal);
    setFormData((prev) => ({
      ...prev,
      goal,
      ...inferred,
    }));
    if (errors.goal) {
      setErrors((prev) => ({ ...prev, goal: undefined }));
    }
  };

  const resetFormState = () => {
    setFormData(createEmptyMissionForm());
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
    if (!formData.goal.trim()) newErrors.goal = 'Goal is required';

    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    try {
      await createMission(formData);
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
                Describe your goal—we'll automatically infer the data source,
                priority, and agent.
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
                placeholder='Customer Churn Analytics Refresh'
              />
              {errors.name && (
                <p className='mt-1 text-sm text-error-600'>{errors.name}</p>
              )}
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
                What do you want to accomplish? *
              </label>
              <textarea
                value={formData.goal}
                onChange={(event) => updateGoal(event.target.value)}
                rows={4}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 ${
                  errors.goal ? 'border-error-500' : 'border-gray-300'
                }`}
                placeholder='Describe your goal, the data you need, or the issue you want to investigate. For example: "Refresh customer churn analytics with latest behavioral data and update downstream dashboards"'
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

            {formData.goal && (
              <div className='bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4'>
                <h4 className='text-sm font-medium text-gray-700 dark:text-gray-300 mb-3'>
                  Auto-inferred Configuration
                </h4>
                <div className='grid grid-cols-2 gap-4 text-sm'>
                  <div>
                    <span className='text-gray-600 dark:text-gray-400'>
                      Data Source:
                    </span>
                    <span className='ml-2 font-medium text-gray-900 dark:text-gray-100 capitalize'>
                      {formData.source}
                    </span>
                  </div>
                  <div>
                    <span className='text-gray-600 dark:text-gray-400'>
                      Priority:
                    </span>
                    <span className='ml-2 font-medium text-gray-900 dark:text-gray-100 capitalize'>
                      {formData.priority}
                    </span>
                  </div>
                  <div>
                    <span className='text-gray-600 dark:text-gray-400'>
                      Agent:
                    </span>
                    <span className='ml-2 font-medium text-gray-900 dark:text-gray-100 capitalize'>
                      {formData.assignedAgent}
                    </span>
                  </div>
                  <div>
                    <span className='text-gray-600 dark:text-gray-400'>
                      Est. Duration:
                    </span>
                    <span className='ml-2 font-medium text-gray-900 dark:text-gray-100'>
                      {formData.estimatedDuration} min
                    </span>
                  </div>
                </div>
              </div>
            )}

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

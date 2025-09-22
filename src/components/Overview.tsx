import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useMissionStore } from '../stores/missionStore';
import {
  Target,
  Database,
  GitBranch,
  MessageSquare,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { StatusBadge } from './shared/StatusBadge';

export function Overview() {
  const { missions, fetchMissions } = useMissionStore();

  useEffect(() => {
    fetchMissions();
  }, [fetchMissions]);

  const stats = {
    total: missions.length,
    running: missions.filter((m) => m.status === 'running').length,
    succeeded: missions.filter((m) => m.status === 'succeeded').length,
    failed: missions.filter((m) => m.status === 'failed').length,
  };

  const recentMissions = missions.slice(0, 5);
  const successRate =
    stats.total > 0 ? Math.round((stats.succeeded / stats.total) * 100) : 0;

  const quickActions = [
    {
      name: 'Missions',
      description: 'Monitor and manage data missions',
      href: '/missions',
      icon: Target,
      color: 'bg-primary-500',
      stats: `${stats.running} running`,
    },
    {
      name: 'Datasets',
      description: 'Browse data catalog',
      href: '/datasets',
      icon: Database,
      color: 'bg-success-500',
      stats: '50+ tables',
    },
    {
      name: 'Pipeline',
      description: 'View data pipeline DAG',
      href: '/pipeline',
      icon: GitBranch,
      color: 'bg-warning-500',
      stats: '12 nodes',
    },
    {
      name: 'Chat',
      description: 'Talk to Genesis agent',
      href: '/chat',
      icon: MessageSquare,
      color: 'bg-blue-500',
      stats: 'AI assistant',
    },
  ];

  return (
    <div className='h-full overflow-auto bg-gray-50 dark:bg-gray-900'>
      <div className='p-8'>
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-gray-900 dark:text-gray-100'>
            Welcome to Genesis Computing
          </h1>
          <p className='text-gray-600 dark:text-gray-400 mt-2'>
            Monitor your autonomous data agents and missions
          </p>
        </div>

        {/* Key Metrics */}
        <div className='grid grid-cols-1 md:grid-cols-4 gap-6 mb-8'>
          <div className='card p-6'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  Total Missions
                </p>
                <p className='text-3xl font-bold text-gray-900 dark:text-gray-100'>
                  {stats.total}
                </p>
              </div>
              <div className='w-12 h-12 bg-primary-100 dark:bg-primary-900/50 rounded-lg flex items-center justify-center'>
                <Target className='h-6 w-6 text-primary-600 dark:text-primary-400' />
              </div>
            </div>
          </div>

          <div className='card p-6'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  Running Now
                </p>
                <p className='text-3xl font-bold text-blue-600 dark:text-blue-400'>
                  {stats.running}
                </p>
              </div>
              <div className='w-12 h-12 bg-blue-100 dark:bg-blue-900/50 rounded-lg flex items-center justify-center'>
                <Activity className='h-6 w-6 text-blue-600 dark:text-blue-400' />
              </div>
            </div>
          </div>

          <div className='card p-6'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  Success Rate
                </p>
                <p className='text-3xl font-bold text-success-600 dark:text-success-400'>
                  {successRate}%
                </p>
              </div>
              <div className='w-12 h-12 bg-success-100 dark:bg-success-900/50 rounded-lg flex items-center justify-center'>
                <TrendingUp className='h-6 w-6 text-success-600 dark:text-success-400' />
              </div>
            </div>
          </div>

          <div className='card p-6'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-sm font-medium text-gray-600 dark:text-gray-400'>
                  Failed Missions
                </p>
                <p className='text-3xl font-bold text-error-600 dark:text-error-400'>
                  {stats.failed}
                </p>
              </div>
              <div className='w-12 h-12 bg-error-100 dark:bg-error-900/50 rounded-lg flex items-center justify-center'>
                <Target className='h-6 w-6 text-error-600 dark:text-error-400' />
              </div>
            </div>
          </div>
        </div>

        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
          {/* Quick Actions */}
          <div className='card p-6'>
            <h2 className='text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4'>
              Quick Actions
            </h2>
            <div className='grid grid-cols-2 gap-4'>
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.name}
                    to={action.href}
                    className='p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-600 transition-colors group'
                  >
                    <div className='flex items-center gap-3 mb-2'>
                      <div
                        className={`w-8 h-8 ${action.color} rounded-lg flex items-center justify-center`}
                      >
                        <Icon className='h-4 w-4 text-white' />
                      </div>
                      <h3 className='font-medium text-gray-900 dark:text-gray-100 group-hover:text-primary-600 dark:group-hover:text-primary-400'>
                        {action.name}
                      </h3>
                    </div>
                    <p className='text-sm text-gray-600 dark:text-gray-400 mb-2'>
                      {action.description}
                    </p>
                    <p className='text-xs text-gray-500 dark:text-gray-500'>
                      {action.stats}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Recent Missions */}
          <div className='card p-6'>
            <div className='flex items-center justify-between mb-4'>
              <h2 className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
                Recent Missions
              </h2>
              <Link
                to='/missions'
                className='text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300'
              >
                View all
              </Link>
            </div>
            <div className='space-y-3'>
              {recentMissions.map((mission) => (
                <div
                  key={mission.id}
                  className='flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg'
                >
                  <div className='flex-1'>
                    <h3 className='font-medium text-gray-900 dark:text-gray-100 text-sm truncate'>
                      {mission.name}
                    </h3>
                    <p className='text-xs text-gray-600 dark:text-gray-400 truncate'>
                      {mission.goal}
                    </p>
                  </div>
                  <div className='ml-4'>
                    <StatusBadge status={mission.status} size='sm' animated />
                  </div>
                </div>
              ))}

              {recentMissions.length === 0 && (
                <div className='text-center py-4 text-gray-500 dark:text-gray-400'>
                  <p className='text-sm'>No missions yet</p>
                  <Link
                    to='/missions'
                    className='text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm'
                  >
                    Create your first mission
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

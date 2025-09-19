import { useEffect, useRef, useState } from 'react';
import { useLogStore } from '../../stores/logStore';
import { useMissionStore } from '../../stores/missionStore';
import type { LogLevel } from '../../types';
import {
  Terminal,
  Download,
  Trash2,
  Maximize,
  Search,
  ChevronDown,
  AlertCircle,
  Info,
  AlertTriangle,
  Bug,
} from 'lucide-react';

const LOG_LEVEL_CONFIG = {
  DEBUG: {
    icon: Bug,
    color: 'text-gray-500',
    bg: 'bg-gray-100 dark:bg-gray-800',
  },
  INFO: {
    icon: Info,
    color: 'text-blue-500',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
  },
  WARN: {
    icon: AlertTriangle,
    color: 'text-warning-500',
    bg: 'bg-warning-50 dark:bg-warning-900/20',
  },
  ERROR: {
    icon: AlertCircle,
    color: 'text-error-500',
    bg: 'bg-error-50 dark:bg-error-900/20',
  },
};

export function LogPanel() {
  const { selectedMission } = useMissionStore();
  const {
    logs,
    activeMissionId,
    isLoading,
    autoScroll,
    setActiveMission,
    toggleAutoScroll,
    clearLogs,
  } = useLogStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<LogLevel[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNewLogsIndicator, setShowNewLogsIndicator] = useState(false);

  const logContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const missionLogs = selectedMission ? logs.get(selectedMission.id) || [] : [];

  const filteredLogs = missionLogs.filter((log) => {
    const matchesSearch =
      !searchTerm ||
      log.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel =
      levelFilter.length === 0 || levelFilter.includes(log.level);
    return matchesSearch && matchesLevel;
  });

  useEffect(() => {
    if (selectedMission && activeMissionId !== selectedMission.id) {
      setActiveMission(selectedMission.id);
    }
  }, [selectedMission, activeMissionId, setActiveMission]);

  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
      setShowNewLogsIndicator(false);
    }
  }, [filteredLogs.length, autoScroll]);

  useEffect(() => {
    const container = logContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;

      if (!isNearBottom && autoScroll) {
        setShowNewLogsIndicator(true);
      } else if (isNearBottom) {
        setShowNewLogsIndicator(false);
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [autoScroll]);

  const handleDownloadLogs = () => {
    if (!selectedMission) return;

    const logText = missionLogs
      .map((log) => `[${log.timestamp}] ${log.level}: ${log.message}`)
      .join('\n');

    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mission-${selectedMission.id}-logs.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleClearLogs = () => {
    if (selectedMission) {
      clearLogs(selectedMission.id);
    }
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowNewLogsIndicator(false);
  };

  if (!selectedMission) {
    return (
      <div className='h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900/50'>
        <div className='text-center text-gray-500 dark:text-gray-400'>
          <Terminal className='h-12 w-12 mx-auto mb-4' />
          <p className='text-lg'>Select a mission to view logs</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col h-full bg-gray-900 text-gray-100 terminal-font ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* Header */}
      <div className='flex items-center justify-between p-4 border-b border-gray-700 bg-gray-800'>
        <div className='flex items-center gap-3'>
          <Terminal className='h-5 w-5 text-success-400' />
          <h3 className='font-semibold'>{selectedMission.name} - Logs</h3>
          <span className='text-sm text-gray-400'>
            ({filteredLogs.length} entries)
          </span>
        </div>

        <div className='flex items-center gap-2'>
          <div className='flex items-center gap-2 mr-4'>
            <label className='flex items-center gap-2 text-sm'>
              <input
                type='checkbox'
                checked={autoScroll}
                onChange={toggleAutoScroll}
                className='rounded border-gray-600 bg-gray-700 text-success-500 focus:ring-success-500'
              />
              Auto-scroll
            </label>
          </div>

          <button
            onClick={handleDownloadLogs}
            className='p-2 hover:bg-gray-700 rounded text-gray-400 hover:text-gray-200'
            title='Download logs'
          >
            <Download className='h-4 w-4' />
          </button>

          <button
            onClick={handleClearLogs}
            className='p-2 hover:bg-gray-700 rounded text-gray-400 hover:text-gray-200'
            title='Clear logs'
          >
            <Trash2 className='h-4 w-4' />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className='p-2 hover:bg-gray-700 rounded text-gray-400 hover:text-gray-200'
            title='Toggle fullscreen'
          >
            <Maximize className='h-4 w-4' />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className='p-4 border-b border-gray-700 bg-gray-800 space-y-3'>
        <div className='flex gap-4'>
          <div className='flex-1 relative'>
            <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
            <input
              type='text'
              placeholder='Search logs...'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className='w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 placeholder-gray-400 focus:outline-none focus:border-success-500'
            />
          </div>
        </div>

        <div className='flex gap-2'>
          {(['DEBUG', 'INFO', 'WARN', 'ERROR'] as LogLevel[]).map((level) => {
            const config = LOG_LEVEL_CONFIG[level];
            const isActive = levelFilter.includes(level);

            return (
              <button
                key={level}
                onClick={() => {
                  setLevelFilter((prev) =>
                    isActive
                      ? prev.filter((l) => l !== level)
                      : [...prev, level]
                  );
                }}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  isActive
                    ? `${config.color} ${config.bg}`
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Log Content */}
      <div
        ref={logContainerRef}
        className='flex-1 overflow-auto p-4 space-y-1 relative'
      >
        {isLoading && (
          <div className='flex items-center justify-center py-8'>
            <div className='animate-spin rounded-full h-6 w-6 border-b-2 border-success-500'></div>
          </div>
        )}

        {filteredLogs.length === 0 && !isLoading && (
          <div className='text-center py-8 text-gray-500'>
            {searchTerm || levelFilter.length > 0
              ? 'No logs match your filters'
              : 'No logs available'}
          </div>
        )}

        {filteredLogs.map((log) => {
          const config = LOG_LEVEL_CONFIG[log.level];
          const Icon = config.icon;

          return (
            <div
              key={log.id}
              className='flex items-start gap-3 py-1 px-2 hover:bg-gray-800/50 rounded text-sm'
            >
              <span className='text-xs text-gray-500 w-20 flex-shrink-0 mt-0.5'>
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>

              <div
                className={`flex items-center gap-1 w-12 flex-shrink-0 ${config.color}`}
              >
                <Icon className='h-3 w-3' />
                <span className='text-xs font-medium'>{log.level}</span>
              </div>

              <span className='flex-1 break-all'>{log.message}</span>

              {log.metadata && (
                <span className='text-xs text-gray-500 flex-shrink-0'>
                  {JSON.stringify(log.metadata)}
                </span>
              )}
            </div>
          );
        })}

        <div ref={bottomRef} />

        {/* New logs indicator */}
        {showNewLogsIndicator && (
          <button
            onClick={scrollToBottom}
            className='fixed bottom-6 right-6 bg-success-500 hover:bg-success-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm font-medium z-10'
          >
            <ChevronDown className='h-4 w-4' />
            New logs ↓
          </button>
        )}
      </div>
    </div>
  );
}

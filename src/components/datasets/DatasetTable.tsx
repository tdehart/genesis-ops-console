import { useEffect, useState } from 'react';
import { useDatasetStore } from '../../stores/datasetStore';
import type { Dataset } from '../../types';
import {
  Search,
  Download,
  Eye,
  Filter,
  ChevronDown,
  Database,
  Calendar,
  AlertCircle,
  RefreshCw,
  Activity,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { DatasetDetailPanel } from './DatasetDetailPanel';

const HEALTH_COLORS = {
  healthy: 'text-success-600 bg-success-100 dark:bg-success-900/20',
  stale: 'text-warning-600 bg-warning-100 dark:bg-warning-900/20',
  failed: 'text-error-600 bg-error-100 dark:bg-error-900/20',
};

export function DatasetTable() {
  const {
    datasets,
    selectedDataset,
    isLoading,
    error,
    searchTerm,
    healthFilter,
    fetchDatasets,
    selectDataset,
    setSearchTerm,
    setHealthFilter,
  } = useDatasetStore();

  const [sortField, setSortField] = useState<keyof Dataset>('updatedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [visibleColumns] = useState({
    name: true,
    tableType: true,
    rowCount: true,
    sizeBytes: true,
    health: true,
    owner: true,
    updatedAt: true,
    lastRefreshed: true,
    latestMissionId: true,
  });

  useEffect(() => {
    fetchDatasets();
  }, [fetchDatasets]);

  const handleSort = (field: keyof Dataset) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const formatBytes = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const filteredAndSortedDatasets = datasets
    .filter((dataset) => {
      if (healthFilter.length > 0 && !healthFilter.includes(dataset.health)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }

      return 0;
    });

  const exportToCSV = () => {
    const headers = Object.keys(visibleColumns).filter(
      (key) => visibleColumns[key as keyof typeof visibleColumns]
    );
    const csvContent = [
      headers.join(','),
      ...filteredAndSortedDatasets.map((dataset) =>
        headers
          .map((header) => {
            const value = dataset[header as keyof Dataset];
            return typeof value === 'string' ? `"${value}"` : value;
          })
          .join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'datasets.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className='h-full flex flex-col lg:flex-row'>
      <div className='flex-1 min-w-0 flex flex-col'>
        {/* Header */}
        <div className='px-4 py-4 sm:p-6 border-b border-gray-200 dark:border-gray-700'>
          <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
            <div>
              <h1 className='text-2xl font-bold text-gray-900 dark:text-gray-100'>
                Data Catalog
              </h1>
              <p className='text-gray-600 dark:text-gray-400'>
                Browse and manage your datasets
              </p>
            </div>
            <div className='flex items-center gap-3'>
              <button
                onClick={exportToCSV}
                className='btn-secondary flex items-center gap-2'
              >
                <Download className='h-4 w-4' />
                Export CSV
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className='mt-4 flex flex-col gap-3 lg:flex-row lg:items-center'>
            <div className='flex-1 relative'>
              <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
              <input
                type='text'
                placeholder='Search datasets...'
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className='w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100'
              />
            </div>

            <div className='flex items-center gap-2'>
              <Filter className='h-4 w-4 text-gray-500' />
              {(['healthy', 'stale', 'failed'] as const).map((health) => (
                <button
                  key={health}
                  onClick={() => {
                    const newFilter = healthFilter.includes(health)
                      ? healthFilter.filter((h) => h !== health)
                      : [...healthFilter, health];
                    setHealthFilter(newFilter);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    healthFilter.includes(health)
                      ? HEALTH_COLORS[health]
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {health}
                </button>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className='mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4'>
            <div className='bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3'>
              <div className='text-sm text-gray-600 dark:text-gray-400'>
                Total Tables
              </div>
              <div className='text-2xl font-bold text-gray-900 dark:text-gray-100'>
                {datasets.length}
              </div>
            </div>
            <div className='bg-success-50 dark:bg-success-900/20 rounded-lg p-3'>
              <div className='text-sm text-success-600 dark:text-success-400'>
                Healthy
              </div>
              <div className='text-2xl font-bold text-success-700 dark:text-success-300'>
                {datasets.filter((d) => d.health === 'healthy').length}
              </div>
            </div>
            <div className='bg-warning-50 dark:bg-warning-900/20 rounded-lg p-3'>
              <div className='text-sm text-warning-600 dark:text-warning-400'>
                Stale
              </div>
              <div className='text-2xl font-bold text-warning-700 dark:text-warning-300'>
                {datasets.filter((d) => d.health === 'stale').length}
              </div>
            </div>
            <div className='bg-error-50 dark:bg-error-900/20 rounded-lg p-3'>
              <div className='text-sm text-error-600 dark:text-error-400'>
                Failed
              </div>
              <div className='text-2xl font-bold text-error-700 dark:text-error-300'>
                {datasets.filter((d) => d.health === 'failed').length}
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className='flex-1 min-h-0'>
          {error && (
            <div className='m-4 sm:m-6 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg p-4'>
              <div className='flex items-center gap-3'>
                <AlertCircle className='h-5 w-5 text-error-600 dark:text-error-400 flex-shrink-0' />
                <div className='flex-1'>
                  <p className='text-error-800 dark:text-error-200 font-medium'>
                    Error loading datasets
                  </p>
                  <p className='text-error-600 dark:text-error-400 text-sm mt-1'>
                    {error}
                  </p>
                </div>
                <button
                  onClick={() => fetchDatasets()}
                  className='flex items-center gap-2 px-3 py-1.5 bg-error-600 hover:bg-error-700 text-white rounded-md text-sm transition-colors'
                >
                  <RefreshCw className='h-4 w-4' />
                  Retry
                </button>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className='flex items-center justify-center h-64'>
              <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500' />
            </div>
          ) : (
            <div className='h-full overflow-hidden'>
              <div className='h-full overflow-auto'>
                <table className='min-w-[920px] w-full'>
                  <thead className='bg-gray-50 dark:bg-gray-800/50 sticky top-0 z-10'>
                    <tr>
                      {visibleColumns.name && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() => handleSort('name')}
                        >
                          <div className='flex items-center gap-1'>
                            <Database className='h-3 w-3' />
                            Table Name
                            <ChevronDown className='h-3 w-3' />
                          </div>
                        </th>
                      )}
                      {visibleColumns.tableType && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() => handleSort('tableType')}
                        >
                          Type
                        </th>
                      )}
                      {visibleColumns.rowCount && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() => handleSort('rowCount')}
                        >
                          Rows
                        </th>
                      )}
                      {visibleColumns.sizeBytes && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() => handleSort('sizeBytes')}
                        >
                          Size
                        </th>
                      )}
                      {visibleColumns.health && (
                        <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider'>
                          Health
                        </th>
                      )}
                      {visibleColumns.lastRefreshed && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() =>
                            handleSort('lastRefreshed' as keyof Dataset)
                          }
                        >
                          <div className='flex items-center gap-1'>
                            <Activity className='h-3 w-3' />
                            Freshness
                          </div>
                        </th>
                      )}
                      {visibleColumns.owner && (
                        <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider'>
                          Owner
                        </th>
                      )}
                      {visibleColumns.latestMissionId && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() =>
                            handleSort('latestMissionId' as keyof Dataset)
                          }
                        >
                          Latest Mission
                        </th>
                      )}
                      {visibleColumns.updatedAt && (
                        <th
                          className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'
                          onClick={() => handleSort('updatedAt')}
                        >
                          <div className='flex items-center gap-1'>
                            <Calendar className='h-3 w-3' />
                            Last Updated
                          </div>
                        </th>
                      )}
                      <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider'>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className='bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700'>
                    {filteredAndSortedDatasets.map((dataset) => (
                      <tr
                        key={dataset.id}
                        className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer ${
                          selectedDataset?.id === dataset.id
                            ? 'bg-primary-50 dark:bg-primary-900/20'
                            : ''
                        }`}
                        onClick={() => selectDataset(dataset)}
                      >
                        {visibleColumns.name && (
                          <td className='px-6 py-4 whitespace-nowrap'>
                            <div>
                              <div className='text-sm font-medium text-gray-900 dark:text-gray-100'>
                                {dataset.name}
                              </div>
                              {dataset.description && (
                                <div className='text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs'>
                                  {dataset.description}
                                </div>
                              )}
                            </div>
                          </td>
                        )}
                        {visibleColumns.tableType && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 capitalize'>
                            {dataset.tableType.replace('_', ' ')}
                          </td>
                        )}
                        {visibleColumns.rowCount && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'>
                            {formatNumber(dataset.rowCount)}
                          </td>
                        )}
                        {visibleColumns.sizeBytes && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'>
                            {formatBytes(dataset.sizeBytes)}
                          </td>
                        )}
                        {visibleColumns.health && (
                          <td className='px-6 py-4 whitespace-nowrap'>
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${HEALTH_COLORS[dataset.health]}`}
                            >
                              {dataset.health}
                            </span>
                          </td>
                        )}
                        {visibleColumns.lastRefreshed && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400'>
                            {dataset.lastRefreshed
                              ? formatDistanceToNow(
                                  new Date(dataset.lastRefreshed),
                                  { addSuffix: true }
                                )
                              : '—'}
                          </td>
                        )}
                        {visibleColumns.owner && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'>
                            {dataset.owner}
                          </td>
                        )}
                        {visibleColumns.latestMissionId && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-primary-600 dark:text-primary-300'>
                            {dataset.latestMissionId ||
                              dataset.producedByMissionId ||
                              '—'}
                          </td>
                        )}
                        {visibleColumns.updatedAt && (
                          <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400'>
                            {formatDistanceToNow(new Date(dataset.updatedAt), {
                              addSuffix: true,
                            })}
                          </td>
                        )}
                        <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                          <button
                            className='text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300'
                            onClick={(e) => {
                              e.stopPropagation();
                              // TODO: Open dataset preview modal
                            }}
                          >
                            <Eye className='h-4 w-4' />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredAndSortedDatasets.length === 0 && !isLoading && (
                  <div className='text-center py-12'>
                    <Database className='h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4' />
                    <p className='text-lg text-gray-900 dark:text-gray-100'>
                      No datasets found
                    </p>
                    <p className='text-sm text-gray-500 dark:text-gray-400'>
                      {searchTerm || healthFilter.length > 0
                        ? 'Try adjusting your search or filters'
                        : 'No datasets available in the catalog'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <aside className='w-full lg:w-[360px] border-t border-gray-200 dark:border-gray-800 lg:border-t-0 lg:border-l bg-white dark:bg-gray-950 max-h-full overflow-y-auto'>
        <DatasetDetailPanel />
      </aside>
    </div>
  );
}

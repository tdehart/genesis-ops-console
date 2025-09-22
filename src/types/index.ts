export type MissionStatus =
  | 'queued'
  | 'initializing'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'warning'
  | 'cancelled';

export type MissionPriority = 'high' | 'medium' | 'low';

export type DataSource =
  | 'snowflake'
  | 's3'
  | 'postgresql'
  | 'mongodb'
  | 'kafka'
  | 'oracle'
  | 'bigquery';

export type AgentName = 'janice' | 'eliza' | 'stuart' | 'genesis';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export type DatasetHealth = 'healthy' | 'stale' | 'failed';

export type PipelineScopeType = 'full' | 'node' | 'path' | 'stage';

export interface MissionPipelineScope {
  scopeType: PipelineScopeType;
  nodeIds: string[];
  rootNodeId?: string;
  entryNodeId?: string;
  terminalNodeIds?: string[];
  label?: string;
}

export interface MissionDatasetVolume {
  rows?: number;
  bytes?: number;
}

export interface MissionDatasetRef {
  datasetId: string;
  alias?: string;
  version: string;
  statusAtRun: DatasetHealth;
  volume?: MissionDatasetVolume;
  pipelineNodeId?: string;
}

export interface Mission {
  id: string;
  name: string;
  description?: string;
  source: DataSource;
  goal: string;
  priority: MissionPriority;
  status: MissionStatus;
  assignedAgent: AgentName;
  estimatedDuration: number; // minutes
  actualDuration?: number; // minutes
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
  healthScore: number; // 0-100
  substatus?: string;
  progress: number; // 0-100
  errorMessage?: string;
  pipelineScope?: MissionPipelineScope;
  inputDatasets?: MissionDatasetRef[];
  outputDatasets?: MissionDatasetRef[];
  relatedMissionIds?: string[];
  affectedPipelineNodeIds?: string[];
}

export interface CreateMissionDto {
  name: string;
  description?: string;
  source: DataSource;
  goal: string;
  priority: MissionPriority;
  assignedAgent: AgentName;
  estimatedDuration: number;
  pipelineScope?: MissionPipelineScope;
  inputDatasetIds?: string[];
  outputDatasetIds?: string[];
}

export interface LogEntry {
  id: string;
  missionId: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface Dataset {
  id: string;
  name: string;
  schema: string;
  tableName: string;
  tableType: 'table' | 'view' | 'materialized_view';
  rowCount: number;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
  owner: string;
  description?: string;
  tags: string[];
  health: DatasetHealth;
  lastRefreshed?: string;
  producedByMissionId?: string;
  latestMissionId?: string;
  latestPipelineNodeId?: string;
  lineage?: {
    upstreamDatasetIds: string[];
    downstreamDatasetIds: string[];
    primaryNodeId?: string;
  };
}

export interface PipelineNode {
  id: string;
  name: string;
  type: 'source' | 'transform' | 'test' | 'output';
  status: 'fresh' | 'stale' | 'failed' | 'disabled';
  position: { x: number; y: number };
  dependencies: string[];
  lastRun?: string;
  duration?: number; // seconds
  description?: string;
  metadata?: Record<string, unknown>;
  primaryDatasetId?: string;
  lastMissionId?: string;
  upstreamNodeIds?: string[];
  downstreamNodeIds?: string[];
}

export interface PipelineEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
}

export interface PipelineDAG {
  nodes: PipelineNode[];
  edges: PipelineEdge[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  status?: 'sending' | 'sent' | 'delivered';
  metadata?: {
    codeBlocks?: string[];
    references?: string[];
    suggestions?: string[];
  };
}

export interface ChatSession {
  id: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export type LineageEntityType = 'mission' | 'dataset' | 'pipeline_node';

export type LineageRelationship =
  | 'reads_from'
  | 'writes_to'
  | 'executes'
  | 'feeds'
  | 'impacts'
  | 'validates';

export type LineageNodeStatus =
  | MissionStatus
  | DatasetHealth
  | PipelineNode['status'];

export interface LineageNode {
  id: string;
  entityType: LineageEntityType;
  label: string;
  status: LineageNodeStatus;
  mission?: Mission;
  dataset?: Dataset;
  pipelineNode?: PipelineNode;
  relatedIds?: string[];
}

export interface LineageEdge {
  id: string;
  source: string;
  target: string;
  relationship: LineageRelationship;
  missionId?: string;
  datasetVersion?: string;
  notes?: string;
}

export interface LineageGraphResponse {
  metadata: {
    updatedAt: string;
    missionCount: number;
    datasetCount: number;
    pipelineNodeCount: number;
  };
  nodes: LineageNode[];
  edges: LineageEdge[];
}

export interface MissionNodeTiming {
  nodeId: string;
  status: MissionStatus;
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
}

export interface MissionLineageInput {
  datasetId: string;
  pipelineNodeId?: string;
  freshnessAtStart?: string;
  healthAtStart: DatasetHealth;
  version: string;
}

export interface MissionLineageOutput {
  datasetId: string;
  producedAt: string;
  pipelineNodeId?: string;
  freshnessImprovement?: string;
  downstreamImpacts?: string[];
  version: string;
  health: DatasetHealth;
}

export interface MissionLineage {
  missionId: string;
  pipelineScope?: MissionPipelineScope;
  inputs: MissionLineageInput[];
  outputs: MissionLineageOutput[];
  nodeTimings: MissionNodeTiming[];
  downstreamImpacts?: Array<{
    datasetId: string;
    impactType: 'will_refresh' | 'blocked' | 'stale_warning';
    reason?: string;
  }>;
  relatedMissions?: Array<{
    missionId: string;
    relationship:
      | 'retry'
      | 'downstream_consumer'
      | 'upstream_dependency'
      | 'superseded_by';
  }>;
}

export interface DatasetLineageNeighbor {
  datasetId: string;
  pipelineNodeId?: string;
  producedByMissionId?: string;
  consumingMissionId?: string;
}

export interface DatasetVersionEntry {
  version: string;
  missionId: string;
  status: DatasetHealth;
  producedAt: string;
}

export interface DatasetLineage {
  datasetId: string;
  currentProducerMissionId?: string;
  upstream: DatasetLineageNeighbor[];
  downstream: DatasetLineageNeighbor[];
  freshness: {
    lastUpdated?: string;
    timeSinceRefresh?: string;
    status: DatasetHealth;
  };
  versionHistory: DatasetVersionEntry[];
}

export interface MissionStats {
  total: number;
  running: number;
  succeeded: number;
  failed: number;
  successRate: number;
  avgDuration: number;
}

export interface SystemMetrics {
  cpu: number; // percentage
  memory: number; // percentage
  network: number; // mbps
  activeConnections: number;
}

export interface DataEvent {
  type: 'mission_status_changed' | 'new_log_entry' | 'metrics_updated';
  payload: unknown;
  timestamp: string;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface FilterOptions {
  status?: MissionStatus[];
  priority?: MissionPriority[];
  agent?: AgentName[];
  dateRange?: {
    start: string;
    end: string;
  };
  search?: string;
}

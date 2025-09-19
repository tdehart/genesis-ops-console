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

export interface Mission {
  id: string;
  name: string;
  description: string;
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
}

export interface CreateMissionDto {
  name: string;
  description: string;
  source: DataSource;
  goal: string;
  priority: MissionPriority;
  assignedAgent: AgentName;
  estimatedDuration: number;
}

export interface LogEntry {
  id: string;
  missionId: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  metadata?: Record<string, any>;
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
  health: 'healthy' | 'stale' | 'failed';
  lastRefreshed?: string;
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
  metadata?: Record<string, any>;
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
  payload: any;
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
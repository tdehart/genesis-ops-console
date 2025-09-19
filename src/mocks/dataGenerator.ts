import { faker } from '@faker-js/faker';
import type {
  Mission,
  Dataset,
  LogEntry,
  PipelineDAG,
  PipelineNode,
  PipelineEdge,
  ChatMessage,
  MissionStatus,
  MissionPriority,
  DataSource,
  AgentName,
  LogLevel,
  MissionDatasetRef,
  MissionLineage,
  DatasetLineage,
  LineageGraphResponse,
  MissionPipelineScope,
  DatasetVersionEntry,
  DatasetHealth,
} from '../types';

export function generateMissionId(): string {
  return `msn_${faker.string.alphanumeric(8)}`;
}

const DATA_SOURCES: DataSource[] = ['snowflake', 's3', 'postgresql', 'mongodb', 'kafka', 'oracle', 'bigquery'];
const AGENTS: AgentName[] = ['janice', 'eliza', 'stuart', 'genesis'];
const PRIORITIES: MissionPriority[] = ['high', 'medium', 'low'];
const LOG_LEVELS: LogLevel[] = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

const DEFAULT_MISSION_COUNT = 15;
const DEFAULT_DATASET_COUNT = 15;

interface MissionBlueprint {
  key: string;
  name: string;
  description: string;
  goal: string;
  source: DataSource;
  priority: MissionPriority;
  agent: AgentName;
  pipelineScope: MissionPipelineScope;
  inputDatasets: string[];
  outputDatasets: string[];
  downstreamImpacts?: string[];
  typicalDurationMinutes: number;
}

interface PipelineNodeDefinition {
  id: string;
  name: string;
  type: PipelineNode['type'];
  status: PipelineNode['status'];
  position: { x: number; y: number };
  dependencies: string[];
  primaryDatasetId?: string;
  metadata?: Record<string, unknown>;
  description?: string;
}

interface GeneratedMissionArtifacts {
  mission: Mission;
  lineage: MissionLineage;
  versionEntries: Array<{ datasetId: string; entry: DatasetVersionEntry }>;
}

interface GenerateMissionOptions {
  status: MissionStatus;
  index: number;
  datasetMap: Map<string, Dataset>;
  datasetConsumers: Map<string, Set<string>>;
}

export interface GeneratedMockDomain {
  missions: Mission[];
  datasets: Dataset[];
  pipeline: PipelineDAG;
  missionLineageMap: Record<string, MissionLineage>;
  datasetLineageMap: Record<string, DatasetLineage>;
  lineageGraph: LineageGraphResponse;
}

const PIPELINE_NODE_DEFINITIONS: PipelineNodeDefinition[] = [
  {
    id: 'src_customers',
    name: 'raw.customers',
    type: 'source',
    status: 'fresh',
    position: { x: 0, y: 0 },
    dependencies: [],
    primaryDatasetId: 'raw.customers',
    metadata: { owners: ['data-ingest@genesis.dev'], domain: 'customer' },
    description: 'Raw customer records ingested from CRM feeds.',
  },
  {
    id: 'src_orders',
    name: 'raw.orders',
    type: 'source',
    status: 'fresh',
    position: { x: 0, y: 140 },
    dependencies: [],
    primaryDatasetId: 'raw.orders',
    metadata: { owners: ['commerce@genesis.dev'], domain: 'orders' },
    description: 'Raw order transactions landing from transactional systems.',
  },
  {
    id: 'src_products',
    name: 'raw.products',
    type: 'source',
    status: 'stale',
    position: { x: 0, y: 280 },
    dependencies: [],
    primaryDatasetId: 'raw.products',
    metadata: { owners: ['merchandising@genesis.dev'], domain: 'product' },
    description: 'Product catalog feed sourced from merchandising APIs.',
  },
  {
    id: 'stg_customers',
    name: 'staging.customers',
    type: 'transform',
    status: 'fresh',
    position: { x: 220, y: 0 },
    dependencies: ['src_customers'],
    primaryDatasetId: 'staging.customers',
    metadata: { owners: ['analytics@genesis.dev'], SLA: 'hourly' },
    description: 'Cleansed customer dimension with standardised columns.',
  },
  {
    id: 'stg_orders',
    name: 'staging.orders',
    type: 'transform',
    status: 'fresh',
    position: { x: 220, y: 140 },
    dependencies: ['src_orders'],
    primaryDatasetId: 'staging.orders',
    metadata: { owners: ['analytics@genesis.dev'], SLA: 'hourly' },
    description: 'Staging orders table with type casting and deduplication.',
  },
  {
    id: 'stg_products',
    name: 'staging.products',
    type: 'transform',
    status: 'stale',
    position: { x: 220, y: 280 },
    dependencies: ['src_products'],
    primaryDatasetId: 'staging.products',
    metadata: { owners: ['analytics@genesis.dev'], SLA: 'daily' },
    description: 'Products staging with enriched merchandising attributes.',
  },
  {
    id: 'int_customer_orders',
    name: 'intermediate.customer_orders',
    type: 'transform',
    status: 'fresh',
    position: { x: 440, y: 60 },
    dependencies: ['stg_customers', 'stg_orders'],
    primaryDatasetId: 'intermediate.customer_orders',
    metadata: { owners: ['analytics@genesis.dev'], SLA: 'hourly' },
    description: 'Joined customer and order facts used by downstream marts.',
  },
  {
    id: 'int_product_sales',
    name: 'intermediate.product_sales',
    type: 'transform',
    status: 'fresh',
    position: { x: 440, y: 260 },
    dependencies: ['stg_products', 'stg_orders'],
    primaryDatasetId: 'intermediate.product_sales',
    metadata: { owners: ['analytics@genesis.dev'], SLA: 'daily' },
    description: 'Product level sales aggregates for merchandising analytics.',
  },
  {
    id: 'test_customer_count',
    name: 'tests.customer_count',
    type: 'test',
    status: 'fresh',
    position: { x: 340, y: -80 },
    dependencies: ['stg_customers'],
    metadata: { owners: ['quality@genesis.dev'] },
    description: 'Validates customer cardinality against CRM expectations.',
  },
  {
    id: 'test_order_integrity',
    name: 'tests.order_integrity',
    type: 'test',
    status: 'fresh',
    position: { x: 560, y: 60 },
    dependencies: ['int_customer_orders'],
    metadata: { owners: ['quality@genesis.dev'] },
    description: 'Ensures referential integrity between orders and customers.',
  },
  {
    id: 'mart_customer_analytics',
    name: 'marts.customer_analytics',
    type: 'output',
    status: 'fresh',
    position: { x: 660, y: 40 },
    dependencies: ['int_customer_orders'],
    primaryDatasetId: 'marts.customer_analytics',
    metadata: { owners: ['bi-team@genesis.dev'], SLA: 'hourly' },
    description: 'Customer analytics mart powering retention dashboards.',
  },
  {
    id: 'mart_revenue_daily',
    name: 'marts.revenue_daily',
    type: 'output',
    status: 'fresh',
    position: { x: 660, y: 140 },
    dependencies: ['int_customer_orders'],
    primaryDatasetId: 'marts.revenue_daily',
    metadata: { owners: ['finance@genesis.dev'], SLA: 'daily' },
    description: 'Daily revenue aggregates by business unit.',
  },
  {
    id: 'mart_product_performance',
    name: 'marts.product_performance',
    type: 'output',
    status: 'stale',
    position: { x: 660, y: 260 },
    dependencies: ['int_product_sales'],
    primaryDatasetId: 'marts.product_performance',
    metadata: { owners: ['merchandising@genesis.dev'], SLA: 'daily' },
    description: 'Product level KPI mart consumed by merchandising analysts.',
  },
  {
    id: 'dash_customer_health',
    name: 'dashboards.customer_health',
    type: 'output',
    status: 'fresh',
    position: { x: 860, y: 20 },
    dependencies: ['mart_customer_analytics'],
    primaryDatasetId: 'dashboards.customer_health',
    metadata: { owners: ['bi-team@genesis.dev'], SLA: 'hourly' },
    description: 'Executive dashboard data for customer health metrics.',
  },
  {
    id: 'dash_revenue_exec',
    name: 'dashboards.revenue_exec',
    type: 'output',
    status: 'fresh',
    position: { x: 860, y: 140 },
    dependencies: ['mart_revenue_daily'],
    primaryDatasetId: 'dashboards.revenue_exec',
    metadata: { owners: ['finance@genesis.dev'], SLA: 'daily' },
    description: 'Executive-ready revenue dashboard extracts.',
  },
];

const MISSION_BLUEPRINTS: MissionBlueprint[] = [
  {
    key: 'customer_analytics_refresh',
    name: 'Customer Analytics Refresh',
    description: 'Refreshes the customer analytics mart and downstream dashboards.',
    goal: 'Maintain up-to-date customer analytics for GTM and retention teams.',
    source: 'snowflake',
    priority: 'high',
    agent: 'janice',
    pipelineScope: {
      scopeType: 'path',
      nodeIds: ['stg_customers', 'stg_orders', 'int_customer_orders', 'mart_customer_analytics', 'dash_customer_health'],
      entryNodeId: 'stg_customers',
      terminalNodeIds: ['dash_customer_health'],
      label: 'Customer Analytics Path',
    },
    inputDatasets: ['raw.customers', 'raw.orders'],
    outputDatasets: ['marts.customer_analytics', 'dashboards.customer_health'],
    downstreamImpacts: ['dashboards.customer_health'],
    typicalDurationMinutes: 65,
  },
  {
    key: 'revenue_daily_rollup',
    name: 'Revenue Daily Rollup',
    description: 'Builds finance-ready revenue aggregates and executive dashboards.',
    goal: 'Deliver accurate daily revenue reporting for finance leadership.',
    source: 'snowflake',
    priority: 'medium',
    agent: 'eliza',
    pipelineScope: {
      scopeType: 'path',
      nodeIds: ['stg_orders', 'int_customer_orders', 'mart_revenue_daily', 'dash_revenue_exec'],
      entryNodeId: 'stg_orders',
      terminalNodeIds: ['dash_revenue_exec'],
      label: 'Revenue Daily Path',
    },
    inputDatasets: ['raw.orders'],
    outputDatasets: ['marts.revenue_daily', 'dashboards.revenue_exec'],
    downstreamImpacts: ['dashboards.revenue_exec'],
    typicalDurationMinutes: 50,
  },
  {
    key: 'product_performance_rebuild',
    name: 'Product Performance Rebuild',
    description: 'Rebuilds product performance mart for merchandising analytics.',
    goal: 'Recompute product KPIs for merchandising stakeholders with latest data.',
    source: 's3',
    priority: 'high',
    agent: 'genesis',
    pipelineScope: {
      scopeType: 'path',
      nodeIds: ['stg_products', 'int_product_sales', 'mart_product_performance'],
      entryNodeId: 'stg_products',
      terminalNodeIds: ['mart_product_performance'],
      label: 'Product Performance Path',
    },
    inputDatasets: ['raw.products', 'raw.orders'],
    outputDatasets: ['marts.product_performance'],
    downstreamImpacts: [],
    typicalDurationMinutes: 80,
  },
];

const BLUEPRINT_SCENARIOS: Record<string, MissionStatus[]> = {
  customer_analytics_refresh: ['running', 'succeeded', 'succeeded', 'warning', 'failed'],
  revenue_daily_rollup: ['running', 'succeeded', 'warning', 'failed', 'succeeded'],
  product_performance_rebuild: ['running', 'failed', 'warning', 'succeeded', 'succeeded'],
};

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function formatDurationIso(ms: number): string {
  const totalSeconds = Math.max(Math.floor(ms / 1000), 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let value = 'PT';
  if (hours) {
    value += `${hours}H`;
  }
  if (minutes) {
    value += `${minutes}M`;
  }
  if (!hours && !minutes) {
    value += `${seconds || 0}S`;
  } else if (seconds) {
    value += `${seconds}S`;
  }
  return value;
}

function randomFreshnessDuration(): string {
  return `PT${faker.number.int({ min: 10, max: 180 })}M`;
}

function missionStatusHealth(status: MissionStatus): DatasetHealth {
  if (status === 'failed') {
    return 'failed';
  }
  if (status === 'warning') {
    return 'stale';
  }
  return 'healthy';
}

function segmentStatusForNode(status: MissionStatus, nodeIndex: number, totalNodes: number, progress: number): MissionStatus {
  if (status === 'succeeded') {
    return 'succeeded';
  }
  if (status === 'failed') {
    return nodeIndex === totalNodes - 1 ? 'failed' : 'succeeded';
  }
  if (status === 'warning') {
    return nodeIndex === totalNodes - 1 ? 'warning' : 'succeeded';
  }
  if (status === 'running' || status === 'initializing') {
    const completedNodes = Math.floor((progress / 100) * totalNodes);
    if (nodeIndex < completedNodes) {
      return 'succeeded';
    }
    if (nodeIndex === completedNodes) {
      return status;
    }
    return 'queued';
  }
  return status;
}

function buildPipeline(): {
  pipeline: PipelineDAG;
  nodeToDatasetId: Record<string, string | undefined>;
  datasetToNodeId: Record<string, string>;
} {
  const nodes: PipelineNode[] = PIPELINE_NODE_DEFINITIONS.map(def => ({
    id: def.id,
    name: def.name,
    type: def.type,
    status: def.status,
    position: def.position,
    dependencies: [...def.dependencies],
    lastRun: faker.date.recent({ days: 3 }).toISOString(),
    duration: faker.number.int({ min: 120, max: 900 }),
    description: def.description,
    metadata: def.metadata,
    primaryDatasetId: def.primaryDatasetId,
    upstreamNodeIds: [...def.dependencies],
    downstreamNodeIds: [],
  }));

  const nodeLookup = new Map(nodes.map((node, index) => [node.id, index] as const));
  const edges: PipelineEdge[] = [];

  nodes.forEach(node => {
    node.dependencies.forEach(depId => {
      edges.push({
        id: `${depId}-${node.id}`,
        source: depId,
        target: node.id,
        animated: node.status === 'fresh',
      });

      const depIndex = nodeLookup.get(depId);
      if (depIndex !== undefined) {
        const upstreamNode = nodes[depIndex];
        const downstream = new Set(upstreamNode.downstreamNodeIds ?? []);
        downstream.add(node.id);
        upstreamNode.downstreamNodeIds = Array.from(downstream);
      }
    });
  });

  const nodeToDatasetId: Record<string, string | undefined> = {};
  const datasetToNodeId: Record<string, string> = {};

  nodes.forEach(node => {
    if (node.primaryDatasetId) {
      nodeToDatasetId[node.id] = node.primaryDatasetId;
      datasetToNodeId[node.primaryDatasetId] = node.id;
    }
  });

  return {
    pipeline: { nodes, edges },
    nodeToDatasetId,
    datasetToNodeId,
  };
}

function determineTableType(schema: string): Dataset['tableType'] {
  if (schema.startsWith('mart')) {
    return 'materialized_view';
  }
  if (schema.startsWith('dashboard')) {
    return 'view';
  }
  return 'table';
}

function buildCoreDatasets(
  pipeline: PipelineDAG,
  nodeToDatasetId: Record<string, string | undefined>,
): Map<string, Dataset> {
  const datasets = new Map<string, Dataset>();

  pipeline.nodes.forEach(node => {
    const datasetId = nodeToDatasetId[node.id];
    if (!datasetId) {
      return;
    }
    const [schema, tableName] = datasetId.split('.');
    const createdAt = faker.date.past({ years: 2 });
    const updatedAt = faker.date.recent({ days: 10 });
    const health: DatasetHealth = node.status === 'failed' ? 'failed' : node.status === 'stale' ? 'stale' : 'healthy';

    const dataset: Dataset = {
      id: datasetId,
      name: datasetId,
      schema,
      tableName,
      tableType: determineTableType(schema),
      rowCount: faker.number.int({ min: 50_000, max: 8_500_000 }),
      sizeBytes: faker.number.int({ min: 32 * 1024 * 1024, max: 512 * 1024 * 1024 }),
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      owner: `${schema}-team@genesis.dev`,
      description: faker.helpers.arrayElement([
        'Operational dataset powering downstream analytics.',
        'Curated data source with governance applied.',
        'Trusted table refreshed on a scheduled cadence.',
        'Aggregated metrics feeding executive dashboards.',
      ]),
      tags: [schema, node.type, node.metadata?.domain].filter(Boolean) as string[],
      health,
      lastRefreshed: faker.date.recent({ days: health === 'healthy' ? 2 : 6 }).toISOString(),
      producedByMissionId: undefined,
      latestMissionId: undefined,
      latestPipelineNodeId: node.id,
      lineage: {
        upstreamDatasetIds: [],
        downstreamDatasetIds: [],
        primaryNodeId: node.id,
      },
    };

    datasets.set(datasetId, dataset);
  });

  // Populate lineage relationships based on pipeline structure
  pipeline.nodes.forEach(node => {
    const datasetId = nodeToDatasetId[node.id];
    if (!datasetId) {
      return;
    }
    const dataset = datasets.get(datasetId);
    if (!dataset) {
      return;
    }

    const upstream = node.dependencies
      .map(depId => nodeToDatasetId[depId])
      .filter(Boolean) as string[];

    const downstream = (node.downstreamNodeIds ?? [])
      .map(childId => nodeToDatasetId[childId])
      .filter(Boolean) as string[];

    dataset.lineage = {
      upstreamDatasetIds: upstream,
      downstreamDatasetIds: downstream,
      primaryNodeId: node.id,
    };
  });

  return datasets;
}

function generateRandomDataset(existingIds: Set<string>): Dataset {
  const schema = faker.helpers.arrayElement(['raw', 'staging', 'analytics', 'sandbox', 'labs', 'experimental', 'core']);
  const tableName = faker.helpers.arrayElement([
    'customers',
    'orders',
    'transactions',
    'sessions',
    'events',
    'inventory',
    'campaigns',
    'subscriptions',
    'kpis',
    'snapshots',
  ]);

  let id = `${schema}.${tableName}`;
  while (existingIds.has(id)) {
    id = `${schema}.${tableName}_${faker.number.int({ min: 1, max: 999 })}`;
  }

  existingIds.add(id);

  const createdAt = faker.date.past({ years: 2 });
  const updatedAt = faker.date.recent({ days: 20 });
  const health: DatasetHealth = faker.helpers.arrayElement(['healthy', 'stale', 'failed']);

  return {
    id,
    name: id,
    schema,
    tableName,
    tableType: faker.helpers.arrayElement(['table', 'view', 'materialized_view']),
    rowCount: faker.number.int({ min: 5_000, max: 25_000_000 }),
    sizeBytes: faker.number.int({ min: 16 * 1024 * 1024, max: 2 * 1024 * 1024 * 1024 }),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    owner: `${schema}-team@genesis.dev`,
    description: faker.lorem.sentence(),
    tags: faker.helpers.arrayElements([
      'pii',
      'finance',
      'customer',
      'product',
      'analytics',
      'staging',
      'raw',
      'curated',
      'ml',
      'governed',
    ], { min: 1, max: 3 }),
    health,
    lastRefreshed: health === 'failed' ? undefined : faker.date.recent({ days: 10 }).toISOString(),
    producedByMissionId: undefined,
    latestMissionId: undefined,
    latestPipelineNodeId: undefined,
    lineage: undefined,
  };
}

function buildMissionDatasetRef(
  datasetId: string,
  datasetMap: Map<string, Dataset>,
  version: string,
  status: DatasetHealth,
): MissionDatasetRef {
  const dataset = datasetMap.get(datasetId);
  return {
    datasetId,
    alias: dataset ? dataset.tableName : undefined,
    version,
    statusAtRun: status,
    volume: dataset
      ? {
          rows: dataset.rowCount,
          bytes: dataset.sizeBytes,
        }
      : undefined,
    pipelineNodeId: dataset?.latestPipelineNodeId,
  };
}

function createMissionFromBlueprint(
  blueprint: MissionBlueprint,
  options: GenerateMissionOptions,
): GeneratedMissionArtifacts {
  const { status, index, datasetMap, datasetConsumers } = options;
  const missionId = generateMissionId();

  const baseStart = new Date(Date.now() - faker.number.int({ min: 1, max: 6 }) * 24 * 60 * 60 * 1000 - index * 6 * 60 * 60 * 1000);
  const createdAt = new Date(baseStart.getTime() - faker.number.int({ min: 10, max: 120 }) * 60_000);
  const startedAt = status === 'queued' ? undefined : baseStart;
  const completedAt = ['succeeded', 'failed', 'warning'].includes(status)
    ? addMinutes(baseStart, blueprint.typicalDurationMinutes)
    : undefined;

  const healthScore = status === 'succeeded'
    ? faker.number.int({ min: 88, max: 100 })
    : status === 'warning'
      ? faker.number.int({ min: 65, max: 85 })
      : status === 'failed'
        ? faker.number.int({ min: 10, max: 45 })
        : faker.number.int({ min: 55, max: 92 });

  const progress = status === 'succeeded'
    ? 100
    : status === 'failed'
      ? faker.number.int({ min: 30, max: 70 })
      : status === 'running'
        ? faker.number.int({ min: 25, max: 90 })
        : status === 'queued'
          ? 0
          : faker.number.int({ min: 10, max: 40 });

  const missionStatusHealthState = missionStatusHealth(status);

  const outputVersionDate = completedAt ?? startedAt ?? createdAt;
  const versionIso = outputVersionDate.toISOString();

  const inputRefs: MissionDatasetRef[] = blueprint.inputDatasets.map(datasetId => {
    const dataset = datasetMap.get(datasetId);
    const statusAtRun = dataset?.health ?? 'healthy';
    const version = dataset?.lastRefreshed ?? addMinutes(createdAt, -faker.number.int({ min: 15, max: 240 })).toISOString();
    return buildMissionDatasetRef(datasetId, datasetMap, version, statusAtRun);
  });

  const outputRefs: MissionDatasetRef[] = blueprint.outputDatasets.map(datasetId => {
    blueprint.downstreamImpacts?.forEach(impactId => {
      if (!datasetConsumers.has(impactId)) {
        datasetConsumers.set(impactId, new Set());
      }
      datasetConsumers.get(impactId)?.add(missionId);
    });
    return buildMissionDatasetRef(datasetId, datasetMap, versionIso, missionStatusHealthState);
  });

  inputRefs.forEach(ref => {
    if (!datasetConsumers.has(ref.datasetId)) {
      datasetConsumers.set(ref.datasetId, new Set());
    }
    datasetConsumers.get(ref.datasetId)?.add(missionId);
  });

  const mission: Mission = {
    id: missionId,
    name: `${blueprint.name} ${index === 0 ? '(latest)' : `run #${index + 1}`}`,
    description: blueprint.description,
    source: blueprint.source,
    goal: blueprint.goal,
    priority: blueprint.priority,
    status,
    assignedAgent: blueprint.agent,
    estimatedDuration: blueprint.typicalDurationMinutes,
    actualDuration: completedAt ? faker.number.int({
      min: Math.floor(blueprint.typicalDurationMinutes * 0.85),
      max: Math.floor(blueprint.typicalDurationMinutes * 1.2),
    }) : undefined,
    createdAt: createdAt.toISOString(),
    updatedAt: (completedAt ?? startedAt ?? createdAt).toISOString(),
    startedAt: startedAt?.toISOString(),
    completedAt: completedAt?.toISOString(),
    healthScore,
    substatus: status === 'running'
      ? faker.helpers.arrayElement([
          'Extracting source partitions',
          'Validating intermediate results',
          'Building materialized views',
        ])
      : undefined,
    progress,
    errorMessage: status === 'failed'
      ? faker.helpers.arrayElement([
          'Upstream dataset freshness check failed',
          'Warehouse resource limits exceeded',
          'Data quality rule violations detected',
        ])
      : undefined,
    pipelineScope: blueprint.pipelineScope,
    inputDatasets: inputRefs,
    outputDatasets: outputRefs,
    relatedMissionIds: [],
    affectedPipelineNodeIds: blueprint.pipelineScope.nodeIds,
  };

  const nodeCount = blueprint.pipelineScope.nodeIds.length;
  const segmentMinutes = Math.max(Math.floor(blueprint.typicalDurationMinutes / Math.max(nodeCount, 1)), 5);
  const baseNodeStart = startedAt ?? createdAt;

  const nodeTimings = blueprint.pipelineScope.nodeIds.map((nodeId, nodeIndex) => {
    const segmentStart = addMinutes(baseNodeStart, nodeIndex * segmentMinutes);
    const segmentEnd = completedAt ? addMinutes(baseNodeStart, Math.min((nodeIndex + 1) * segmentMinutes, blueprint.typicalDurationMinutes)) : undefined;
    const statusForNode = segmentStatusForNode(status, nodeIndex, nodeCount, progress);

    return {
      nodeId,
      status: statusForNode,
      startedAt: segmentStart.toISOString(),
      completedAt: segmentEnd?.toISOString(),
      durationSeconds: segmentEnd ? Math.max(Math.floor((segmentEnd.getTime() - segmentStart.getTime()) / 1000), 0) : undefined,
    };
  });

  const downstreamImpacts = (blueprint.downstreamImpacts ?? []).map(datasetId => ({
    datasetId,
    impactType: status === 'failed' ? 'blocked' : status === 'warning' ? 'stale_warning' : 'will_refresh',
    reason: status === 'failed'
      ? 'Mission failed before producing downstream outputs.'
      : status === 'warning'
        ? 'Mission completed with warnings; downstream refresh recommended.'
        : 'Downstream dataset will refresh once mission output is available.',
  }));

  const missionLineage: MissionLineage = {
    missionId,
    pipelineScope: blueprint.pipelineScope,
    inputs: inputRefs.map(ref => ({
      datasetId: ref.datasetId,
      pipelineNodeId: ref.pipelineNodeId,
      freshnessAtStart: randomFreshnessDuration(),
      healthAtStart: ref.statusAtRun,
      version: ref.version,
    })),
    outputs: outputRefs.map(ref => ({
      datasetId: ref.datasetId,
      producedAt: versionIso,
      pipelineNodeId: ref.pipelineNodeId,
      freshnessImprovement: randomFreshnessDuration(),
      downstreamImpacts: blueprint.downstreamImpacts,
      version: ref.version,
      health: missionStatusHealthState,
    })),
    nodeTimings,
    downstreamImpacts,
    relatedMissions: [],
  };

  const versionEntries = completedAt
    ? outputRefs.map(ref => ({
        datasetId: ref.datasetId,
        entry: {
          missionId,
          status: missionStatusHealthState,
          version: ref.version,
          producedAt: versionIso,
        } satisfies DatasetVersionEntry,
      }))
    : [];

  return { mission, lineage: missionLineage, versionEntries };
}

function generateAdditionalMission(): Mission {
  const status = faker.helpers.arrayElement(['queued', 'initializing', 'running', 'succeeded', 'failed', 'warning'] as MissionStatus[]);
  const createdAt = faker.date.recent({ days: 20 });
  const startedAt = status === 'queued' ? undefined : faker.date.between({ from: createdAt, to: new Date() });
  const completedAt = ['succeeded', 'failed', 'warning'].includes(status)
    ? faker.date.between({ from: startedAt ?? createdAt, to: new Date() })
    : undefined;
  const estimatedDuration = faker.number.int({ min: 30, max: 480 });

  return {
    id: generateMissionId(),
    name: `${faker.company.name()} ${faker.helpers.arrayElement(['Migration', 'Backfill', 'Validation', 'Sync'])}`,
    description: faker.lorem.sentence(),
    source: faker.helpers.arrayElement(DATA_SOURCES),
    goal: faker.helpers.arrayElement([
      'Improve data quality checks',
      'Recompute business metrics',
      'Backfill historical reporting',
      'Harden data contracts',
      'Migrate workloads to new warehouse tier',
    ]),
    priority: faker.helpers.arrayElement(PRIORITIES),
    status,
    assignedAgent: faker.helpers.arrayElement(AGENTS),
    estimatedDuration,
    actualDuration: completedAt ? faker.number.int({ min: estimatedDuration * 0.8, max: estimatedDuration * 1.3 }) : undefined,
    createdAt: createdAt.toISOString(),
    updatedAt: (completedAt ?? startedAt ?? createdAt).toISOString(),
    startedAt: startedAt?.toISOString(),
    completedAt: completedAt?.toISOString(),
    healthScore: status === 'succeeded'
      ? faker.number.int({ min: 85, max: 100 })
      : status === 'warning'
        ? faker.number.int({ min: 60, max: 84 })
        : status === 'failed'
          ? faker.number.int({ min: 5, max: 40 })
          : faker.number.int({ min: 55, max: 95 }),
    substatus: status === 'running'
      ? faker.helpers.arrayElement([
          'Extracting source partitions',
          'Transforming batches',
          'Validating metrics',
        ])
      : undefined,
    progress: status === 'succeeded'
      ? 100
      : status === 'failed'
        ? faker.number.int({ min: 20, max: 70 })
        : status === 'running'
          ? faker.number.int({ min: 15, max: 90 })
          : status === 'queued'
            ? 0
            : faker.number.int({ min: 5, max: 35 }),
    errorMessage: status === 'failed'
      ? faker.helpers.arrayElement([
          'Timeout contacting source system',
          'Schema contract violated',
          'Insufficient warehouse credits',
        ])
      : undefined,
    pipelineScope: undefined,
    inputDatasets: undefined,
    outputDatasets: undefined,
    relatedMissionIds: undefined,
    affectedPipelineNodeIds: undefined,
  };
}

export function generateMockDomain(options?: {
  missionCount?: number;
  datasetCount?: number;
}): GeneratedMockDomain {
  const {
    pipeline,
    nodeToDatasetId,
    datasetToNodeId,
  } = buildPipeline();

  const coreDatasets = buildCoreDatasets(pipeline, nodeToDatasetId);
  const datasetConsumers = new Map<string, Set<string>>();

  const missionLineageMap = new Map<string, MissionLineage>();
  const datasetVersionHistory = new Map<string, DatasetVersionEntry[]>();
  const coreMissionIdsByBlueprint = new Map<string, string[]>();
  const missions: Mission[] = [];

  const datasetMap = new Map<string, Dataset>(coreDatasets);

  MISSION_BLUEPRINTS.forEach(blueprint => {
    const scenarios = BLUEPRINT_SCENARIOS[blueprint.key] ?? ['succeeded'];
    const missionIds: string[] = [];

    scenarios.forEach((status, index) => {
      const artifact = createMissionFromBlueprint(blueprint, {
        status,
        index,
        datasetMap,
        datasetConsumers,
      });

      missions.push(artifact.mission);
      missionLineageMap.set(artifact.mission.id, artifact.lineage);
      missionIds.push(artifact.mission.id);

      artifact.versionEntries.forEach(({ datasetId, entry }) => {
        const list = datasetVersionHistory.get(datasetId) ?? [];
        list.push(entry);
        datasetVersionHistory.set(datasetId, list);
      });
    });

    coreMissionIdsByBlueprint.set(blueprint.key, missionIds);
  });

  // Link related missions within each blueprint group
  coreMissionIdsByBlueprint.forEach(missionIds => {
    missionIds.forEach(missionId => {
      const mission = missions.find(m => m.id === missionId);
      const lineage = missionLineageMap.get(missionId);
      if (!mission || !lineage) {
        return;
      }

      const relatedIds = missionIds.filter(id => id !== missionId);
      mission.relatedMissionIds = relatedIds;
      lineage.relatedMissions = relatedIds.map(id => ({
        missionId: id,
        relationship: 'superseded_by',
      }));
    });
  });

  // Determine target mission count including blueprint runs
  const baseMissionCount = missions.length;
  const targetMissionCount = Math.max(options?.missionCount ?? DEFAULT_MISSION_COUNT, baseMissionCount);
  const additionalCount = targetMissionCount - baseMissionCount;

  for (let i = 0; i < additionalCount; i += 1) {
    missions.push(generateAdditionalMission());
  }

  missions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Update dataset metadata with version history and producer missions
  datasetVersionHistory.forEach((entries, datasetId) => {
    const sortedEntries = entries.sort((a, b) => new Date(b.producedAt).getTime() - new Date(a.producedAt).getTime());
    datasetVersionHistory.set(datasetId, sortedEntries);
  });

  datasetMap.forEach(dataset => {
    const history = datasetVersionHistory.get(dataset.id) ?? [];
    if (history.length) {
      const latest = history[0];
      dataset.producedByMissionId = latest.missionId;
      dataset.latestMissionId = latest.missionId;
      dataset.lastRefreshed = latest.producedAt;
      dataset.health = latest.status;
    }
  });

  const existingIds = new Set<string>(datasetMap.keys());
  const coreDatasetCount = datasetMap.size;
  const targetDatasetCount = Math.max(options?.datasetCount ?? DEFAULT_DATASET_COUNT, coreDatasetCount);
  const additionalDatasetCount = targetDatasetCount - coreDatasetCount;

  for (let i = 0; i < additionalDatasetCount; i += 1) {
    const extra = generateRandomDataset(existingIds);
    datasetMap.set(extra.id, extra);
  }

  const datasets = Array.from(datasetMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  const datasetLineageMap = new Map<string, DatasetLineage>();

  datasetMap.forEach(dataset => {
    const upstream = dataset.lineage?.upstreamDatasetIds?.map(id => ({
      datasetId: id,
      pipelineNodeId: datasetToNodeId[id],
      producedByMissionId: datasetMap.get(id)?.producedByMissionId,
    })) ?? [];

    const downstream = dataset.lineage?.downstreamDatasetIds?.map(id => ({
      datasetId: id,
      pipelineNodeId: datasetToNodeId[id],
      consumingMissionId: Array.from(datasetConsumers.get(id) ?? [])[0],
    })) ?? [];

    const history = datasetVersionHistory.get(dataset.id) ?? [];

    datasetLineageMap.set(dataset.id, {
      datasetId: dataset.id,
      currentProducerMissionId: dataset.producedByMissionId,
      upstream,
      downstream,
      freshness: {
        lastUpdated: dataset.lastRefreshed,
        timeSinceRefresh: dataset.lastRefreshed
          ? formatDurationIso(Date.now() - new Date(dataset.lastRefreshed).getTime())
          : undefined,
        status: dataset.health,
      },
      versionHistory: history,
    });
  });

  const lineageGraph = buildLineageGraph({
    pipeline,
    datasets: datasetMap,
    missions,
    missionLineageMap,
  });

  return {
    missions,
    datasets,
    pipeline,
    missionLineageMap: Object.fromEntries(missionLineageMap),
    datasetLineageMap: Object.fromEntries(datasetLineageMap),
    lineageGraph,
  };
}

function buildLineageGraph(params: {
  pipeline: PipelineDAG;
  datasets: Map<string, Dataset>;
  missions: Mission[];
  missionLineageMap: Map<string, MissionLineage>;
}): LineageGraphResponse {
  const { pipeline, datasets, missions, missionLineageMap } = params;

  const nodes = [];
  const edgesMap = new Map<string, { id: string; source: string; target: string; relationship: string; missionId?: string; datasetVersion?: string; notes?: string }>();

  // Pipeline nodes
  pipeline.nodes.forEach(node => {
    nodes.push({
      id: node.id,
      entityType: 'pipeline_node',
      label: node.name,
      status: node.status,
      pipelineNode: node,
      relatedIds: [...node.dependencies, ...(node.downstreamNodeIds ?? [])],
    });

    node.dependencies.forEach(depId => {
      const edgeId = `${depId}->${node.id}`;
      if (!edgesMap.has(edgeId)) {
        edgesMap.set(edgeId, {
          id: edgeId,
          source: depId,
          target: node.id,
          relationship: 'feeds',
        });
      }
    });
  });

  // Dataset nodes
  datasets.forEach(dataset => {
    nodes.push({
      id: dataset.id,
      entityType: 'dataset',
      label: dataset.name,
      status: dataset.health,
      dataset,
      relatedIds: [
        ...(dataset.lineage?.upstreamDatasetIds ?? []),
        ...(dataset.lineage?.downstreamDatasetIds ?? []),
        dataset.producedByMissionId,
      ].filter(Boolean) as string[],
    });

    dataset.lineage?.upstreamDatasetIds?.forEach(upstreamId => {
      const edgeId = `${upstreamId}->${dataset.id}`;
      if (!edgesMap.has(edgeId)) {
        edgesMap.set(edgeId, {
          id: edgeId,
          source: upstreamId,
          target: dataset.id,
          relationship: 'impacts',
        });
      }
    });
  });

  // Mission nodes and edges
  missions
    .filter(mission => mission.pipelineScope)
    .forEach(mission => {
      nodes.push({
        id: mission.id,
        entityType: 'mission',
        label: mission.name,
        status: mission.status,
        mission,
        relatedIds: [
          ...(mission.pipelineScope?.nodeIds ?? []),
          ...(mission.inputDatasets?.map(ref => ref.datasetId) ?? []),
          ...(mission.outputDatasets?.map(ref => ref.datasetId) ?? []),
        ],
      });

      mission.pipelineScope?.nodeIds.forEach(nodeId => {
        const edgeId = `${mission.id}->${nodeId}`;
        if (!edgesMap.has(edgeId)) {
          edgesMap.set(edgeId, {
            id: edgeId,
            source: mission.id,
            target: nodeId,
            relationship: 'executes',
          });
        }
      });

      mission.inputDatasets?.forEach(ref => {
        const edgeId = `${ref.datasetId}->${mission.id}`;
        if (!edgesMap.has(edgeId)) {
          edgesMap.set(edgeId, {
            id: edgeId,
            source: ref.datasetId,
            target: mission.id,
            relationship: 'reads_from',
            missionId: mission.id,
            datasetVersion: ref.version,
          });
        }
      });

      mission.outputDatasets?.forEach(ref => {
        const edgeId = `${mission.id}->${ref.datasetId}`;
        if (!edgesMap.has(edgeId)) {
          edgesMap.set(edgeId, {
            id: edgeId,
            source: mission.id,
            target: ref.datasetId,
            relationship: 'writes_to',
            missionId: mission.id,
            datasetVersion: ref.version,
          });
        }
      });
    });

  return {
    metadata: {
      updatedAt: new Date().toISOString(),
      missionCount: missionLineageMap.size,
      datasetCount: datasets.size,
      pipelineNodeCount: pipeline.nodes.length,
    },
    nodes,
    edges: Array.from(edgesMap.values()),
  };
}

export function generateMissions(count: number): Mission[] {
  return generateMockDomain({ missionCount: count }).missions;
}

export function generateDatasets(count: number): Dataset[] {
  return generateMockDomain({ datasetCount: count }).datasets;
}

export function generatePipelineDAG(): PipelineDAG {
  return buildPipeline().pipeline;
}

export function generateLogEntry(missionId: string): LogEntry {
  const level = faker.helpers.arrayElement(LOG_LEVELS);
  const messages: Record<LogLevel, string[]> = {
    DEBUG: [
      `Query execution: SELECT COUNT(*) FROM ${faker.helpers.arrayElement(['raw', 'staging', 'marts'])}.${faker.database.column()}`,
      `Memory usage: ${faker.number.int({ min: 256, max: 4096 })}MB`,
      `Processing batch ${faker.number.int({ min: 1, max: 120 })} of ${faker.number.int({ min: 100, max: 500 })}`,
      `Cache hit ratio: ${faker.number.int({ min: 70, max: 96 })}%`,
    ],
    INFO: [
      `Mission ${missionId} initiated`,
      `Connecting to ${faker.helpers.arrayElement(DATA_SOURCES)} warehouse`,
      `Processed ${faker.number.int({ min: 5_000, max: 5_000_000 }).toLocaleString()} rows`,
      `Completed ${faker.number.int({ min: 10, max: 100 })}% of pipeline scope`,
      `Materialized view refresh started for ${faker.helpers.arrayElement(['customer_analytics', 'revenue_daily', 'product_performance'])}`,
    ],
    WARN: [
      `Detected ${faker.number.int({ min: 1, max: 120 })} NULL values in ${faker.database.column()}`,
      `Upstream dataset stale by ${faker.number.int({ min: 30, max: 360 })} minutes`,
      `Retrying step due to transient failure`,
      `Schema drift detected in ${faker.helpers.arrayElement(['raw.orders', 'staging.products', 'marts.customer_analytics'])}`,
    ],
    ERROR: [
      `Failed to connect to database: ${faker.helpers.arrayElement(['Connection refused', 'Timeout', 'Authentication error'])}`,
      `Permission denied accessing table ${faker.helpers.arrayElement(['raw.customers', 'staging.orders', 'marts.revenue_daily'])}`,
      `Query failed: Column '${faker.database.column()}' does not exist`,
      `Warehouse resource limit exceeded`,
    ],
  };

  return {
    id: faker.string.uuid(),
    missionId,
    timestamp: new Date().toISOString(),
    level,
    message: faker.helpers.arrayElement(messages[level]),
    metadata: level === 'ERROR'
      ? {
          errorCode: faker.number.int({ min: 1000, max: 9999 }),
          retryCount: faker.number.int({ min: 0, max: 3 }),
        }
      : undefined,
  };
}

export function generateChatMessage(role: 'user' | 'assistant', content?: string): ChatMessage {
  const userMessages = [
    'What missions updated the customer analytics mart today?',
    'Can you show me datasets impacted by the last failure?',
    'Compare the freshness between revenue and product marts.',
    '/status',
    '/missions',
    'Give me lineage for staging.orders please.',
  ];

  const assistantMessages = [
    'The latest customer analytics refresh is 72% complete and running smoothly.',
    'Revenue daily rollup succeeded 35 minutes ago. No downstream blockages detected.',
    'Product performance rebuild is currently failed—upstream staging.products is stale by 4 hours.',
    'Here are the top impacted datasets:\n\n- marts.customer_analytics (healthy)\n- dashboards.customer_health (refresh queued)\n- marts.product_performance (stale)\n',
  ];

  return {
    id: faker.string.uuid(),
    role,
    content: content || (role === 'user'
      ? faker.helpers.arrayElement(userMessages)
      : faker.helpers.arrayElement(assistantMessages)
    ),
    timestamp: new Date().toISOString(),
    status: 'delivered',
    metadata: role === 'assistant'
      ? {
          suggestions: faker.helpers.arrayElements([
            'Open mission lineage',
            'Inspect dataset history',
            'Trigger downstream refresh',
            'Share mission summary',
          ], { min: 0, max: 2 }),
        }
      : undefined,
  };
}

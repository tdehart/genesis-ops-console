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
} from '../types';

const DATA_SOURCES: DataSource[] = ['snowflake', 's3', 'postgresql', 'mongodb', 'kafka', 'oracle', 'bigquery'];
const AGENTS: AgentName[] = ['janice', 'eliza', 'stuart', 'genesis'];
const PRIORITIES: MissionPriority[] = ['high', 'medium', 'low'];
const LOG_LEVELS: LogLevel[] = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

const MISSION_GOALS = [
  'Migrate legacy Oracle tables to Snowflake',
  'Optimize dbt models for performance',
  'Catalog semantic layer metadata',
  'Build real-time analytics pipeline',
  'Implement data quality checks',
  'Create customer 360 view',
  'Establish data lineage tracking',
  'Migrate ETL to ELT patterns',
  'Build ML feature store',
  'Implement data mesh architecture',
  'Create data catalog documentation',
  'Optimize query performance',
  'Build streaming data pipeline',
  'Implement GDPR compliance checks',
  'Create automated testing suite',
];

const COMPANY_NAMES = [
  'Acme Corp', 'Global Dynamics', 'Tech Innovations', 'Data Solutions Inc',
  'Future Systems', 'NextGen Analytics', 'Enterprise Data Co', 'Cloud First Ltd',
  'Innovation Labs', 'Data Insights Group', 'Digital Transform Corp', 'Analytics Plus',
];

const TABLE_PREFIXES = ['raw', 'staging', 'analytics', 'marts', 'sandbox', 'dev', 'prod'];
const TABLE_TYPES = ['customers', 'orders', 'products', 'transactions', 'events', 'users', 'campaigns', 'inventory'];

export function generateMissionId(): string {
  return `msn_${faker.string.alphanumeric(8)}`;
}

export function generateMission(): Mission {
  const status = faker.helpers.arrayElement(['queued', 'initializing', 'running', 'succeeded', 'failed', 'warning'] as MissionStatus[]);
  const createdAt = faker.date.recent({ days: 30 }).toISOString();
  const startedAt = status !== 'queued' ? faker.date.between({ from: createdAt, to: new Date() }).toISOString() : undefined;
  const completedAt = ['succeeded', 'failed', 'warning'].includes(status)
    ? faker.date.between({ from: startedAt || createdAt, to: new Date() }).toISOString()
    : undefined;

  const estimatedDuration = faker.number.int({ min: 15, max: 480 });
  const actualDuration = completedAt
    ? faker.number.int({ min: estimatedDuration * 0.8, max: estimatedDuration * 1.5 })
    : undefined;

  return {
    id: generateMissionId(),
    name: `${faker.helpers.arrayElement(COMPANY_NAMES)} ${faker.helpers.arrayElement(['Migration', 'Analysis', 'Optimization', 'Integration'])}`,
    description: faker.lorem.sentence(),
    source: faker.helpers.arrayElement(DATA_SOURCES),
    goal: faker.helpers.arrayElement(MISSION_GOALS),
    priority: faker.helpers.arrayElement(PRIORITIES),
    status,
    assignedAgent: faker.helpers.arrayElement(AGENTS),
    estimatedDuration,
    actualDuration,
    createdAt,
    updatedAt: faker.date.between({ from: createdAt, to: new Date() }).toISOString(),
    startedAt,
    completedAt,
    healthScore: status === 'succeeded' ? faker.number.int({ min: 85, max: 100 })
                : status === 'warning' ? faker.number.int({ min: 60, max: 84 })
                : status === 'failed' ? faker.number.int({ min: 0, max: 40 })
                : faker.number.int({ min: 50, max: 90 }),
    substatus: status === 'running' ? faker.helpers.arrayElement([
      'Analyzing schema',
      'Extracting metadata',
      'Building execution plan',
      'Processing data',
      'Validating results'
    ]) : undefined,
    progress: status === 'succeeded' ? 100
             : status === 'failed' ? faker.number.int({ min: 10, max: 60 })
             : status === 'running' ? faker.number.int({ min: 20, max: 85 })
             : 0,
    errorMessage: status === 'failed' ? faker.helpers.arrayElement([
      'Connection timeout to source',
      'Insufficient permissions',
      'Schema mismatch detected',
      'Memory limit exceeded',
      'Rate limit exceeded'
    ]) : undefined,
  };
}

export function generateMissions(count: number): Mission[] {
  return Array.from({ length: count }, generateMission);
}

export function generateLogEntry(missionId: string): LogEntry {
  const level = faker.helpers.arrayElement(LOG_LEVELS);
  const messages = {
    DEBUG: [
      `Query execution: SELECT COUNT(*) FROM ${faker.helpers.arrayElement(TABLE_PREFIXES)}.${faker.helpers.arrayElement(TABLE_TYPES)}`,
      `Memory usage: ${faker.number.int({ min: 100, max: 2000 })}MB`,
      `Processing batch ${faker.number.int({ min: 1, max: 100 })} of ${faker.number.int({ min: 100, max: 500 })}`,
      `Cache hit ratio: ${faker.number.int({ min: 70, max: 95 })}%`,
    ],
    INFO: [
      `Mission initiated - ID: ${missionId}`,
      `Connecting to ${faker.helpers.arrayElement(DATA_SOURCES)} warehouse`,
      `Found ${faker.number.int({ min: 1000, max: 10000000 }).toLocaleString()} rows to process`,
      `Starting batch processing with chunk size ${faker.number.int({ min: 1000, max: 100000 })}`,
      `Completed ${faker.number.int({ min: 1, max: 100 })}% of processing`,
    ],
    WARN: [
      `Detected ${faker.number.int({ min: 1, max: 100 })} NULL values in ${faker.database.column()} column`,
      `Query performance degraded - execution time: ${faker.number.int({ min: 5, max: 60 })}s`,
      `Rate limiting detected - backing off for ${faker.number.int({ min: 1, max: 10 })}s`,
      `Schema drift detected in table ${faker.helpers.arrayElement(TABLE_PREFIXES)}.${faker.helpers.arrayElement(TABLE_TYPES)}`,
    ],
    ERROR: [
      `Failed to connect to database: Connection refused`,
      `Permission denied accessing table ${faker.helpers.arrayElement(TABLE_PREFIXES)}.${faker.helpers.arrayElement(TABLE_TYPES)}`,
      `Query failed: Column '${faker.database.column()}' doesn't exist`,
      `Memory allocation failed - insufficient resources`,
    ],
  };

  return {
    id: faker.string.uuid(),
    missionId,
    timestamp: new Date().toISOString(),
    level,
    message: faker.helpers.arrayElement(messages[level]),
    metadata: level === 'ERROR' ? {
      errorCode: faker.number.int({ min: 1000, max: 9999 }),
      retryCount: faker.number.int({ min: 0, max: 3 })
    } : undefined,
  };
}

export function generateDataset(): Dataset {
  const schema = faker.helpers.arrayElement(TABLE_PREFIXES);
  const tableName = faker.helpers.arrayElement(TABLE_TYPES);
  const health = faker.helpers.arrayElement(['healthy', 'stale', 'failed'] as const);

  return {
    id: faker.string.uuid(),
    name: `${schema}.${tableName}`,
    schema,
    tableName,
    tableType: faker.helpers.arrayElement(['table', 'view', 'materialized_view']),
    rowCount: faker.number.int({ min: 1000, max: 50000000 }),
    sizeBytes: faker.number.int({ min: 1024 * 1024, max: 1024 * 1024 * 1024 * 100 }), // 1MB to 100GB
    createdAt: faker.date.past({ years: 2 }).toISOString(),
    updatedAt: faker.date.recent({ days: 30 }).toISOString(),
    owner: faker.internet.email(),
    description: faker.lorem.sentence(),
    tags: faker.helpers.arrayElements([
      'pii', 'financial', 'customer', 'product', 'analytics', 'staging', 'raw', 'curated'
    ], { min: 1, max: 3 }),
    health,
    lastRefreshed: health !== 'failed' ? faker.date.recent({ days: 7 }).toISOString() : undefined,
  };
}

export function generateDatasets(count: number): Dataset[] {
  return Array.from({ length: count }, generateDataset);
}

export function generatePipelineDAG(): PipelineDAG {
  const sourceNodes: PipelineNode[] = [
    { id: 'src_customers', name: 'raw.customers', type: 'source', status: 'fresh', position: { x: 0, y: 0 }, dependencies: [] },
    { id: 'src_orders', name: 'raw.orders', type: 'source', status: 'fresh', position: { x: 0, y: 100 }, dependencies: [] },
    { id: 'src_products', name: 'raw.products', type: 'source', status: 'stale', position: { x: 0, y: 200 }, dependencies: [] },
  ];

  const transformNodes: PipelineNode[] = [
    { id: 'stg_customers', name: 'staging.customers', type: 'transform', status: 'fresh', position: { x: 200, y: 0 }, dependencies: ['src_customers'] },
    { id: 'stg_orders', name: 'staging.orders', type: 'transform', status: 'fresh', position: { x: 200, y: 100 }, dependencies: ['src_orders'] },
    { id: 'stg_products', name: 'staging.products', type: 'transform', status: 'stale', position: { x: 200, y: 200 }, dependencies: ['src_products'] },
    { id: 'int_customer_orders', name: 'intermediate.customer_orders', type: 'transform', status: 'fresh', position: { x: 400, y: 50 }, dependencies: ['stg_customers', 'stg_orders'] },
  ];

  const testNodes: PipelineNode[] = [
    { id: 'test_customer_count', name: 'test_customer_count', type: 'test', status: 'fresh', position: { x: 300, y: -50 }, dependencies: ['stg_customers'] },
    { id: 'test_order_integrity', name: 'test_order_integrity', type: 'test', status: 'fresh', position: { x: 500, y: 150 }, dependencies: ['int_customer_orders'] },
  ];

  const outputNodes: PipelineNode[] = [
    { id: 'mart_customer_analytics', name: 'marts.customer_analytics', type: 'output', status: 'fresh', position: { x: 600, y: 50 }, dependencies: ['int_customer_orders'] },
    { id: 'mart_revenue_daily', name: 'marts.revenue_daily', type: 'output', status: 'fresh', position: { x: 600, y: 150 }, dependencies: ['int_customer_orders'] },
  ];

  const nodes = [...sourceNodes, ...transformNodes, ...testNodes, ...outputNodes];

  const edges: PipelineEdge[] = [];
  nodes.forEach(node => {
    node.dependencies.forEach(depId => {
      edges.push({
        id: `${depId}-${node.id}`,
        source: depId,
        target: node.id,
        animated: node.status === 'fresh',
      });
    });
  });

  return { nodes, edges };
}

export function generateChatMessage(role: 'user' | 'assistant', content?: string): ChatMessage {
  const userMessages = [
    "What's the status of my data migration?",
    "Can you show me the latest pipeline runs?",
    "How do I fix the failing test in customer_orders?",
    "What's causing the performance issues in our Snowflake queries?",
    "/status",
    "/missions",
    "Can you analyze the customer table for data quality issues?",
  ];

  const assistantMessages = [
    "I've checked your latest data migration and it's currently 85% complete. The process is running smoothly with an estimated 2 hours remaining.",
    "Here are your recent pipeline runs:\n\n✅ customer_analytics (completed 15 min ago)\n🟡 revenue_daily (running, 60% complete)\n❌ product_catalog (failed, investigating)\n\nWould you like me to investigate the failed run?",
    "I found the issue in your customer_orders test. It appears there are 23 records with NULL email addresses. Here's a query to identify them:\n\n```sql\nSELECT customer_id, name, email \nFROM staging.customers \nWHERE email IS NULL;\n```",
    "I've analyzed your Snowflake performance and found several optimization opportunities:\n\n1. Add clustering keys to your large tables\n2. Use result caching for repetitive queries\n3. Consider warehouse auto-suspend settings\n\nWould you like me to generate specific recommendations?",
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
    metadata: role === 'assistant' ? {
      suggestions: faker.helpers.arrayElements([
        'Run data quality checks',
        'Optimize query performance',
        'Check pipeline status',
        'Review error logs',
      ], { min: 0, max: 2 })
    } : undefined,
  };
}
import type {
  Mission,
  Dataset,
  LogEntry,
  PipelineDAG,
  ChatMessage,
  CreateMissionDto,
  DataEvent,
  MissionLineage,
  DatasetLineage,
  LineageGraphResponse,
  DatasetHealth,
  MissionDatasetRef,
  MissionPipelineScope,
  LineageRelationship,
  MissionNodeTiming,
} from '../types';
import {
  generateMockDomain,
  generateLogEntry,
  generateChatMessage,
  generateMissionId,
} from './dataGenerator';

const RUNNING_SUBSTATUSES = [
  'Extracting source partitions',
  'Validating intermediate results',
  'Streaming batches to warehouse',
  'Optimizing materialized views',
  'Running data quality gates',
  'Publishing curated outputs',
];

const MISSION_INTENT_CONTEXTS: Array<{
  keywords: string[];
  label: string;
  nodeIds: string[];
  inputDatasetIds: string[];
  outputDatasetIds: string[];
  scopeType?: MissionPipelineScope['scopeType'];
}> = [
  {
    keywords: ['customer', 'analytics', 'retention'],
    label: 'Customer Analytics Path',
    nodeIds: [
      'stg_customers',
      'stg_orders',
      'int_customer_orders',
      'mart_customer_analytics',
      'dash_customer_health',
    ],
    inputDatasetIds: ['raw.customers', 'raw.orders'],
    outputDatasetIds: [
      'marts.customer_analytics',
      'dashboards.customer_health',
    ],
  },
  {
    keywords: ['order', 'quality', 'validation'],
    label: 'Orders Quality Guard',
    nodeIds: ['stg_orders', 'qa_orders', 'int_customer_orders'],
    inputDatasetIds: ['raw.orders'],
    outputDatasetIds: ['warehouse.customer_orders'],
  },
  {
    keywords: ['dashboard', 'sync', 'executive'],
    label: 'Dashboard Sync Cycle',
    nodeIds: [
      'int_customer_orders',
      'mart_customer_analytics',
      'dash_customer_health',
    ],
    inputDatasetIds: ['warehouse.customer_orders'],
    outputDatasetIds: ['dashboards.customer_health'],
  },
];

export class MockDataStore {
  private static instance: MockDataStore;

  public missions: Mission[];
  public datasets: Dataset[];
  public pipeline: PipelineDAG;
  public logs: Map<string, LogEntry[]> = new Map();
  public chatMessages: ChatMessage[];

  private missionLineage: Map<string, MissionLineage>;
  private datasetLineage: Map<string, DatasetLineage>;
  private lineageGraph: LineageGraphResponse;
  private missionIndex: Map<string, Mission>;
  private datasetIndex: Map<string, Dataset>;
  private subscribers: Set<(event: DataEvent) => void> = new Set();

  private constructor() {
    const domain = generateMockDomain({ missionCount: 3, datasetCount: 10 });

    this.missions = domain.missions;
    this.datasets = domain.datasets;
    this.pipeline = domain.pipeline;
    this.lineageGraph = domain.lineageGraph;
    this.missionLineage = new Map(Object.entries(domain.missionLineageMap));
    this.datasetLineage = new Map(Object.entries(domain.datasetLineageMap));
    this.missionIndex = new Map(
      this.missions.map((mission) => [mission.id, mission] as const)
    );
    this.datasetIndex = new Map(
      this.datasets.map((dataset) => [dataset.id, dataset] as const)
    );

    this.chatMessages = [
      generateChatMessage(
        'assistant',
        "Hello! I'm Genesis, your data agent assistant. I can help you monitor missions, analyze data quality, and optimize your data operations. How can I help you today?"
      ),
    ];

    this.initializeMockLogs();
    this.startRealtimeSimulation();
  }

  static getInstance(): MockDataStore {
    if (!MockDataStore.instance) {
      MockDataStore.instance = new MockDataStore();
    }
    return MockDataStore.instance;
  }

  private initializeMockLogs(): void {
    this.missions.forEach((mission) => {
      const logCount = Math.floor(Math.random() * 20) + 5;
      const logs: LogEntry[] = [];

      for (let i = 0; i < logCount; i += 1) {
        logs.push(generateLogEntry(mission.id));
      }

      this.logs.set(
        mission.id,
        logs.sort(
          (a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
      );
    });
  }

  private startRealtimeSimulation(): void {
    setInterval(() => {
      this.simulateMissionStatusChanges();
    }, 500);

    const scheduleLogs = () => {
      this.generateRealtimeLogs();
      const nextDelay = 500 + Math.random() * 500; // 500-1000ms cadence
      setTimeout(scheduleLogs, nextDelay);
    };
    scheduleLogs();
  }

  private simulateMissionStatusChanges(): void {
    const runningMissions = this.missions.filter(
      (mission) => mission.status === 'running'
    );

    runningMissions.forEach((mission) => {
      const completionChance =
        mission.progress >= 95
          ? 0.65
          : mission.progress >= 85
            ? 0.35
            : mission.progress >= 70
              ? 0.18
              : mission.progress >= 40
                ? 0.08
                : 0.02;

      if (Math.random() < completionChance) {
        const outcomes: Mission['status'][] = [
          'succeeded',
          'failed',
          'warning',
        ];
        const weights = [0.72, 0.16, 0.12];

        let random = Math.random();
        let selectedOutcome: Mission['status'] = outcomes[0];

        for (let i = 0; i < weights.length; i += 1) {
          if (random < weights[i]) {
            selectedOutcome = outcomes[i];
            break;
          }
          random -= weights[i];
        }

        mission.status = selectedOutcome;
        mission.completedAt = new Date().toISOString();
        mission.updatedAt = mission.completedAt;
        mission.progress = 100;
        mission.actualDuration =
          mission.estimatedDuration + Math.floor(Math.random() * 30) - 10;

        mission.healthScore =
          selectedOutcome === 'failed'
            ? Math.floor(Math.random() * 40)
            : selectedOutcome === 'warning'
              ? Math.floor(Math.random() * 25) + 60
              : Math.floor(Math.random() * 15) + 85;

        mission.substatus = undefined;
        mission.errorMessage =
          selectedOutcome === 'failed'
            ? 'Simulated failure during processing'
            : undefined;

        this.updateAfterMissionCompletion(mission, selectedOutcome);

        this.notifySubscribers({
          type: 'mission_status_changed',
          payload: mission,
          timestamp: new Date().toISOString(),
        });
      } else {
        // Slower progress: ~1% per update (60 seconds with 500ms intervals = 120 updates)
        const increment = Math.floor(Math.random() * 2) + 1; // 1-2% per update
        mission.progress = Math.min(mission.progress + increment, 99);
        mission.updatedAt = new Date().toISOString();

        if (mission.progress >= 90) {
          mission.substatus = 'Finalizing outputs and publishing metrics';
        } else if (mission.progress >= 75) {
          mission.substatus =
            Math.random() < 0.4
              ? 'Running downstream validation checks'
              : RUNNING_SUBSTATUSES[
                  Math.floor(Math.random() * RUNNING_SUBSTATUSES.length)
                ];
        } else {
          mission.substatus =
            RUNNING_SUBSTATUSES[
              Math.floor(Math.random() * RUNNING_SUBSTATUSES.length)
            ];
        }

        this.updateLineageGraphNode(mission.id, mission.status, mission);
      }
    });

    const queuedMissions = this.missions.filter(
      (mission) => mission.status === 'queued'
    );
    if (queuedMissions.length > 0 && Math.random() < 0.2) {
      const mission = queuedMissions[0];
      mission.status = 'initializing';
      mission.startedAt = new Date().toISOString();
      mission.updatedAt = mission.startedAt;
      this.updateLineageGraphNode(mission.id, mission.status, mission);

      setTimeout(() => {
        mission.status = 'running';
        mission.substatus = 'Analyzing schema';
        mission.progress = 12;
        mission.updatedAt = new Date().toISOString();
        this.updateLineageGraphNode(mission.id, mission.status, mission);

        this.notifySubscribers({
          type: 'mission_status_changed',
          payload: mission,
          timestamp: new Date().toISOString(),
        });
      }, 2000);
    }
  }

  private generateRealtimeLogs(): void {
    const runningMissions = this.missions.filter(
      (mission) => mission.status === 'running'
    );

    runningMissions.forEach((mission) => {
      if (Math.random() < 0.6) {
        const newLog = generateLogEntry(mission.id);
        const existingLogs = this.logs.get(mission.id) || [];
        existingLogs.push(newLog);
        this.logs.set(mission.id, existingLogs);

        this.notifySubscribers({
          type: 'new_log_entry',
          payload: { missionId: mission.id, log: newLog },
          timestamp: new Date().toISOString(),
        });
      }
    });
  }

  private updateAfterMissionCompletion(
    mission: Mission,
    outcome: Mission['status']
  ): void {
    if (!mission.completedAt) {
      mission.completedAt = new Date().toISOString();
    }
    mission.updatedAt = mission.completedAt;

    const datasetHealth: DatasetHealth =
      outcome === 'failed'
        ? 'failed'
        : outcome === 'warning'
          ? 'stale'
          : 'healthy';

    mission.outputDatasets?.forEach((ref) => {
      const dataset = this.datasetIndex.get(ref.datasetId);
      if (!dataset) {
        return;
      }

      dataset.health = datasetHealth;
      if (outcome !== 'failed') {
        dataset.lastRefreshed = mission.completedAt ?? dataset.lastRefreshed;
        dataset.producedByMissionId = mission.id;
        dataset.latestMissionId = mission.id;
      }

      ref.statusAtRun = dataset.health;
      if (mission.completedAt && outcome !== 'failed') {
        ref.version = mission.completedAt;
      }

      const datasetLineage = this.datasetLineage.get(ref.datasetId);
      if (datasetLineage) {
        if (outcome !== 'failed' && mission.completedAt) {
          datasetLineage.currentProducerMissionId = mission.id;
          datasetLineage.freshness.lastUpdated = mission.completedAt;
          datasetLineage.freshness.status = dataset.health;
          datasetLineage.freshness.timeSinceRefresh = 'PT0S';
          datasetLineage.versionHistory.unshift({
            missionId: mission.id,
            status: dataset.health,
            version: mission.completedAt,
            producedAt: mission.completedAt,
          });
          if (datasetLineage.versionHistory.length > 10) {
            datasetLineage.versionHistory = datasetLineage.versionHistory.slice(
              0,
              10
            );
          }
        } else {
          datasetLineage.freshness.status = dataset.health;
        }
      }

      this.updateLineageGraphNode(ref.datasetId, dataset.health, dataset);
    });

    const lineage = this.missionLineage.get(mission.id);
    if (lineage && mission.completedAt) {
      lineage.outputs = lineage.outputs.map((output) => ({
        ...output,
        producedAt: mission.completedAt!,
        version: mission.completedAt!,
        health:
          outcome === 'failed'
            ? 'failed'
            : outcome === 'warning'
              ? 'stale'
              : 'healthy',
      }));
      lineage.downstreamImpacts = lineage.downstreamImpacts?.map((impact) => ({
        ...impact,
        impactType:
          outcome === 'failed'
            ? 'blocked'
            : outcome === 'warning'
              ? 'stale_warning'
              : 'will_refresh',
      }));
    }

    this.updateLineageGraphNode(mission.id, mission.status, mission);
    this.lineageGraph.metadata.updatedAt = new Date().toISOString();
  }

  private updateLineageGraphNode(
    id: string,
    status: Mission['status'] | DatasetHealth,
    payload?: Mission | Dataset
  ): void {
    const node = this.lineageGraph.nodes.find((entry) => entry.id === id);
    if (!node) {
      return;
    }

    node.status = status;
    if (payload && node.entityType === 'mission') {
      node.mission = payload as Mission;
    }
    if (payload && node.entityType === 'dataset') {
      node.dataset = payload as Dataset;
    }
  }

  private notifySubscribers(event: DataEvent): void {
    this.subscribers.forEach((callback) => callback(event));
  }

  public subscribe(callback: (event: DataEvent) => void): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  async createMission(data: CreateMissionDto): Promise<Mission> {
    await this.delay(Math.random() * 1000 + 500);

    const {
      pipelineScope: requestedScope,
      inputDatasetIds = [],
      outputDatasetIds = [],
      ...missionFields
    } = data;

    const createdAt = new Date().toISOString();
    const missionId = generateMissionId();
    const inferredContext = this.inferMissionContext(
      missionFields.goal,
      missionFields.description
    );

    const normalizedScope = this.normalizePipelineScope(
      requestedScope ?? inferredContext?.pipelineScope
    );

    const fallbackInputIds = inferredContext?.inputDatasetIds ?? [];
    const fallbackOutputIds = inferredContext?.outputDatasetIds ?? [];

    const uniqueInputIds = Array.from(
      new Set([
        ...(inputDatasetIds.length ? inputDatasetIds : fallbackInputIds),
      ])
    );
    const uniqueOutputIds = Array.from(
      new Set([
        ...(outputDatasetIds.length ? outputDatasetIds : fallbackOutputIds),
      ])
    );

    const inputRefs = uniqueInputIds
      .map((datasetId) =>
        this.buildMissionDatasetRef(datasetId, {
          role: 'input',
          fallbackVersion: createdAt,
          pipelineScope: normalizedScope,
        })
      )
      .filter((ref): ref is MissionDatasetRef => Boolean(ref));

    const outputRefs = uniqueOutputIds
      .map((datasetId) =>
        this.buildMissionDatasetRef(datasetId, {
          role: 'output',
          fallbackVersion: createdAt,
          pipelineScope: normalizedScope,
        })
      )
      .filter((ref): ref is MissionDatasetRef => Boolean(ref));

    const mission: Mission = {
      id: missionId,
      ...missionFields,
      status: 'queued',
      createdAt,
      updatedAt: createdAt,
      healthScore: 0,
      progress: 0,
      pipelineScope: normalizedScope,
      inputDatasets: inputRefs.length ? inputRefs : undefined,
      outputDatasets: outputRefs.length ? outputRefs : undefined,
      relatedMissionIds: [],
      affectedPipelineNodeIds: normalizedScope?.nodeIds,
    };

    const nodeTimings: MissionNodeTiming[] = (
      normalizedScope?.nodeIds ?? []
    ).map((nodeId) => ({
      nodeId,
      status: 'queued',
      startedAt: createdAt,
    }));

    const missionLineage: MissionLineage = {
      missionId,
      pipelineScope: normalizedScope,
      inputs: inputRefs.map((ref) => ({
        datasetId: ref.datasetId,
        pipelineNodeId: ref.pipelineNodeId,
        freshnessAtStart: this.computeDatasetFreshness(ref.datasetId),
        healthAtStart: ref.statusAtRun,
        version: ref.version,
      })),
      outputs: outputRefs.map((ref) => ({
        datasetId: ref.datasetId,
        producedAt: createdAt,
        pipelineNodeId: ref.pipelineNodeId,
        freshnessImprovement: undefined,
        downstreamImpacts: undefined,
        version: ref.version,
        health: ref.statusAtRun ?? 'healthy',
      })),
      nodeTimings,
      downstreamImpacts: outputRefs.length
        ? outputRefs.map((ref) => ({
            datasetId: ref.datasetId,
            impactType: 'will_refresh' as const,
            reason: 'Mission queued—datasets will refresh once completed.',
          }))
        : undefined,
      relatedMissions: [],
    };

    this.missions.unshift(mission);
    this.missionIndex.set(mission.id, mission);
    this.logs.set(mission.id, []);
    this.missionLineage.set(mission.id, missionLineage);

    normalizedScope?.nodeIds.forEach((nodeId) => {
      const node = this.pipeline.nodes.find((entry) => entry.id === nodeId);
      if (node) {
        node.lastMissionId = mission.id;
      }
    });

    const missionRelatedIds = new Set<string>();

    normalizedScope?.nodeIds.forEach((nodeId) => {
      missionRelatedIds.add(nodeId);
      this.appendRelatedIdToGraphNode(nodeId, mission.id);
      this.upsertLineageEdge({
        id: `${mission.id}->${nodeId}`,
        source: mission.id,
        target: nodeId,
        relationship: 'executes',
      });
    });

    inputRefs.forEach((ref) => {
      missionRelatedIds.add(ref.datasetId);
      this.appendRelatedIdToGraphNode(ref.datasetId, mission.id);
      this.upsertLineageEdge({
        id: `${ref.datasetId}->${mission.id}`,
        source: ref.datasetId,
        target: mission.id,
        relationship: 'reads_from',
        missionId: mission.id,
        datasetVersion: ref.version,
      });
    });

    outputRefs.forEach((ref) => {
      missionRelatedIds.add(ref.datasetId);
      this.appendRelatedIdToGraphNode(ref.datasetId, mission.id);
      this.upsertLineageEdge({
        id: `${mission.id}->${ref.datasetId}`,
        source: mission.id,
        target: ref.datasetId,
        relationship: 'writes_to',
        missionId: mission.id,
        datasetVersion: ref.version,
      });
    });

    this.lineageGraph.nodes.push({
      id: mission.id,
      entityType: 'mission',
      label: mission.name,
      status: mission.status,
      mission,
      relatedIds: Array.from(missionRelatedIds),
    });

    this.lineageGraph.metadata.missionCount = this.missionLineage.size;
    this.lineageGraph.metadata.updatedAt = new Date().toISOString();

    return mission;
  }

  async cancelMission(missionId: string): Promise<Mission | null> {
    const mission = this.missionIndex.get(missionId);
    if (!mission) {
      return null;
    }

    if (
      mission.status === 'succeeded' ||
      mission.status === 'failed' ||
      mission.status === 'cancelled'
    ) {
      // already finished, nothing to do
      return mission;
    }

    const timestamp = new Date().toISOString();
    mission.status = 'cancelled';
    mission.progress = 0;
    mission.completedAt = timestamp;
    mission.updatedAt = timestamp;
    mission.substatus = undefined;
    mission.errorMessage = undefined;

    const lineage = this.missionLineage.get(missionId);
    if (lineage) {
      lineage.nodeTimings = lineage.nodeTimings.map((timing) => ({
        ...timing,
        status: 'cancelled',
        completedAt: timing.completedAt ?? timestamp,
      }));
    }

    this.updateLineageGraphNode(mission.id, mission.status, mission);
    this.lineageGraph.metadata.updatedAt = timestamp;

    this.notifySubscribers({
      type: 'mission_status_changed',
      payload: mission,
      timestamp,
    });

    return mission;
  }

  async retryMission(missionId: string): Promise<Mission | null> {
    const mission = this.missionIndex.get(missionId);
    if (!mission) {
      return null;
    }

    const timestamp = new Date().toISOString();

    mission.status = 'queued';
    mission.progress = 0;
    mission.startedAt = undefined;
    mission.completedAt = undefined;
    mission.actualDuration = undefined;
    mission.substatus = undefined;
    mission.errorMessage = undefined;
    mission.updatedAt = timestamp;
    mission.healthScore = 0;

    const lineage = this.missionLineage.get(missionId);
    if (lineage) {
      lineage.nodeTimings = lineage.nodeTimings.map((timing) => ({
        ...timing,
        status: 'queued',
        completedAt: undefined,
      }));
      lineage.outputs = lineage.outputs.map((output) => ({
        ...output,
        producedAt: '',
      }));
    }

    this.updateLineageGraphNode(mission.id, mission.status, mission);
    this.lineageGraph.metadata.updatedAt = timestamp;

    this.notifySubscribers({
      type: 'mission_status_changed',
      payload: mission,
      timestamp,
    });

    return mission;
  }

  private normalizePipelineScope(
    scope?: MissionPipelineScope
  ): MissionPipelineScope | undefined {
    if (!scope) {
      return undefined;
    }

    const uniqueNodeIds = Array.from(new Set(scope.nodeIds));
    return {
      ...scope,
      nodeIds: uniqueNodeIds,
      entryNodeId: scope.entryNodeId ?? uniqueNodeIds[0],
      terminalNodeIds:
        scope.terminalNodeIds ??
        (uniqueNodeIds.length > 1
          ? [uniqueNodeIds[uniqueNodeIds.length - 1]]
          : undefined),
    };
  }

  private buildMissionDatasetRef(
    datasetId: string,
    params: {
      role: 'input' | 'output';
      fallbackVersion: string;
      pipelineScope?: MissionPipelineScope;
    }
  ): MissionDatasetRef | null {
    const dataset = this.datasetIndex.get(datasetId);
    if (!dataset) {
      return null;
    }

    const scopeNodeIds = params.pipelineScope?.nodeIds ?? [];
    const scopeTail = scopeNodeIds[scopeNodeIds.length - 1];
    const scopeHead = scopeNodeIds[0];

    const pipelineNodeId =
      dataset.latestPipelineNodeId ??
      (params.role === 'output' ? scopeTail : scopeHead);

    const statusAtRun = dataset.health ?? 'healthy';
    const version =
      params.role === 'output'
        ? params.fallbackVersion
        : (dataset.lastRefreshed ?? params.fallbackVersion);

    const rows = dataset.rowCount;
    const bytes = dataset.sizeBytes;

    return {
      datasetId,
      version,
      statusAtRun,
      pipelineNodeId,
      alias: params.role === 'input' ? dataset.tableName : undefined,
      volume: rows || bytes ? { rows, bytes } : undefined,
    };
  }

  private computeDatasetFreshness(datasetId: string): string | undefined {
    const dataset = this.datasetIndex.get(datasetId);
    if (!dataset?.lastRefreshed) {
      return undefined;
    }

    const ms = Date.now() - new Date(dataset.lastRefreshed).getTime();
    return this.formatDurationIso(ms);
  }

  private formatDurationIso(ms: number): string {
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
      value += `${seconds}S`;
    } else if (seconds) {
      value += `${seconds}S`;
    }
    return value;
  }

  private appendRelatedIdToGraphNode(nodeId: string, relatedId: string): void {
    const node = this.lineageGraph.nodes.find((entry) => entry.id === nodeId);
    if (!node) {
      return;
    }

    if (!node.relatedIds) {
      node.relatedIds = [];
    }

    if (!node.relatedIds.includes(relatedId)) {
      node.relatedIds.push(relatedId);
    }
  }

  private upsertLineageEdge(edge: {
    id: string;
    source: string;
    target: string;
    relationship: LineageRelationship;
    missionId?: string;
    datasetVersion?: string;
    notes?: string;
  }): void {
    if (this.lineageGraph.edges.some((existing) => existing.id === edge.id)) {
      return;
    }

    this.lineageGraph.edges.push(edge);
  }

  private inferMissionContext(goal: string, description?: string) {
    const haystack = `${goal} ${description ?? ''}`.toLowerCase();
    const context =
      MISSION_INTENT_CONTEXTS.find((entry) =>
        entry.keywords.some((keyword) => haystack.includes(keyword))
      ) ?? MISSION_INTENT_CONTEXTS[0];

    if (!context) {
      return undefined;
    }

    const nodeIds = context.nodeIds;
    return {
      pipelineScope: {
        scopeType: context.scopeType ?? 'path',
        nodeIds,
        entryNodeId: nodeIds[0],
        terminalNodeIds:
          nodeIds.length > 1 ? [nodeIds[nodeIds.length - 1]] : undefined,
        label: context.label,
      },
      inputDatasetIds: context.inputDatasetIds,
      outputDatasetIds: context.outputDatasetIds,
    } satisfies {
      pipelineScope: MissionPipelineScope;
      inputDatasetIds: string[];
      outputDatasetIds: string[];
    };
  }

  async getMissions(filters?: {
    status?: string[];
    priority?: string[];
    search?: string;
  }): Promise<Mission[]> {
    await this.delay(Math.random() * 500 + 200);

    let filtered = [...this.missions];

    if (filters?.status?.length) {
      filtered = filtered.filter((mission) =>
        filters.status!.includes(mission.status)
      );
    }

    if (filters?.priority?.length) {
      filtered = filtered.filter((mission) =>
        filters.priority!.includes(mission.priority)
      );
    }

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(
        (mission) =>
          mission.name.toLowerCase().includes(search) ||
          mission.goal.toLowerCase().includes(search)
      );
    }

    return filtered;
  }

  async getMission(id: string): Promise<Mission | null> {
    await this.delay(Math.random() * 300 + 100);
    return this.missionIndex.get(id) ?? null;
  }

  async getMissionLineage(id: string): Promise<MissionLineage | null> {
    await this.delay(Math.random() * 200 + 100);
    const lineage = this.missionLineage.get(id);
    return lineage ? JSON.parse(JSON.stringify(lineage)) : null;
  }

  async getMissionLogs(missionId: string): Promise<LogEntry[]> {
    await this.delay(Math.random() * 400 + 150);
    return this.logs.get(missionId) || [];
  }

  async getDatasets(filters?: { search?: string }): Promise<Dataset[]> {
    await this.delay(Math.random() * 600 + 200);

    let filtered = [...this.datasets];

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(
        (dataset) =>
          dataset.name.toLowerCase().includes(search) ||
          dataset.schema.toLowerCase().includes(search)
      );
    }

    return filtered;
  }

  async getDatasetLineage(id: string): Promise<DatasetLineage | null> {
    await this.delay(Math.random() * 200 + 100);
    const lineage = this.datasetLineage.get(id);
    return lineage ? JSON.parse(JSON.stringify(lineage)) : null;
  }

  async getPipeline(): Promise<PipelineDAG> {
    await this.delay(Math.random() * 400 + 200);
    return this.pipeline;
  }

  async getLineageGraph(): Promise<LineageGraphResponse> {
    await this.delay(Math.random() * 400 + 200);
    return JSON.parse(JSON.stringify(this.lineageGraph));
  }

  async sendChatMessage(content: string): Promise<ChatMessage> {
    const userMessage = generateChatMessage('user', content);
    this.chatMessages.push(userMessage);

    await this.delay(Math.random() * 1000 + 500);

    const responses = [
      "I understand you're asking about " +
        content.toLowerCase() +
        '. Let me check our systems for you.',
      "Great question! I've analyzed the data and here's what I found...",
      "I'm checking with the other agents (Janice is reviewing the warehouse connections). Give me a moment...",
      'Based on the current mission status, everything looks good. Would you like me to run a deeper analysis?',
      'I notice some interesting patterns in your data. Let me summarize the key findings for you.',
    ];

    const trimmedContent = content.trim();

    const assistantMessage = generateChatMessage(
      'assistant',
      trimmedContent.startsWith('/')
        ? this.handleSlashCommand(trimmedContent)
        : this.buildMarkdownResponse(trimmedContent, responses)
    );

    this.chatMessages.push(assistantMessage);

    return assistantMessage;
  }

  private handleSlashCommand(command: string): string {
    const normalized = command.trim().toLowerCase();

    switch (normalized) {
      case '/status': {
        const running = this.missions.filter(
          (mission) => mission.status === 'running'
        ).length;
        const total = this.missions.length;
        return `### System Status\n\n- **Running missions:** ${running}\n- **Total missions:** ${total}\n- **Health:** All systems operational`;
      }
      case '/missions': {
        const recent = this.missions.slice(0, 5);
        const list = recent
          .map(
            (mission) =>
              `- **${mission.name}** — ${mission.status.toUpperCase()} _(agent: ${mission.assignedAgent})_`
          )
          .join('\n');
        return `### Recent Missions\n\n${list || '- No missions available yet.'}`;
      }
      case '/help': {
        return `### Available Commands\n\n- \`/status\` – System overview\n- \`/missions\` – Recent missions\n- \`/help\` – Show this help`;
      }
      default: {
        return `Unknown command: ${command}. Type /help for available commands.`;
      }
    }
  }

  private buildMarkdownResponse(content: string, fallback: string[]): string {
    const normalized = content.trim();
    const running = this.missions.filter(
      (mission) => mission.status === 'running'
    );
    const failed = this.missions.filter(
      (mission) => mission.status === 'failed'
    );

    const datasetBullets = this.datasets
      .slice(0, 3)
      .map(
        (dataset) =>
          `- **${dataset.name}** – ${dataset.rowCount.toLocaleString()} rows · updated ${dataset.lastRefreshed ? new Date(dataset.lastRefreshed).toLocaleDateString() : 'n/a'}`
      )
      .join('\n');

    const datasetResponse = `### Dataset Pulse\n\n${
      datasetBullets || '- No datasets available in the mock catalog.'
    }\n\nEverything looks within the expected freshness window.`;

    const diagnosticsResponse = `### Diagnostics\n\nHere is a quick probe you can run in the warehouse:\n\n\`\`\`sql\nSELECT\n  mission_id,\n  status,\n  health_score\nFROM missions\nWHERE updated_at >= DATEADD('hour', -2, CURRENT_TIMESTAMP);\n\`\`\``;

    const insightResponse = `### Quick Insight\n\n- **Query:** _${normalized || 'general status'}_\n- **Running missions:** ${running.length}\n- **Failed missions:** ${failed.length}\n\nLet me know if you want me to drill into a specific mission.`;

    const lower = normalized.toLowerCase();
    if (
      lower.includes('diagnostic') ||
      lower.includes('sql') ||
      lower.includes('probe')
    ) {
      return diagnosticsResponse;
    }

    if (
      lower.includes('dataset') ||
      lower.includes('freshness') ||
      lower.includes('table')
    ) {
      return datasetResponse;
    }

    const candidates = [
      insightResponse,
      datasetResponse,
      diagnosticsResponse,
    ].filter(Boolean);
    if (!candidates.length) {
      return (
        fallback[Math.floor(Math.random() * fallback.length)] ??
        'Ready when you are!'
      );
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  async getChatMessages(): Promise<ChatMessage[]> {
    await this.delay(Math.random() * 200 + 100);
    return [...this.chatMessages];
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const mockDataStore = MockDataStore.getInstance();

import type { Mission, Dataset, LogEntry, PipelineDAG, ChatMessage, CreateMissionDto, DataEvent } from '../types';
import {
  generateMissions,
  generateDatasets,
  generatePipelineDAG,
  generateLogEntry,
  generateChatMessage,
  generateMissionId
} from './dataGenerator';

export class MockDataStore {
  private static instance: MockDataStore;

  public missions: Mission[] = generateMissions(30);
  public datasets: Dataset[] = generateDatasets(50);
  public pipeline: PipelineDAG = generatePipelineDAG();
  public logs: Map<string, LogEntry[]> = new Map();
  public chatMessages: ChatMessage[] = [
    generateChatMessage('assistant', 'Hello! I\'m Genesis, your data agent assistant. I can help you monitor missions, analyze data quality, and optimize your data operations. How can I help you today?')
  ];

  private subscribers: Set<(event: DataEvent) => void> = new Set();

  private constructor() {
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
    this.missions.forEach(mission => {
      const logCount = Math.floor(Math.random() * 20) + 5;
      const logs: LogEntry[] = [];

      for (let i = 0; i < logCount; i++) {
        logs.push(generateLogEntry(mission.id));
      }

      this.logs.set(mission.id, logs.sort((a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      ));
    });
  }

  private startRealtimeSimulation(): void {
    setInterval(() => {
      this.simulateMissionStatusChanges();
    }, 5000);

    setInterval(() => {
      this.generateRealtimeLogs();
    }, 2000);
  }

  private simulateMissionStatusChanges(): void {
    const runningMissions = this.missions.filter(m => m.status === 'running');

    runningMissions.forEach(mission => {
      if (Math.random() < 0.1) { // 10% chance
        const outcomes = ['succeeded', 'failed', 'warning'];
        const weights = [0.7, 0.15, 0.15]; // 70% success, 15% fail, 15% warning

        let random = Math.random();
        let selectedOutcome = outcomes[0];

        for (let i = 0; i < weights.length; i++) {
          if (random < weights[i]) {
            selectedOutcome = outcomes[i];
            break;
          }
          random -= weights[i];
        }

        mission.status = selectedOutcome as 'succeeded' | 'failed' | 'warning';
        mission.completedAt = new Date().toISOString();
        mission.progress = 100;
        mission.actualDuration = mission.estimatedDuration + Math.floor(Math.random() * 30) - 15;

        if (selectedOutcome === 'failed') {
          mission.errorMessage = 'Simulated failure during processing';
          mission.healthScore = Math.floor(Math.random() * 40);
        } else {
          mission.healthScore = selectedOutcome === 'warning'
            ? Math.floor(Math.random() * 25) + 60
            : Math.floor(Math.random() * 15) + 85;
        }

        this.notifySubscribers({
          type: 'mission_status_changed',
          payload: mission,
          timestamp: new Date().toISOString()
        });
      } else {
        mission.progress = Math.min(mission.progress + Math.floor(Math.random() * 10), 95);
      }
    });

    const queuedMissions = this.missions.filter(m => m.status === 'queued');
    if (queuedMissions.length > 0 && Math.random() < 0.2) { // 20% chance
      const mission = queuedMissions[0];
      mission.status = 'initializing';
      mission.startedAt = new Date().toISOString();

      setTimeout(() => {
        mission.status = 'running';
        mission.substatus = 'Analyzing schema';
        mission.progress = 5;

        this.notifySubscribers({
          type: 'mission_status_changed',
          payload: mission,
          timestamp: new Date().toISOString()
        });
      }, 2000);
    }
  }

  private generateRealtimeLogs(): void {
    const runningMissions = this.missions.filter(m => m.status === 'running');

    runningMissions.forEach(mission => {
      if (Math.random() < 0.3) { // 30% chance per mission
        const newLog = generateLogEntry(mission.id);
        const existingLogs = this.logs.get(mission.id) || [];
        existingLogs.push(newLog);
        this.logs.set(mission.id, existingLogs);

        this.notifySubscribers({
          type: 'new_log_entry',
          payload: { missionId: mission.id, log: newLog },
          timestamp: new Date().toISOString()
        });
      }
    });
  }

  private notifySubscribers(event: DataEvent): void {
    this.subscribers.forEach(callback => callback(event));
  }

  public subscribe(callback: (event: DataEvent) => void): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  // API Methods
  async createMission(data: CreateMissionDto): Promise<Mission> {
    await this.delay(Math.random() * 1000 + 500);

    const mission: Mission = {
      id: generateMissionId(),
      ...data,
      status: 'queued',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      healthScore: 0,
      progress: 0,
    };

    this.missions.unshift(mission);
    this.logs.set(mission.id, []);

    return mission;
  }

  async getMissions(filters?: { status?: string[]; priority?: string[]; search?: string }): Promise<Mission[]> {
    await this.delay(Math.random() * 500 + 200);

    let filtered = [...this.missions];

    if (filters?.status?.length) {
      filtered = filtered.filter(m => filters.status!.includes(m.status));
    }

    if (filters?.priority?.length) {
      filtered = filtered.filter(m => filters.priority!.includes(m.priority));
    }

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(m =>
        m.name.toLowerCase().includes(search) ||
        m.goal.toLowerCase().includes(search)
      );
    }

    return filtered;
  }

  async getMission(id: string): Promise<Mission | null> {
    await this.delay(Math.random() * 300 + 100);
    return this.missions.find(m => m.id === id) || null;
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
      filtered = filtered.filter(d =>
        d.name.toLowerCase().includes(search) ||
        d.schema.toLowerCase().includes(search)
      );
    }

    return filtered;
  }

  async getPipeline(): Promise<PipelineDAG> {
    await this.delay(Math.random() * 400 + 200);
    return this.pipeline;
  }

  async sendChatMessage(content: string): Promise<ChatMessage> {
    const userMessage = generateChatMessage('user', content);
    this.chatMessages.push(userMessage);

    await this.delay(Math.random() * 1000 + 500);

    const responses = [
      "I understand you're asking about " + content.toLowerCase() + ". Let me check our systems for you.",
      "Great question! I've analyzed the data and here's what I found...",
      "I'm checking with the other agents (Janice is reviewing the warehouse connections). Give me a moment...",
      "Based on the current mission status, everything looks good. Would you like me to run a deeper analysis?",
      "I notice some interesting patterns in your data. Let me summarize the key findings for you.",
    ];

    const assistantMessage = generateChatMessage('assistant',
      content.startsWith('/')
        ? this.handleSlashCommand(content)
        : responses[Math.floor(Math.random() * responses.length)]
    );

    this.chatMessages.push(assistantMessage);

    return assistantMessage;
  }

  private handleSlashCommand(command: string): string {
    switch (command.toLowerCase()) {
      case '/status': {
        const running = this.missions.filter(m => m.status === 'running').length;
        const total = this.missions.length;
        return `System Status:\n• ${running} missions running\n• ${total} total missions\n• All systems operational`;
      }
      case '/missions': {
        const recent = this.missions.slice(0, 5);
        return `Recent Missions:\n${recent.map(m =>
          `• ${m.name} - ${m.status.toUpperCase()}`
        ).join('\n')}`;
      }
      case '/help': {
        return `Available commands:\n• /status - System overview\n• /missions - Recent missions\n• /analyze [dataset] - Analyze data quality\n• /help - Show this help`;
      }
      default: {
        return `Unknown command: ${command}. Type /help for available commands.`;
      }
    }
  }

  async getChatMessages(): Promise<ChatMessage[]> {
    await this.delay(Math.random() * 200 + 100);
    return [...this.chatMessages];
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const mockDataStore = MockDataStore.getInstance();
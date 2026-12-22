import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { forgeService } from '@/services/forgeBridge';
import { SAMPLE_TESTING_ENVIRONMENT } from '@/features/command-center/demoFixtures';
import type {
  AgentSummary,
  AppSettings,
  EvaluationRunSummary,
  HealthCheckResponse,
  RegressionSummary,
} from '@/types/foundation';

export interface LabNotification {
  id: string;
  title: string;
  detail: string;
  tone: 'pass' | 'warn' | 'fail';
  read: boolean;
}

export interface AppStateContextValue {
  health: HealthCheckResponse | null;
  settings: AppSettings | null;
  agents: AgentSummary[];
  runs: EvaluationRunSummary[];
  regressions: RegressionSummary[];
  activeAgent: AgentSummary | null;
  setActiveAgentId: (id: string) => void;
  workspaceName: string;
  setWorkspaceName: (name: string) => void;
  demoMode: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  notifications: LabNotification[];
  markAllNotificationsRead: () => void;
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  updateSettings: (next: Omit<AppSettings, 'updatedAt'>) => Promise<void>;
  createAgent: (input: { name: string; description: string; model: string }) => Promise<AgentSummary>;
}

export const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [persistedAgents, setPersistedAgents] = useState<AgentSummary[]>([]);
  const [persistedRuns, setPersistedRuns] = useState<EvaluationRunSummary[]>([]);
  const [persistedRegressions, setPersistedRegressions] = useState<RegressionSummary[]>([]);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState<string>('Atlassian Cloud Site');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<LabNotification[]>([
    {
      id: 'notif-init',
      title: 'Offline Sandbox Active',
      detail: 'Simulated Action Dispatcher blocks live Jira/Confluence mutations.',
      tone: 'pass',
      read: false,
    },
  ]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, s, overview] = await Promise.all([
        forgeService.healthCheck(),
        forgeService.getSettings(),
        forgeService.listOverview(),
      ]);
      setHealth(h);
      setSettings(s);
      setPersistedAgents(overview.agents);
      setPersistedRuns(overview.runs);
      setPersistedRegressions(overview.regressions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Forge resolver');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const enterDemoMode = useCallback(() => {
    setDemoMode(true);
    setWorkspaceName('Sample Reliability Lab (Fixture)');
    setNotifications((prev) => [
      {
        id: 'notif-demo',
        title: 'Demo Fixture Loaded',
        detail: 'Showing labeled sample agents, runs, and regressions.',
        tone: 'warn',
        read: false,
      },
      ...prev.filter((n) => n.id !== 'notif-demo'),
    ]);
  }, []);

  const exitDemoMode = useCallback(() => {
    setDemoMode(false);
    setWorkspaceName('Atlassian Cloud Site');
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const agents = demoMode ? SAMPLE_TESTING_ENVIRONMENT.agents : persistedAgents;
  const runs = demoMode ? SAMPLE_TESTING_ENVIRONMENT.runs : persistedRuns;
  const regressions = demoMode ? SAMPLE_TESTING_ENVIRONMENT.regressions : persistedRegressions;

  const activeAgent = useMemo(() => {
    if (agents.length === 0) return null;
    return agents.find((a) => a.id === activeAgentId) ?? agents[0] ?? null;
  }, [agents, activeAgentId]);

  const updateSettings = useCallback(async (next: Omit<AppSettings, 'updatedAt'>) => {
    const saved = await forgeService.saveSettings(next);
    setSettings(saved);
  }, []);

  const createAgent = useCallback(
    async (input: { name: string; description: string; model: string }) => {
      const { agent } = await forgeService.createAgent(input);
      setPersistedAgents((prev) => [agent, ...prev]);
      setDemoMode(false);
      setActiveAgentId(agent.id);
      return agent;
    },
    []
  );

  return (
    <AppStateContext.Provider
      value={{
        health,
        settings,
        agents,
        runs,
        regressions,
        activeAgent,
        setActiveAgentId,
        workspaceName,
        setWorkspaceName,
        demoMode,
        enterDemoMode,
        exitDemoMode,
        notifications,
        markAllNotificationsRead,
        loading,
        error,
        refreshAll,
        updateSettings,
        createAgent,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

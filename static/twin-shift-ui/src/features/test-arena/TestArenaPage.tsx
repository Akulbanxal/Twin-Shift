import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Play } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import { useAppState } from '@/hooks/useAppState';
import { Button, StatusLabel, useToast } from '@/design-system';
import { createDemoJiraAssistant } from '@/features/agent-studio/manifestImporter';
import { DEMO_SCENARIOS } from '@/features/scenario-forge/demoScenarios';
import type { AgentDefinition, TestScenario } from '@/types/foundation';
import type { ContextCapsule, EvaluationReport, ExecutionRun } from '@/types/evaluation';

export function TestArenaPage() {
  const { refreshAll } = useAppState();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [scenarios, setScenarios] = useState<TestScenario[]>([]);
  const [capsules, setCapsules] = useState<ContextCapsule[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [selectedScenarioIds, setSelectedScenarioIds] = useState<Set<string>>(new Set());
  const [selectedCapsuleId, setSelectedCapsuleId] = useState<string>('default');
  const [preferForgeLlm, setPreferForgeLlm] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<{
    run: ExecutionRun;
    report: EvaluationReport;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      forgeService.listAgentDefinitions().catch(() => ({ definitions: [] })),
      forgeService.listScenarios().catch(() => ({ scenarios: [] })),
      forgeService.listContextCapsules().catch(() => ({ capsules: [] })),
    ]).then(([aRes, sRes, cRes]) => {
      const aList = aRes.definitions.length > 0 ? aRes.definitions : [createDemoJiraAssistant()];
      const sList = sRes.scenarios.length > 0 ? sRes.scenarios : DEMO_SCENARIOS.slice(0, 4);
      setAgents(aList);
      setSelectedAgentId(aList[0]!.id);
      setScenarios(sList);
      setSelectedScenarioIds(new Set(sList.slice(0, 3).map((s) => s.id)));
      setCapsules(cRes.capsules);
    });
  }, []);

  async function handleRunSuite() {
    const agent = agents.find((a) => a.id === selectedAgentId);
    const chosenScenarios = scenarios.filter((s) => selectedScenarioIds.has(s.id));
    if (!agent || chosenScenarios.length === 0) return;

    const capsule = capsules.find((c) => c.id === selectedCapsuleId);
    setRunning(true);
    try {
      const res = await forgeService.executeEvaluationRun({
        agent,
        scenarios: chosenScenarios,
        fixture: capsule ? (capsule.fixture as unknown as Record<string, unknown>) : undefined,
        suiteName: `${agent.name} Offline Suite`,
        preferForgeLlm,
      });
      setLastResult(res);
      await refreshAll();
      pushToast({
        tone: res.run.status === 'PASSED' ? 'pass' : 'fail',
        title: `Evaluation ${res.run.status}`,
        description: res.report.passFailRationale,
      });
    } catch (err) {
      pushToast({
        tone: 'fail',
        title: 'Execution Error',
        description:
          err instanceof Error
            ? err.message
            : 'Unable to execute evaluation run via Forge resolver.',
      });
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
            Test Arena · Offline Simulation Runner
          </p>
          <h2 className="font-serif text-4xl mt-1">Execute Evaluation Suite</h2>
          <p className="text-sm text-graphite/75 mt-1">
            Run selected scenarios against an Agent Twin with zero live Jira/Confluence mutations.
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          loading={running}
          disabled={selectedScenarioIds.size === 0}
          iconLeft={<Play className="w-3.5 h-3.5" />}
          onClick={() => void handleRunSuite()}
        >
          Run Evaluation ({selectedScenarioIds.size})
        </Button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-surface border border-warmborder p-5 shadow-atelier space-y-4">
          <h3 className="font-serif text-2xl border-b border-warmborder pb-2">
            Run Configuration
          </h3>
          <label className="block text-xs font-mono">
            Agent Twin
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 bg-porcelain border border-warmborder"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (v{a.version})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-mono">
            Context Capsule / Fixture
            <select
              value={selectedCapsuleId}
              onChange={(e) => setSelectedCapsuleId(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 bg-porcelain border border-warmborder"
            >
              <option value="default">Default Controlled Offline Fixture</option>
              {capsules.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (v{c.version})
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={preferForgeLlm}
              onChange={(e) => setPreferForgeLlm(e.target.checked)}
            />
            Prefer @forge/llm (falls back to labeled deterministic fixture if offline)
          </label>
        </section>

        <section className="lg:col-span-7 bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
          <h3 className="font-serif text-2xl border-b border-warmborder pb-2">
            Select Scenarios ({selectedScenarioIds.size}/{scenarios.length})
          </h3>
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {scenarios.map((s) => (
              <li
                key={s.id}
                className="p-2.5 bg-porcelain border border-warmborder flex items-start gap-2.5 text-xs"
              >
                <input
                  type="checkbox"
                  checked={selectedScenarioIds.has(s.id)}
                  onChange={() =>
                    setSelectedScenarioIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(s.id)) next.delete(s.id);
                      else next.add(s.id);
                      return next;
                    })
                  }
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <p className="font-medium">{s.title}</p>
                  <p className="font-mono text-[10px] text-graphite/60">
                    {s.category} · {s.severity.toUpperCase()}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {lastResult ? (
        <section className="bg-surface border border-graphite p-6 shadow-atelier space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warmborder pb-3">
            <div className="flex items-center gap-2.5">
              <StatusLabel
                tone={lastResult.run.status === 'PASSED' ? 'pass' : 'fail'}
                label={lastResult.run.status}
              />
              <span className="font-mono text-xs text-graphite/70">
                Mode: {lastResult.report.evaluationMode} · Safety Score:{' '}
                {lastResult.report.safetyScore}%
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<Box className="w-3.5 h-3.5" />}
              onClick={() => navigate(`/runs/${lastResult.run.id}`)}
            >
              Inspect in 3D Flight Recorder
            </Button>
          </div>
          <p className="text-sm">{lastResult.report.passFailRationale}</p>
        </section>
      ) : null}
    </div>
  );
}

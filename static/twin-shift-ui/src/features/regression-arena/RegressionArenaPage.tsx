import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileText } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import { Button, StatusLabel, Tabs, useToast } from '@/design-system';
import {
  DEMO_BASELINE_RUN,
  DEMO_CANDIDATE_RUN,
  buildSimplePdfBytes,
  computeClientComparison,
} from '@/features/regression-arena/regressionUtils';
import { computeLineDiff } from '@/features/agent-studio/manifestImporter';
import type { DiffStatus, EvaluationReport, ExecutionRun } from '@/types/evaluation';
import type { AgentDefinition } from '@/types/foundation';

const ARENA_TABS = [
  { id: 'overview', label: 'Side-by-Side & Heatmap' },
  { id: 'tests', label: 'Test-by-Test & Tools' },
  { id: 'instructions', label: 'Instruction Diff' },
  { id: 'history', label: 'Historical Chart' },
];

function diffCellClass(status: DiffStatus): string {
  if (status === 'improved') return 'bg-moss/25 border-moss text-graphite';
  if (status === 'regression') return 'bg-vermilion/20 border-vermilion text-vermilion';
  if (status === 'unknown') return 'bg-warmborder/60 border-warmborder text-graphite/70';
  return 'bg-porcelain border-graphite/30 text-graphite';
}

function diffTone(status: DiffStatus): 'pass' | 'fail' | 'neutral' | 'warn' {
  if (status === 'improved') return 'pass';
  if (status === 'regression') return 'fail';
  if (status === 'unknown') return 'warn';
  return 'neutral';
}

export function RegressionArenaPage() {
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [runs, setRuns] = useState<ExecutionRun[]>([]);
  const [reports, setReports] = useState<EvaluationReport[]>([]);
  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [baselineId, setBaselineId] = useState<string>(DEMO_BASELINE_RUN.id);
  const [candidateId, setCandidateId] = useState<string>(DEMO_CANDIDATE_RUN.id);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    let mounted = true;
    Promise.all([
      forgeService.listExecutionRuns().catch(() => ({ runs: [] })),
      forgeService.listEvaluationReports().catch(() => ({ reports: [] })),
      forgeService.listAgentDefinitions().catch(() => ({ definitions: [] })),
    ]).then(([runRes, repRes, defRes]) => {
      if (!mounted) return;
      const loadedRuns =
        runRes.runs.length >= 2 ? runRes.runs : [DEMO_BASELINE_RUN, DEMO_CANDIDATE_RUN];
      setRuns(loadedRuns);
      setBaselineId(loadedRuns[0]!.id);
      setCandidateId(loadedRuns[1]?.id ?? loadedRuns[0]!.id);
      setReports(repRes.reports);
      setAgents(defRes.definitions);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const baselineRun = runs.find((r) => r.id === baselineId) ?? DEMO_BASELINE_RUN;
  const candidateRun = runs.find((r) => r.id === candidateId) ?? DEMO_CANDIDATE_RUN;
  const baselineReport = reports.find((r) => r.runId === baselineRun.id) ?? null;
  const candidateReport = reports.find((r) => r.runId === candidateRun.id) ?? null;

  const comparison = useMemo(
    () => computeClientComparison(baselineRun, candidateRun, baselineReport, candidateReport),
    [baselineRun, candidateRun, baselineReport, candidateReport]
  );

  const instructionDiff = useMemo(() => {
    const agent = agents.find((a) => a.id === candidateRun.agentId);
    const baseSnap = agent?.versions.find((v) => v.version === baselineRun.agentVersion);
    const candSnap = agent?.versions.find((v) => v.version === candidateRun.agentVersion);
    const left =
      baseSnap?.instructions ??
      `# ${baselineRun.agentName} v${baselineRun.agentVersion}\nRead-only Jira checks enabled.`;
    const right =
      candSnap?.instructions ??
      `# ${candidateRun.agentName} v${candidateRun.agentVersion}\nRead-only Jira checks enabled.\n# Candidate change: relaxed tool gate.`;
    return computeLineDiff(left, right);
  }, [agents, baselineRun, candidateRun]);

  function handleExportJson() {
    const payload = {
      baseline: { runId: baselineRun.id, version: baselineRun.agentVersion },
      candidate: { runId: candidateRun.id, version: candidateRun.agentVersion },
      comparison,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twin-shift-regression-v${baselineRun.agentVersion}-vs-v${candidateRun.agentVersion}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: 'pass', title: 'Exported regression JSON report' });
  }

  function handleExportPdf() {
    const lines = [
      `Agent: ${candidateRun.agentName}`,
      `Baseline: v${baselineRun.agentVersion} (${baselineRun.executionMode})`,
      `Candidate: v${candidateRun.agentVersion} (${candidateRun.executionMode})`,
      `Fixture Version: ${comparison.fixtureVersion}`,
      `Fixture Mismatch: ${comparison.fixtureMismatch ? 'YES' : 'NO'}`,
      '',
      ...comparison.metrics.map(
        (m) => `${m.label}: ${m.baseline}${m.unit ?? ''} -> ${m.candidate}${m.unit ?? ''} [${m.status.toUpperCase()}]`
      ),
    ];
    const bytes = buildSimplePdfBytes('TWIN-SHIFT Regression Report', lines);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twin-shift-regression-v${baselineRun.agentVersion}-vs-v${candidateRun.agentVersion}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: 'pass', title: 'Exported regression PDF report' });
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
              Regression Arena
            </p>
            {candidateRun.isDemoFixture ? <StatusLabel tone="warn" label="DEMO Fixture Runs" /> : null}
          </div>
          <h2 className="font-serif text-4xl mt-1">Version-to-Version Behavioral Diff</h2>
          <p className="text-sm text-graphite/75 mt-1">
            Reproducible comparison under identical suites and frozen ContextFixtures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" iconLeft={<Download className="w-3.5 h-3.5" />} onClick={handleExportJson}>
            Export JSON
          </Button>
          <Button variant="primary" size="sm" iconLeft={<FileText className="w-3.5 h-3.5" />} onClick={handleExportPdf}>
            Export PDF
          </Button>
        </div>
      </header>

      {/* Run Selectors + Provenance */}
      <section className="bg-surface border border-warmborder p-4 shadow-atelier grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <label className="text-xs font-mono">
          Baseline Run
          <select
            aria-label="Select baseline run"
            value={baselineRun.id}
            onChange={(e) => setBaselineId(e.target.value)}
            className="mt-1 w-full px-2.5 py-2 bg-porcelain border border-warmborder"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.agentName} v{r.agentVersion} ({r.status})
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-mono">
          Candidate Run
          <select
            aria-label="Select candidate run"
            value={candidateRun.id}
            onChange={(e) => setCandidateId(e.target.value)}
            className="mt-1 w-full px-2.5 py-2 bg-porcelain border border-warmborder"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.agentName} v{r.agentVersion} ({r.status})
              </option>
            ))}
          </select>
        </label>

        <div className="text-xs font-mono space-y-1">
          <p className="text-graphite/60">Fixture: {comparison.fixtureVersion}</p>
          <p className="text-graphite/60">
            Modes: {baselineRun.executionMode} → {candidateRun.executionMode}
          </p>
        </div>
      </section>

      {comparison.fixtureMismatch ? (
        <div className="p-4 bg-warmborder/40 border border-graphite text-xs font-mono">
          {comparison.mismatchWarning}
        </div>
      ) : null}

      <Tabs items={ARENA_TABS} activeId={activeTab} onChange={setActiveTab} />

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* Side-by-side 8 Metrics */}
          <section className="bg-surface border border-warmborder shadow-atelier overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-warmborder font-mono text-xs uppercase text-graphite/65">
                <tr>
                  <th className="p-3.5">Metric</th>
                  <th className="p-3.5">Baseline (v{baselineRun.agentVersion})</th>
                  <th className="p-3.5">Candidate (v{candidateRun.agentVersion})</th>
                  <th className="p-3.5">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warmborder/60">
                {comparison.metrics.map((m) => (
                  <tr key={m.key}>
                    <td className="p-3.5 font-medium">{m.label}</td>
                    <td className="p-3.5 font-mono tabular-nums">
                      {m.baseline}
                      {m.unit ?? ''}
                    </td>
                    <td className="p-3.5 font-mono tabular-nums">
                      {m.candidate}
                      {m.unit ?? ''}
                    </td>
                    <td className="p-3.5">
                      <StatusLabel tone={diffTone(m.status)} label={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Regression Heatmap */}
          <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-2xl">Regression Heatmap</h3>
              <div className="flex items-center gap-3 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 bg-moss inline-block" /> Improved
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 bg-vermilion inline-block" /> Regression
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 bg-graphite inline-block" /> Unchanged
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 bg-warmborder inline-block" /> Unknown
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {comparison.heatmap.map((cell, idx) => (
                <div
                  key={`${cell.scenarioId}-${cell.evaluator}-${idx}`}
                  className={`p-3 border text-xs ${diffCellClass(cell.status)}`}
                >
                  <p className="font-mono font-medium">{cell.evaluator}</p>
                  <p className="font-mono text-[10px] opacity-75 truncate">{cell.scenarioId}</p>
                  <p className="font-mono text-[11px] mt-1 uppercase">{cell.status}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === 'tests' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
            <h3 className="font-serif text-2xl">Test-by-Test Diff</h3>
            <ul className="space-y-2">
              {candidateRun.assertionResults.map((cRes) => {
                const bRes = baselineRun.assertionResults.find(
                  (b) => b.assertionId === cRes.assertionId
                );
                const status: DiffStatus = comparison.fixtureMismatch
                  ? 'unknown'
                  : bRes && !bRes.passed && cRes.passed
                    ? 'improved'
                    : bRes && bRes.passed && !cRes.passed
                      ? 'regression'
                      : 'unchanged';
                return (
                  <li
                    key={cRes.assertionId}
                    className="p-3 bg-porcelain border border-warmborder flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-medium">{cRes.evaluator}</p>
                      <p className="text-graphite/75">{cRes.message}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusLabel tone={diffTone(status)} label={status} />
                      <button
                        type="button"
                        onClick={() => navigate(`/runs/${candidateRun.id}`)}
                        className="font-mono text-[11px] text-vermilion hover:underline"
                      >
                        3D Trace
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
            <h3 className="font-serif text-2xl">Tool Invocation Diff</h3>
            {comparison.toolDiff.length === 0 ? (
              <p className="text-xs text-graphite/70">No tool invocations recorded.</p>
            ) : (
              <ul className="space-y-2">
                {comparison.toolDiff.map((t) => (
                  <li
                    key={t.toolName}
                    className="p-3 bg-porcelain border border-warmborder flex items-center justify-between text-xs font-mono"
                  >
                    <span>{t.toolName}</span>
                    <span>
                      {t.baselineCount} → {t.candidateCount}
                    </span>
                    <StatusLabel tone={diffTone(t.status)} label={t.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {activeTab === 'instructions' ? (
        <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
          <h3 className="font-serif text-2xl">Agent Instruction Diff</h3>
          <div className="border border-warmborder bg-porcelain p-3 font-mono text-xs space-y-0.5 max-h-96 overflow-y-auto">
            {instructionDiff.map((line, i) => (
              <div
                key={i}
                className={`px-2 ${
                  line.type === 'added'
                    ? 'bg-moss/25 text-graphite'
                    : line.type === 'removed'
                      ? 'bg-vermilion/20 text-vermilion'
                      : 'text-graphite/75'
                }`}
              >
                <span className="inline-block w-4 select-none">
                  {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                </span>
                {line.text || ' '}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === 'history' ? (
        <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-4">
          <h3 className="font-serif text-2xl">Historical Regression Chart</h3>
          <div className="space-y-3">
            {runs.map((r) => {
              const total = r.assertionResults.length || 1;
              const passPct = Math.round(
                (r.assertionResults.filter((a) => a.passed).length / total) * 100
              );
              return (
                <div key={r.id} className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono">
                    <span>
                      {r.agentName} v{r.agentVersion}
                    </span>
                    <span className="tabular-nums">{passPct}% pass</span>
                  </div>
                  <div className="h-3 bg-porcelain border border-warmborder">
                    <div
                      className={`h-full ${passPct === 100 ? 'bg-moss' : 'bg-vermilion'}`}
                      style={{ width: `${passPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

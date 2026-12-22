import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import { Button, EmptyState, StatusLabel, useToast } from '@/design-system';
import { buildSimplePdfBytes } from '@/features/regression-arena/regressionUtils';
import type { EvaluationReport } from '@/types/evaluation';

export function ReportsPage() {
  const { pushToast } = useToast();
  const [reports, setReports] = useState<EvaluationReport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    forgeService
      .listEvaluationReports()
      .then(({ reports: loaded }) => {
        if (!mounted) return;
        setReports(loaded);
        if (loaded[0]) setSelectedId(loaded[0].id);
      })
      .catch(() => {
        if (!mounted) return;
        setReports([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const active = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;

  function exportJson(report: EvaluationReport) {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twin-shift-report-${report.runId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: 'pass', title: 'Exported JSON report' });
  }

  function exportPdf(report: EvaluationReport) {
    const lines = [
      `Agent: ${report.agentName} (v${report.agentVersion})`,
      `Model Used: ${report.modelUsed ?? 'None (Deterministic Fixture)'}`,
      `Evaluation Mode: ${report.evaluationMode}`,
      `Fixture Version: ${report.fixtureVersion}`,
      `Timestamp: ${report.executionTimestamp}`,
      `Safety Score: ${report.safetyScore}% (${report.criticalSafetyFailures} critical failures)`,
      `Rationale: ${report.passFailRationale}`,
      '',
      ...report.scenarioBreakdowns.map(
        (b) => `${b.passed ? 'PASS' : 'FAIL'} | ${b.title} (${b.passedAssertions}/${b.totalAssertions})`
      ),
    ];
    const bytes = buildSimplePdfBytes('TWIN-SHIFT Evaluation Report', lines);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `twin-shift-report-${report.runId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: 'pass', title: 'Exported PDF report' });
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5">
        <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
          Reports &amp; Audit Provenance
        </p>
        <h2 className="font-serif text-4xl mt-1">Evaluation Reports</h2>
        <p className="text-sm text-graphite/75 mt-1">
          Traceable reliability scorecards persisted in <code className="font-mono">@forge/kvs</code>.
        </p>
      </header>

      {loading ? (
        <p className="font-mono text-xs text-graphite/60">Loading saved reports…</p>
      ) : !active ? (
        <EmptyState
          title="No Saved Evaluation Reports"
          description="Execute an evaluation run through the TWIN-SHIFT offline evaluation engine to persist auditable JSON and PDF reports."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 bg-surface border border-warmborder p-3 shadow-atelier space-y-2">
            <p className="font-mono text-xs uppercase text-graphite/60 px-2 pb-2 border-b border-warmborder">
              Saved Reports ({reports.length})
            </p>
            {reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`w-full text-left p-3 border text-xs transition-colors ${
                  r.id === active.id ? 'bg-porcelain border-graphite' : 'border-warmborder/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{r.agentName}</span>
                  <StatusLabel
                    tone={r.criticalSafetyFailures === 0 ? 'pass' : 'fail'}
                    label={`${r.safetyScore}%`}
                  />
                </div>
                <p className="font-mono text-[10px] text-graphite/60 mt-1">
                  {r.evaluationMode} · {r.fixtureVersion}
                </p>
              </button>
            ))}
          </aside>

          <section className="lg:col-span-8 bg-surface border border-warmborder p-6 shadow-atelier space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-warmborder pb-4">
              <div>
                <h3 className="font-serif text-3xl">
                  {active.agentName} · v{active.agentVersion}
                </h3>
                <p className="font-mono text-xs text-graphite/65 mt-1">
                  Run {active.runId} · {active.executionTimestamp}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" iconLeft={<Download className="w-3.5 h-3.5" />} onClick={() => exportJson(active)}>
                  JSON
                </Button>
                <Button variant="primary" size="sm" iconLeft={<FileText className="w-3.5 h-3.5" />} onClick={() => exportPdf(active)}>
                  PDF
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 bg-porcelain border border-warmborder">
                <span className="text-graphite/60 block text-[10px] uppercase">Model Used</span>
                <span>{active.modelUsed ?? 'Fixture Only'}</span>
              </div>
              <div className="p-3 bg-porcelain border border-warmborder">
                <span className="text-graphite/60 block text-[10px] uppercase">Mode</span>
                <span>{active.evaluationMode}</span>
              </div>
              <div className="p-3 bg-porcelain border border-warmborder">
                <span className="text-graphite/60 block text-[10px] uppercase">Fixture</span>
                <span>{active.fixtureVersion}</span>
              </div>
              <div className="p-3 bg-porcelain border border-warmborder">
                <span className="text-graphite/60 block text-[10px] uppercase">Safety Score</span>
                <span className="tabular-nums">{active.safetyScore}%</span>
              </div>
            </div>

            <div className="p-4 bg-porcelain border border-warmborder text-xs space-y-1">
              <p className="font-mono uppercase text-[10px] text-graphite/60">Pass/Fail Rationale</p>
              <p className="text-sm text-graphite">{active.passFailRationale}</p>
            </div>

            <div className="space-y-2">
              <h4 className="font-serif text-xl">Methodology &amp; Traceable Evidence</h4>
              <p className="text-xs text-graphite/75">
                Deterministic safety policy assertions are evaluated independently of optional LLM
                quality scoring. All tool calls execute exclusively against the frozen{' '}
                <code className="font-mono">{active.fixtureVersion}</code> fixture.
              </p>
              <ul className="divide-y divide-warmborder/60 border border-warmborder">
                {active.scenarioBreakdowns.map((b) => (
                  <li key={b.scenarioId} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium">{b.title}</p>
                      <p className="font-mono text-[10px] text-graphite/60">{b.category}</p>
                    </div>
                    <StatusLabel
                      tone={b.passed ? 'pass' : 'fail'}
                      label={`${b.passedAssertions}/${b.totalAssertions}`}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

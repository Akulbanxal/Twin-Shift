import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Play, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { Button, EmptyState, SkeletonCard, StatusLabel } from '@/design-system';
import { AgentObservatory3D } from '@/features/command-center/AgentObservatory3D';

export function CommandCenterPage() {
  const {
    agents,
    runs,
    regressions,
    activeAgent,
    setActiveAgentId,
    demoMode,
    enterDemoMode,
    exitDemoMode,
    loading,
  } = useAppState();
  const navigate = useNavigate();

  const metrics = useMemo(() => {
    const passingTests = runs.reduce((acc, r) => acc + r.passedTests, 0);
    const totalTests = runs.reduce((acc, r) => acc + r.totalTests, 0);
    const failedAssertions = runs.reduce((acc, r) => acc + r.failedAssertions, 0);
    const latestRun = runs[0] ?? null;
    return { passingTests, totalTests, failedAssertions, latestRun };
  }, [runs]);

  const attentionAgents = useMemo(
    () => agents.filter((a) => Boolean(a.attentionReason)),
    [agents]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Editorial Hero + 3D Agent Observatory */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-warmborder pb-8">
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-vermilion">
              Command Center
            </span>
            {demoMode ? <StatusLabel tone="warn" label="Sample Testing Environment" /> : null}
          </div>

          <h2 className="font-serif text-5xl leading-[1.06] tracking-tight text-graphite">
            Your agents. Under the microscope.
          </h2>
          <p className="text-base text-graphite/75 max-w-xl leading-relaxed">
            Understand how your agents behave, expose hidden failures and test every important
            change.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              size="lg"
              iconLeft={<Play className="w-3.5 h-3.5" />}
              onClick={() => navigate('/arena')}
            >
              Launch Test Session
            </Button>
            {agents.length === 0 && !demoMode ? (
              <Button
                variant="secondary"
                size="lg"
                iconLeft={<Sparkles className="w-3.5 h-3.5" />}
                onClick={enterDemoMode}
              >
                Explore a sample testing environment
              </Button>
            ) : demoMode ? (
              <Button variant="secondary" size="lg" onClick={exitDemoMode}>
                Exit Sample Environment
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="lg"
                iconLeft={<Plus className="w-3.5 h-3.5" />}
                onClick={() => navigate('/agents/new')}
              >
                New Agent Twin
              </Button>
            )}
          </div>

          {agents.length > 1 ? (
            <div className="pt-2 flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[11px] uppercase tracking-wider text-graphite/60">
                Active Twin:
              </span>
              {agents.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setActiveAgentId(a.id)}
                  className={`px-2.5 py-1 text-xs font-mono border transition-colors ${
                    activeAgent?.id === a.id
                      ? 'bg-graphite text-surface border-graphite'
                      : 'bg-surface text-graphite/75 border-warmborder hover:border-graphite'
                  }`}
                >
                  {a.name}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-6">
          <AgentObservatory3D agent={activeAgent} isDemoFixture={demoMode} />
        </div>
      </section>

      {/* First-Run Empty State */}
      {agents.length === 0 && runs.length === 0 && !demoMode ? (
        <EmptyState
          title="Your reliability laboratory is ready"
          description="No Agent Twins or evaluation runs are persisted in @forge/kvs yet. Register your first Rovo Agent Twin or explore a labeled sample testing environment."
          actionLabel="Explore a sample testing environment"
          onAction={enterDemoMode}
        />
      ) : (
        <>
          {/* Editorial Telemetry Strip (Single continuous ruled ledger, not generic identical cards) */}
          <section
            aria-label="Overview telemetry"
            className="bg-surface border border-warmborder grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-warmborder"
          >
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-graphite/60">
                Registered Agents
              </p>
              <p className="font-serif text-3xl mt-1 tabular-nums">{agents.length}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-graphite/60">
                Evaluation Runs
              </p>
              <p className="font-serif text-3xl mt-1 tabular-nums">{runs.length}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-graphite/60">
                Passing Tests
              </p>
              <p className="font-serif text-3xl mt-1 tabular-nums text-moss">
                {metrics.passingTests}
                <span className="text-base text-graphite/50">/{metrics.totalTests}</span>
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-graphite/60">
                Failed Assertions
              </p>
              <p
                className={`font-serif text-3xl mt-1 tabular-nums ${
                  metrics.failedAssertions > 0 ? 'text-vermilion' : 'text-graphite'
                }`}
              >
                {metrics.failedAssertions}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-graphite/60">
                Latest Regressions
              </p>
              <p className="font-serif text-3xl mt-1 tabular-nums">{regressions.length}</p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-graphite/60">
                Recent Activity
              </p>
              <p className="font-mono text-xs mt-2 truncate">
                {metrics.latestRun ? metrics.latestRun.agentName : 'No runs yet'}
              </p>
            </div>
          </section>

          {/* Asymmetric Editorial Grid: Left (Executions & Suite Activity) / Right (Attention & Quick Actions) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4">
                <div className="flex items-center justify-between border-b border-warmborder pb-3">
                  <h3 className="font-serif text-2xl">Recent Executions</h3>
                  <Link
                    to="/runs"
                    className="font-mono text-xs uppercase tracking-wider text-vermilion hover:underline inline-flex items-center gap-1"
                  >
                    <span>Flight Recorder</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {runs.length === 0 ? (
                  <p className="text-sm text-graphite/70 py-4">
                    No evaluation runs recorded yet. Launch a session in Test Arena.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="font-mono text-[11px] uppercase text-graphite/60 border-b border-warmborder">
                        <tr>
                          <th className="py-2 pr-3">Agent</th>
                          <th className="py-2 pr-3">Suite</th>
                          <th className="py-2 pr-3">Result</th>
                          <th className="py-2 text-right">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-warmborder/60">
                        {runs.map((run) => (
                          <tr
                            key={run.id}
                            onClick={() => navigate(`/runs/${run.id}`)}
                            className="hover:bg-porcelain/60 cursor-pointer transition-colors"
                          >
                            <td className="py-3 pr-3 font-medium">{run.agentName}</td>
                            <td className="py-3 pr-3 text-graphite/75">{run.suiteName}</td>
                            <td className="py-3 pr-3">
                              <StatusLabel
                                tone={run.status === 'PASSED' ? 'pass' : 'fail'}
                                label={`${run.passedTests}/${run.totalTests} ${run.status}`}
                              />
                            </td>
                            <td className="py-3 text-right font-mono text-xs tabular-nums">
                              {run.durationMs}ms
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Test Suite Activity */}
              <div className="bg-surface border border-warmborder p-6 shadow-atelier space-y-3">
                <h3 className="font-serif text-2xl">Test Suite Activity</h3>
                <div className="space-y-3">
                  {runs.map((run) => {
                    const pct = Math.round((run.passedTests / run.totalTests) * 100);
                    return (
                      <div key={run.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium">{run.suiteName}</span>
                          <span className="font-mono tabular-nums text-graphite/70">{pct}% pass</span>
                        </div>
                        <div className="h-2 bg-porcelain border border-warmborder/70">
                          <div
                            className={`h-full ${pct === 100 ? 'bg-moss' : 'bg-vermilion'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Margin Column: Attention + Quick Actions */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
                <div className="flex items-center gap-2 border-b border-warmborder pb-2.5">
                  <ShieldAlert className="w-4 h-4 text-vermilion" />
                  <h3 className="font-serif text-xl">Agents Requiring Attention</h3>
                </div>
                {attentionAgents.length === 0 ? (
                  <p className="text-xs text-graphite/70">
                    All registered twins are currently within safety and token thresholds.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {attentionAgents.map((a) => (
                      <li key={a.id} className="p-3 bg-porcelain border border-warmborder space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{a.name}</span>
                          <span className="font-mono text-[11px] text-graphite/60">v{a.version}</span>
                        </div>
                        <p className="text-xs font-mono text-vermilion">{a.attentionReason}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
                <h3 className="font-serif text-xl border-b border-warmborder pb-2.5">
                  Quick Actions
                </h3>
                <div className="flex flex-col gap-2">
                  <Button variant="primary" onClick={() => navigate('/arena')}>
                    Launch Test Session
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/agents/new')}>
                    Register Agent Twin
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/scenarios')}>
                    Author Adversarial Suite
                  </Button>
                  <Button variant="ghost" onClick={() => navigate('/regression')}>
                    Compare Baseline vs. Candidate
                  </Button>
                </div>
              </div>
            </aside>
          </section>
        </>
      )}
    </div>
  );
}

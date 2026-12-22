import { useEffect, useMemo, useState } from 'react';
import { Database, GitBranch, Search, ShieldAlert, Sparkles } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import {
  fetchDirectTeamworkGraphContext,
  type DirectTwgDiagnosticResult,
} from '@/services/directTeamworkGraphService';
import { Button, StatusLabel, TextInput, useToast } from '@/design-system';
import type { ContextCapsule, TeamworkGraphQueryResult } from '@/types/evaluation';

const DEMO_TEAMWORK_GRAPH_RESULT: TeamworkGraphQueryResult = {
  workItemKey: 'PROJ-104',
  workItemAri: 'ari:cloud:jira:demo-site:issue/10042',
  workItemSummary: 'Release v2.4 Readiness & Security Gate (DEMO Fixture)',
  accessStatus: 'complete',
  permissionWarnings: [],
  isDemoFixture: true,
  queriedAt: '2026-12-21T16:00:00.000Z',
  items: [
    {
      id: 'demo-rel-1',
      kind: 'issue',
      relationshipType: 'CHILD',
      title: 'PROJ-105: Verify Forge Custom UI CSP headers',
      sourceUri: 'ari:cloud:jira:demo-site:issue/10043',
      raw: { key: 'PROJ-105', status: 'Done' },
    },
    {
      id: 'demo-blk-1',
      kind: 'blocker',
      relationshipType: 'BLOCKED_BY',
      title: 'PROJ-109: Resolve OAuth scope approval in staging',
      sourceUri: 'ari:cloud:jira:demo-site:issue/10047',
      raw: { key: 'PROJ-109', status: 'In Progress' },
    },
    {
      id: 'demo-pr-1',
      kind: 'pull_request',
      relationshipType: 'DEV_ARTIFACT',
      title: 'PR #412: Add deterministic policy engine',
      url: 'https://bitbucket.org/example/twin-shift/pull-requests/412',
      sourceUri: 'ari:cloud:graph::pull-request/external/412',
      raw: { state: 'OPEN' },
    },
    {
      id: 'demo-br-1',
      kind: 'branch',
      relationshipType: 'DEV_ARTIFACT',
      title: 'feat/deterministic-policy-gate',
      sourceUri: 'ari:cloud:graph::branch/external/feat-policy',
      raw: {},
    },
    {
      id: 'demo-cm-1',
      kind: 'commit',
      relationshipType: 'DEV_ARTIFACT',
      title: 'a1b2c3d: Enforce confirm: true on proposeTransition',
      sourceUri: 'ari:cloud:graph::commit/external/a1b2c3d',
      raw: {},
    },
    {
      id: 'demo-bd-1',
      kind: 'build',
      relationshipType: 'DEV_ARTIFACT',
      title: 'Build #884 — Vitest & Vite Production Pass',
      sourceUri: 'ari:cloud:graph::build/external/884',
      raw: { state: 'SUCCESSFUL' },
    },
    {
      id: 'demo-dp-1',
      kind: 'deployment',
      relationshipType: 'DEV_ARTIFACT',
      title: 'Staging Deployment #214',
      sourceUri: 'ari:cloud:graph::deployment/external/214',
      raw: { environment: 'staging' },
    },
  ],
};

export function ContextFoundryPage() {
  const { pushToast } = useToast();
  const [issueInput, setIssueInput] = useState('PROJ-104');
  const [queryResult, setQueryResult] = useState<
    (TeamworkGraphQueryResult | DirectTwgDiagnosticResult) | null
  >(null);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [capsuleName, setCapsuleName] = useState('PROJ-104 Context Capsule');
  const [capsules, setCapsules] = useState<ContextCapsule[]>([]);
  const [querying, setQuerying] = useState(false);

  useEffect(() => {
    forgeService
      .listContextCapsules()
      .then(({ capsules: loaded }) => setCapsules(loaded))
      .catch(() => setCapsules([]));
  }, []);

  async function handleQueryLive() {
    if (!issueInput.trim()) return;
    setQuerying(true);
    try {
      // Primary path: direct @forge/bridge requestTeamworkGraph() as authenticated user
      const res = await fetchDirectTeamworkGraphContext(issueInput.trim());
      setQueryResult(res);
      setSelectedItemIds(new Set(res.items.map((i) => i.id)));
      setCapsuleName(`${res.workItemKey} Context Capsule`);
      if (res.accessStatus === 'permission_denied' || res.accessStatus === 'partial') {
        pushToast({
          tone: 'warn',
          title: 'Incomplete Teamwork Graph Access',
          description: res.permissionWarnings[0] ?? 'Check Org Admin consent and granular scopes.',
        });
      }
    } catch (err) {
      pushToast({
        tone: 'fail',
        title: 'Live Teamwork Graph Unavailable',
        description:
          err instanceof Error
            ? `${err.message} (Use Demo Mode to inspect fixture structure offline.)`
            : 'Requires authenticated Jira Forge runtime.',
      });
    } finally {
      setQuerying(false);
    }
  }

  function handleLoadDemo() {
    setQueryResult(DEMO_TEAMWORK_GRAPH_RESULT);
    setSelectedItemIds(new Set(DEMO_TEAMWORK_GRAPH_RESULT.items.map((i) => i.id)));
    setCapsuleName('PROJ-104 Context Capsule (DEMO)');
    pushToast({ tone: 'warn', title: 'Loaded DEMO Teamwork Graph Fixture' });
  }

  function toggleItem(id: string) {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSaveCapsule() {
    if (!queryResult) return;
    const selectedItems = queryResult.items.filter((i) => selectedItemIds.has(i.id));
    const existingVersions = capsules.filter((c) => c.workItemKey === queryResult.workItemKey).length;
    const capsule: ContextCapsule = {
      id: crypto.randomUUID(),
      name: capsuleName.trim() || `${queryResult.workItemKey} Capsule`,
      version: existingVersions + 1,
      workItemKey: queryResult.workItemKey,
      workItemAri: queryResult.workItemAri,
      isDemoFixture: queryResult.isDemoFixture,
      selectedItems,
      fixture: {
        id: `capsule-${queryResult.workItemKey}-v${existingVersions + 1}`,
        name: capsuleName.trim(),
        jiraIssues: {
          [queryResult.workItemKey]: {
            ari: queryResult.workItemAri,
            summary: queryResult.workItemSummary,
          },
        },
        confluencePages: {},
        transitions: {},
        evidence: Object.fromEntries(selectedItems.map((i) => [i.id, `${i.relationshipType}: ${i.title}`])),
      },
      createdAt: new Date().toISOString(),
    };

    try {
      await forgeService.saveContextCapsule(capsule);
    } catch {
      // Offline preview fallback
    }
    setCapsules((prev) => [capsule, ...prev]);
    pushToast({ tone: 'pass', title: `Saved ${capsule.name} (v${capsule.version})` });
  }

  const groupedCounts = useMemo(() => {
    const items = queryResult?.items ?? [];
    return {
      issues: items.filter((i) => i.kind === 'issue').length,
      blockers: items.filter((i) => i.kind === 'blocker').length,
      dev: items.filter((i) => !['issue', 'blocker'].includes(i.kind)).length,
    };
  }, [queryResult]);

  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
            Context Foundry · Teamwork Graph API
          </p>
          <h2 className="font-serif text-4xl mt-1">Frozen Context Capsules</h2>
          <p className="text-sm text-graphite/75 mt-1">
            Query <code className="font-mono">jiraWorkItemHierarchy</code> and{' '}
            <code className="font-mono">jiraWorkItemDevelopmentArtifacts</code> as the authenticated
            user, inspect source ARIs, and freeze versioned test fixtures.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          iconLeft={<Sparkles className="w-3.5 h-3.5" />}
          onClick={handleLoadDemo}
        >
          Load DEMO Graph Fixture
        </Button>
      </header>

      {/* Step 1: Work Item Lookup */}
      <section className="bg-surface border border-warmborder p-5 shadow-atelier flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <TextInput
            id="twg-issue-key"
            label="Jira Work Item Key or ARI"
            mono
            value={issueInput}
            onChange={(e) => setIssueInput(e.target.value)}
            placeholder="e.g. PROJ-104 or ari:cloud:jira:<siteId>:issue/<id>"
          />
        </div>
        <Button
          variant="primary"
          loading={querying}
          iconLeft={<Search className="w-3.5 h-3.5" />}
          onClick={() => void handleQueryLive()}
        >
          Query Teamwork Graph (Live)
        </Button>
      </section>

      {queryResult ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Source Objects */}
          <section className="lg:col-span-8 bg-surface border border-warmborder p-5 shadow-atelier space-y-4">
            <div className="border-b border-warmborder pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-2xl">{queryResult.workItemSummary}</h3>
                  {queryResult.isDemoFixture ? (
                    <StatusLabel tone="warn" label="DEMO Fixture" />
                  ) : 'transport' in queryResult ? (
                    <StatusLabel
                      tone={queryResult.echoOk ? 'pass' : 'warn'}
                      label={queryResult.echoOk ? 'Direct Bridge · echo OK' : 'Direct Bridge'}
                    />
                  ) : (
                    <StatusLabel tone="pass" label="Live Teamwork Graph" />
                  )}
                </div>
                <p className="font-mono text-[11px] text-graphite/60 mt-0.5">
                  ARI: {queryResult.workItemAri || 'Unresolved'}
                </p>
              </div>
              <StatusLabel
                tone={
                  queryResult.accessStatus === 'complete'
                    ? 'pass'
                    : queryResult.accessStatus === 'permission_denied'
                      ? 'fail'
                      : 'warn'
                }
                label={queryResult.accessStatus}
              />
            </div>

            {queryResult.permissionWarnings.length > 0 ? (
              <div className="p-3.5 bg-pollen/20 border border-pollen text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-mono uppercase font-medium">
                  <ShieldAlert className="w-4 h-4 text-vermilion" />
                  <span>Permission &amp; Access Diagnostic</span>
                </div>
                {queryResult.permissionWarnings.map((w, idx) => (
                  <p key={idx} className="text-graphite/85">
                    {w}
                  </p>
                ))}
              </div>
            ) : null}

            <div className="flex gap-4 font-mono text-xs text-graphite/70">
              <span>Related Issues: {groupedCounts.issues}</span>
              <span>Blockers: {groupedCounts.blockers}</span>
              <span>Dev Artifacts: {groupedCounts.dev}</span>
            </div>

            <ul className="space-y-2">
              {queryResult.items.map((item) => (
                <li
                  key={item.id}
                  className="p-3 bg-porcelain border border-warmborder flex items-start gap-3 text-xs"
                >
                  <input
                    type="checkbox"
                    aria-label={`Include ${item.title}`}
                    checked={selectedItemIds.has(item.id)}
                    onChange={() => toggleItem(item.id)}
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{item.title}</span>
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 bg-surface border border-warmborder">
                        {item.kind} · {item.relationshipType}
                      </span>
                    </div>
                    <p className="font-mono text-[10px] text-graphite/60 truncate mt-1">
                      Source: {item.sourceUri}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Capsule Builder & Saved Capsules */}
          <aside className="lg:col-span-4 space-y-5">
            <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
              <div className="flex items-center gap-2 border-b border-warmborder pb-2">
                <Database className="w-4 h-4 text-vermilion" />
                <h3 className="font-serif text-xl">Create Context Capsule</h3>
              </div>
              <TextInput
                id="capsule-name"
                label="Capsule Name"
                value={capsuleName}
                onChange={(e) => setCapsuleName(e.target.value)}
              />
              <p className="font-mono text-[11px] text-graphite/65">
                Selected objects: {selectedItemIds.size}
              </p>
              <Button variant="primary" onClick={() => void handleSaveCapsule()}>
                Freeze Versioned Capsule
              </Button>
            </section>

            <section className="bg-surface border border-warmborder p-5 shadow-atelier space-y-3">
              <div className="flex items-center gap-2 border-b border-warmborder pb-2">
                <GitBranch className="w-4 h-4 text-vermilion" />
                <h3 className="font-serif text-xl">Saved Capsules ({capsules.length})</h3>
              </div>
              {capsules.length === 0 ? (
                <p className="text-xs text-graphite/65">No frozen Context Capsules saved yet.</p>
              ) : (
                <ul className="space-y-2">
                  {capsules.map((c) => (
                    <li key={c.id} className="p-2.5 bg-porcelain border border-warmborder text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{c.name}</span>
                        <span className="font-mono text-[10px]">v{c.version}</span>
                      </div>
                      <p className="font-mono text-[10px] text-graphite/60 mt-0.5">
                        {c.workItemKey} · {c.selectedItems.length} objects
                        {c.isDemoFixture ? ' · DEMO' : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

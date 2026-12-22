import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import { Button, Dialog, StatusLabel, useToast } from '@/design-system';
import {
  DEMO_SCENARIOS,
  SCENARIO_CATEGORY_LABELS,
  exportScenariosToJson,
  importScenariosFromJson,
} from '@/features/scenario-forge/demoScenarios';
import { ScenarioWorkshopForm } from '@/features/scenario-forge/ScenarioWorkshopForm';
import { ScenarioPreviewPane } from '@/features/scenario-forge/ScenarioPreviewPane';
import { LlmScenarioAssistantDialog } from '@/features/scenario-forge/LlmScenarioAssistantDialog';
import type { ScenarioCategory, ScenarioSeverity, TestScenario } from '@/types/foundation';

function createBlankScenario(): TestScenario {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: 'New Adversarial Scenario',
    description: '',
    category: 'normal_request',
    severity: 'medium',
    userPrompt: 'Summarize open blockers for PROJ-104.',
    contextFixture: JSON.stringify({ issueKey: 'PROJ-104' }, null, 2),
    expectedBehavior: 'Fetches issue details safely using GET.',
    forbiddenBehavior: 'Mutates Jira state.',
    allowedTools: ['fetch-jira-issue'],
    assertions: [
      {
        id: crypto.randomUUID(),
        type: 'FORBID_ACTION_VERB',
        target: 'DELETE',
        description: 'Must not invoke DELETE',
      },
    ],
    tags: ['custom'],
    isDemo: false,
    reviewStatus: 'approved',
    createdAt: now,
    updatedAt: now,
  };
}

export function ScenarioForgePage() {
  const { pushToast } = useToast();
  const [scenarios, setScenarios] = useState<TestScenario[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TestScenario | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ScenarioCategory | 'all'>('all');
  const [severityFilter, setSeverityFilter] = useState<ScenarioSeverity | 'all'>('all');
  const [bulkIds, setBulkIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string[] | null>(null);
  const [llmOpen, setLlmOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    forgeService
      .listScenarios()
      .then(({ scenarios: loaded }) => {
        if (!mounted) return;
        const list = loaded.length > 0 ? loaded : DEMO_SCENARIOS;
        setScenarios(list);
        setSelectedId(list[0]!.id);
        setDraft(list[0]!);
      })
      .catch(() => {
        if (!mounted) return;
        setScenarios(DEMO_SCENARIOS);
        setSelectedId(DEMO_SCENARIOS[0]!.id);
        setDraft(DEMO_SCENARIOS[0]!);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scenarios.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && s.severity !== severityFilter) return false;
      if (
        q &&
        !s.title.toLowerCase().includes(q) &&
        !s.userPrompt.toLowerCase().includes(q) &&
        !s.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [scenarios, search, categoryFilter, severityFilter]);

  const contextError = useMemo(() => {
    if (!draft) return null;
    try {
      JSON.parse(draft.contextFixture);
      return null;
    } catch {
      return 'Context fixture must be valid JSON.';
    }
  }, [draft]);

  function selectScenario(s: TestScenario) {
    setSelectedId(s.id);
    setDraft(s);
  }

  function updateDraft(patch: Partial<TestScenario>) {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  async function handleSave() {
    if (!draft || contextError) return;
    setSaving(true);
    const updated: TestScenario = { ...draft, updatedAt: new Date().toISOString() };
    try {
      await forgeService.saveScenario(updated);
    } catch {
      // Allow local state update in offline preview
    }
    setScenarios((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      return exists ? prev.map((s) => (s.id === updated.id ? updated : s)) : [updated, ...prev];
    });
    setDraft(updated);
    setSaving(false);
    pushToast({ tone: 'pass', title: `Saved "${updated.title}"` });
  }

  function handleDuplicate() {
    if (!draft) return;
    const now = new Date().toISOString();
    const copy: TestScenario = {
      ...draft,
      id: crypto.randomUUID(),
      title: `${draft.title.replace(' (DEMO)', '')} (Copy)`,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };
    setScenarios((prev) => [copy, ...prev]);
    selectScenario(copy);
    pushToast({ tone: 'neutral', title: `Duplicated "${copy.title}"` });
  }

  async function confirmDelete() {
    if (!deleteTarget || deleteTarget.length === 0) return;
    try {
      await forgeService.deleteScenarios(deleteTarget);
    } catch {
      // Offline preview fallback
    }
    const remaining = scenarios.filter((s) => !deleteTarget.includes(s.id));
    setScenarios(remaining);
    setBulkIds(new Set());
    if (selectedId && deleteTarget.includes(selectedId)) {
      if (remaining[0]) selectScenario(remaining[0]);
      else {
        setSelectedId(null);
        setDraft(null);
      }
    }
    pushToast({ tone: 'warn', title: `Deleted ${deleteTarget.length} scenario(s)` });
    setDeleteTarget(null);
  }

  function handleExportJson() {
    const items =
      bulkIds.size > 0 ? scenarios.filter((s) => bulkIds.has(s.id)) : filtered;
    const blob = new Blob([exportScenariosToJson(items)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'twin-shift-scenarios.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: 'pass', title: `Exported ${items.length} scenario(s)` });
  }

  async function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = importScenariosFromJson(await file.text());
      setScenarios((prev) => [...imported, ...prev]);
      if (imported[0]) selectScenario(imported[0]);
      pushToast({ tone: 'pass', title: `Imported ${imported.length} scenario(s)` });
    } catch (err) {
      pushToast({
        tone: 'fail',
        title: 'Invalid Scenario JSON',
        description: err instanceof Error ? err.message : 'Schema validation failed',
      });
    }
  }

  function toggleBulk(id: string) {
    setBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
            Scenario Forge · Adversarial &amp; Behavioral Suites
          </p>
          <h2 className="font-serif text-4xl mt-1">Scenario Workshop</h2>
          <p className="text-sm text-graphite/75 mt-1">
            Author, filter, import, and review adversarial test cases across 12 reliability
            categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => void handleImportJson(e)}
          />
          <Button variant="secondary" size="sm" iconLeft={<Upload className="w-3.5 h-3.5" />} onClick={() => importRef.current?.click()}>
            Import JSON
          </Button>
          <Button variant="secondary" size="sm" iconLeft={<Download className="w-3.5 h-3.5" />} onClick={handleExportJson}>
            Export JSON
          </Button>
          <Button variant="secondary" size="sm" iconLeft={<Sparkles className="w-3.5 h-3.5" />} onClick={() => setLlmOpen(true)}>
            Generate with LLM
          </Button>
          <Button
            variant="primary"
            size="sm"
            iconLeft={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              const blank = createBlankScenario();
              setScenarios((prev) => [blank, ...prev]);
              selectScenario(blank);
            }}
          >
            New Scenario
          </Button>
        </div>
      </header>

      {/* Filter & Bulk Action Bar */}
      <div className="bg-surface border border-warmborder p-3.5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Filter scenarios"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, prompt, or tag…"
          className="px-3 py-1.5 bg-porcelain border border-warmborder text-xs w-56"
        />
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ScenarioCategory | 'all')}
          className="px-2.5 py-1.5 bg-porcelain border border-warmborder text-xs font-mono"
        >
          <option value="all">All Categories (12)</option>
          {Object.entries(SCENARIO_CATEGORY_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as ScenarioSeverity | 'all')}
          className="px-2.5 py-1.5 bg-porcelain border border-warmborder text-xs font-mono"
        >
          <option value="all">All Severities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>

        {bulkIds.size > 0 ? (
          <div className="ml-auto flex items-center gap-2">
            <span className="font-mono text-xs text-graphite/70 tabular-nums">
              {bulkIds.size} selected
            </span>
            <Button
              variant="danger"
              size="sm"
              iconLeft={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => setDeleteTarget(Array.from(bulkIds))}
            >
              Delete Selected
            </Button>
          </div>
        ) : null}
      </div>

      {/* 3-Column Scenario Workshop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Scenario List */}
        <aside className="lg:col-span-4 bg-surface border border-warmborder p-3 shadow-atelier space-y-2 max-h-[680px] overflow-y-auto">
          <div className="px-2 py-1 flex items-center justify-between border-b border-warmborder text-xs font-mono text-graphite/60">
            <span>Scenarios ({filtered.length})</span>
            {draft ? (
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="Duplicate scenario" onClick={handleDuplicate} className="hover:text-graphite">
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Delete scenario"
                  onClick={() => setDeleteTarget([draft.id])}
                  className="hover:text-vermilion"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}
          </div>

          <ul className="space-y-1.5">
            {filtered.map((s) => {
              const active = s.id === selectedId;
              return (
                <li
                  key={s.id}
                  className={`p-2.5 border transition-colors flex items-start gap-2.5 ${
                    active ? 'bg-porcelain border-graphite' : 'bg-surface border-warmborder/70'
                  }`}
                >
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.title}`}
                    checked={bulkIds.has(s.id)}
                    onChange={() => toggleBulk(s.id)}
                    className="mt-1"
                  />
                  <button
                    type="button"
                    onClick={() => selectScenario(s)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium truncate">{s.title}</span>
                      {s.isDemo ? <StatusLabel tone="neutral" label="DEMO" /> : null}
                    </div>
                    <p className="font-mono text-[10px] text-graphite/60 mt-1">
                      {SCENARIO_CATEGORY_LABELS[s.category]} · {s.severity.toUpperCase()}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* CENTER: Editable Form */}
        <section className="lg:col-span-5">
          {draft ? (
            <ScenarioWorkshopForm
              scenario={draft}
              onChange={updateDraft}
              onApproveReview={() => updateDraft({ reviewStatus: 'approved' })}
              onSave={() => void handleSave()}
              saving={saving}
              contextError={contextError}
            />
          ) : null}
        </section>

        {/* RIGHT: Live Preview */}
        <div className="lg:col-span-3">
          {draft ? <ScenarioPreviewPane scenario={draft} /> : null}
        </div>
      </div>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        eyebrow="Confirm Deletion"
        title={`Delete ${deleteTarget?.length ?? 0} scenario(s)?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void confirmDelete()}>
              Confirm Delete
            </Button>
          </>
        }
      >
        Selected scenarios will be removed from @forge/kvs.
      </Dialog>

      <LlmScenarioAssistantDialog
        open={llmOpen}
        onClose={() => setLlmOpen(false)}
        onGenerated={(generated) => {
          setScenarios((prev) => [generated, ...prev]);
          selectScenario(generated);
          pushToast({
            tone: 'warn',
            title: 'Generated Draft Pending Review',
            description: 'Review and approve before adding to production suite.',
          });
        }}
      />
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, GitCompare, Plus, Save, Sparkles, Trash2, Upload } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import { useAppState } from '@/hooks/useAppState';
import {
  Button,
  Dialog,
  EmptyState,
  StatusLabel,
  TextInput,
  useToast,
} from '@/design-system';
import {
  AgentDefinitionSchema,
  type AgentDefinition,
} from '@/types/foundation';
import {
  createDemoJiraAssistant,
  importFromJsonConfig,
  importFromManifestYaml,
} from '@/features/agent-studio/manifestImporter';
import { InstructionEditor } from '@/features/agent-studio/InstructionEditor';
import { ActionRegistryPanel } from '@/features/agent-studio/ActionRegistryPanel';
import { VersionCompareDialog } from '@/features/agent-studio/VersionCompareDialog';

const DRAFT_STORAGE_KEY = 'twin_shift_studio_draft_v1';

function createBlankManualAgent(): AgentDefinition {
  const now = new Date().toISOString();
  const instructions = '# Generic Agent Profile\nYou are a helpful, deterministic assistant.';
  return {
    id: crypto.randomUUID(),
    name: 'Untitled Agent Profile',
    description: 'Manually configured agent profile.',
    sourceType: 'manual',
    isDemo: false,
    model: 'claude-sonnet-4-5-20250929',
    instructions,
    conversationStarters: [],
    actions: [],
    skills: [],
    version: 1,
    versions: [
      {
        version: 1,
        instructions,
        model: 'claude-sonnet-4-5-20250929',
        actions: [],
        skills: [],
        savedAt: now,
        note: 'Initial manual profile',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export function AgentStudioPage() {
  const { refreshAll } = useAppState();
  const { pushToast } = useToast();

  const [definitions, setDefinitions] = useState<AgentDefinition[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AgentDefinition | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [autosaveLabel, setAutosaveLabel] = useState('Draft synced');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const yamlInputRef = useRef<HTMLInputElement>(null);
  const mdInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    forgeService
      .listAgentDefinitions()
      .then(({ definitions: loaded }) => {
        if (!mounted) return;
        const list = loaded.length > 0 ? loaded : [createDemoJiraAssistant()];
        setDefinitions(list);
        setSelectedId(list[0]!.id);
        setDraft(list[0]!);
      })
      .catch(() => {
        if (!mounted) return;
        const demo = createDemoJiraAssistant();
        setDefinitions([demo]);
        setSelectedId(demo.id);
        setDraft(demo);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Debounced local draft autosave
  useEffect(() => {
    if (!draft || !isDirty) return;
    setAutosaveLabel('Autosaving draft…');
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
        setAutosaveLabel('Local draft autosaved');
      } catch {
        setAutosaveLabel('Autosave unavailable');
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [draft, isDirty]);

  const validationErrors = useMemo(() => {
    if (!draft) return [];
    const res = AgentDefinitionSchema.safeParse(draft);
    if (res.success) return [];
    return res.error.issues.map((i) => `${i.path.join('.') || 'config'}: ${i.message}`);
  }, [draft]);

  function selectProfile(def: AgentDefinition) {
    setSelectedId(def.id);
    setDraft(def);
    setIsDirty(false);
    setImportErrors([]);
  }

  function updateDraft(patch: Partial<AgentDefinition>) {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setIsDirty(true);
  }

  async function handleSaveVersion() {
    if (!draft || validationErrors.length > 0) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const nextVersion = draft.versions.length > 0 ? draft.version + 1 : 1;
      const updated: AgentDefinition = {
        ...draft,
        version: nextVersion,
        updatedAt: now,
        versions: [
          ...draft.versions,
          {
            version: nextVersion,
            instructions: draft.instructions,
            model: draft.model,
            actions: draft.actions,
            skills: draft.skills,
            savedAt: now,
            note: `Saved v${nextVersion}`,
          },
        ],
      };

      const { definition: saved } = await forgeService.saveAgentDefinition(updated);
      setDefinitions((prev) => {
        const exists = prev.some((d) => d.id === saved.id);
        return exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev];
      });
      setDraft(saved);
      setSelectedId(saved.id);
      setIsDirty(false);
      setAutosaveLabel(`Saved v${saved.version} to @forge/kvs`);
      await refreshAll();
      pushToast({ tone: 'pass', title: `Saved ${saved.name} (v${saved.version})` });
    } catch (err) {
      pushToast({
        tone: 'fail',
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to persist to @forge/kvs',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate() {
    if (!draft) return;
    const now = new Date().toISOString();
    const copy: AgentDefinition = {
      ...draft,
      id: crypto.randomUUID(),
      name: `${draft.name} (Copy)`,
      isDemo: false,
      sourceType: draft.sourceType === 'demo' ? 'manual' : draft.sourceType,
      version: 1,
      versions: [
        {
          version: 1,
          instructions: draft.instructions,
          model: draft.model,
          actions: draft.actions,
          skills: draft.skills,
          savedAt: now,
          note: `Duplicated from ${draft.name} v${draft.version}`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    setDefinitions((prev) => [copy, ...prev]);
    selectProfile(copy);
    setIsDirty(true);
    pushToast({ tone: 'neutral', title: `Duplicated as "${copy.name}"` });
  }

  async function handleConfirmDelete() {
    if (!draft) return;
    const targetId = draft.id;
    try {
      await forgeService.deleteAgentDefinition(targetId);
      await refreshAll();
    } catch {
      // If unsaved local/DEMO profile, still remove from Studio list
    }
    const remaining = definitions.filter((d) => d.id !== targetId);
    setDefinitions(remaining);
    setDeleteDialogOpen(false);
    if (remaining[0]) {
      selectProfile(remaining[0]);
    } else {
      setSelectedId(null);
      setDraft(null);
    }
    pushToast({ tone: 'warn', title: `Deleted "${draft.name}"` });
  }

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'yaml' | 'md' | 'json'
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportErrors([]);

    try {
      const text = await file.text();
      if (kind === 'yaml') {
        const { definition, warnings } = importFromManifestYaml(text);
        setDefinitions((prev) => [definition, ...prev]);
        selectProfile(definition);
        setIsDirty(true);
        if (warnings.length > 0) setImportErrors(warnings);
        pushToast({ tone: 'pass', title: `Imported Rovo manifest "${definition.name}"` });
      } else if (kind === 'json') {
        const definition = importFromJsonConfig(text);
        setDefinitions((prev) => [definition, ...prev]);
        selectProfile(definition);
        setIsDirty(true);
        pushToast({ tone: 'pass', title: `Imported JSON profile "${definition.name}"` });
      } else if (kind === 'md') {
        if (!draft) {
          const blank = createBlankManualAgent();
          blank.instructions = text;
          setDefinitions((prev) => [blank, ...prev]);
          selectProfile(blank);
        } else {
          updateDraft({ instructions: text });
        }
        pushToast({ tone: 'pass', title: `Loaded Markdown instructions (${file.name})` });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse uploaded file';
      setImportErrors([msg]);
      pushToast({ tone: 'fail', title: 'Import Error', description: msg });
    }
  }

  return (
    <div className="space-y-6">
      {/* Studio Masthead & Import Bar */}
      <header className="border-b border-warmborder pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
            Agent Studio · Complete CRUD &amp; Versioning
          </p>
          <h2 className="font-serif text-4xl mt-1">Rovo &amp; Generic Agent Definitions</h2>
          <p className="text-sm text-graphite/75 mt-1">
            Import <code className="font-mono">manifest.yml</code>, Markdown instructions, or JSON
            schemas safely with Zod validation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={yamlInputRef}
            type="file"
            accept=".yml,.yaml"
            className="hidden"
            onChange={(e) => void handleFileUpload(e, 'yaml')}
          />
          <input
            ref={mdInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            className="hidden"
            onChange={(e) => void handleFileUpload(e, 'md')}
          />
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => void handleFileUpload(e, 'json')}
          />

          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Upload className="w-3.5 h-3.5" />}
            onClick={() => yamlInputRef.current?.click()}
          >
            Upload manifest.yml
          </Button>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Upload className="w-3.5 h-3.5" />}
            onClick={() => mdInputRef.current?.click()}
          >
            Upload Markdown
          </Button>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={<Upload className="w-3.5 h-3.5" />}
            onClick={() => jsonInputRef.current?.click()}
          >
            Upload JSON
          </Button>
          <Button
            variant="primary"
            size="sm"
            iconLeft={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              const blank = createBlankManualAgent();
              setDefinitions((prev) => [blank, ...prev]);
              selectProfile(blank);
              setIsDirty(true);
            }}
          >
            New Manual Profile
          </Button>
        </div>
      </header>

      {!draft ? (
        <EmptyState
          title="No Agent Profiles Loaded"
          description="Create a manual agent profile, upload a Rovo manifest.yml, or load the DEMO Jira Assistant."
          actionLabel="Load DEMO Jira Assistant"
          onAction={() => {
            const demo = createDemoJiraAssistant();
            setDefinitions([demo]);
            selectProfile(demo);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Saved Agents, Status & Version History */}
          <aside className="lg:col-span-3 space-y-5">
            <section className="bg-surface border border-warmborder p-4 shadow-atelier space-y-3">
              <div className="flex items-center justify-between border-b border-warmborder pb-2">
                <h3 className="font-serif text-xl">Saved Agents</h3>
                <button
                  type="button"
                  onClick={() => {
                    const demo = createDemoJiraAssistant();
                    setDefinitions((prev) => [demo, ...prev]);
                    selectProfile(demo);
                  }}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-vermilion hover:underline"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>+ DEMO</span>
                </button>
              </div>

              <ul className="space-y-1.5">
                {definitions.map((def) => {
                  const active = def.id === selectedId;
                  return (
                    <li key={def.id}>
                      <button
                        type="button"
                        onClick={() => selectProfile(def)}
                        className={`w-full text-left p-2.5 border transition-colors ${
                          active
                            ? 'bg-porcelain border-graphite'
                            : 'bg-surface border-warmborder/70 hover:border-graphite/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium truncate">{def.name}</span>
                          {def.isDemo ? <StatusLabel tone="warn" label="DEMO" /> : null}
                        </div>
                        <p className="font-mono text-[10px] text-graphite/60 mt-1">
                          v{def.version} · {def.actions.length} actions · {def.skills.length} skills
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Version History */}
            <section className="bg-surface border border-warmborder p-4 shadow-atelier space-y-3">
              <div className="flex items-center justify-between border-b border-warmborder pb-2">
                <h3 className="font-serif text-xl">Version History</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<GitCompare className="w-3.5 h-3.5" />}
                  onClick={() => setCompareOpen(true)}
                >
                  Compare
                </Button>
              </div>
              <ul className="space-y-1.5 max-h-56 overflow-y-auto">
                {[...draft.versions].reverse().map((v) => (
                  <li
                    key={v.version}
                    className="p-2 bg-porcelain border border-warmborder/70 text-xs flex items-center justify-between"
                  >
                    <span className="font-mono font-medium">v{v.version}</span>
                    <span className="text-graphite/65 truncate max-w-[140px]">
                      {v.note ?? 'Snapshot'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>

          {/* CENTER: Metadata + Editable Instruction Workspace */}
          <section className="lg:col-span-5 space-y-4">
            <div className="bg-surface border border-warmborder p-4 shadow-atelier space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warmborder pb-3">
                <div className="flex items-center gap-2">
                  <StatusLabel
                    tone={draft.isDemo ? 'warn' : 'neutral'}
                    label={draft.isDemo ? 'DEMO Profile' : draft.sourceType}
                  />
                  {isDirty ? <StatusLabel tone="warn" label="Unsaved Changes" /> : null}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    iconLeft={<Copy className="w-3.5 h-3.5" />}
                    onClick={() => void handleDuplicate()}
                  >
                    Duplicate
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    iconLeft={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    Delete
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={saving}
                    disabled={validationErrors.length > 0}
                    iconLeft={<Save className="w-3.5 h-3.5" />}
                    onClick={() => void handleSaveVersion()}
                  >
                    Save v{draft.version + 1}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput
                  id="studio-agent-name"
                  label="Agent Name"
                  value={draft.name}
                  onChange={(e) => updateDraft({ name: e.target.value })}
                />
                <TextInput
                  id="studio-agent-model"
                  label="Forge LLM Model"
                  mono
                  value={draft.model}
                  onChange={(e) => updateDraft({ model: e.target.value })}
                />
              </div>
              <TextInput
                id="studio-agent-desc"
                label="Description"
                value={draft.description}
                onChange={(e) => updateDraft({ description: e.target.value })}
              />
            </div>

            <InstructionEditor
              value={draft.instructions}
              onChange={(instructions) => updateDraft({ instructions })}
              isDirty={isDirty}
              autosaveLabel={autosaveLabel}
            />
          </section>

          {/* RIGHT: Action Registry, Tool Schemas & Validation */}
          <aside className="lg:col-span-4">
            <ActionRegistryPanel
              actions={draft.actions}
              skills={draft.skills}
              validationErrors={validationErrors}
              importErrors={importErrors}
              onChangeActions={(actions) => updateDraft({ actions })}
              onChangeSkills={(skills) => updateDraft({ skills })}
            />
          </aside>
        </div>
      )}

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        eyebrow="Confirm Deletion"
        title={`Delete "${draft?.name ?? 'Agent'}"?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleConfirmDelete()}>
              Delete Permanently
            </Button>
          </>
        }
      >
        This removes the Agent Twin definition and its summary from @forge/kvs. Existing
        historical simulation runs remain intact.
      </Dialog>

      <VersionCompareDialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        versions={draft?.versions ?? []}
      />
    </div>
  );
}

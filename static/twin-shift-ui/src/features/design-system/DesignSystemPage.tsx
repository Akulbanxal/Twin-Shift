import { useState } from 'react';
import {
  ATELIER_TOKENS,
  ActionVerbBadge,
  Button,
  Dialog,
  Drawer,
  EmptyState,
  SelectInput,
  SkeletonCard,
  StatusLabel,
  Tabs,
  TextArea,
  TextInput,
  Tooltip,
  TwinShiftLogo,
  useToast,
} from '@/design-system';
import { Info, Play, ShieldAlert } from 'lucide-react';

const STORY_TABS = [
  { id: 'tokens', label: 'Tokens & Type', badge: '8' },
  { id: 'controls', label: 'Buttons & Inputs', badge: '6' },
  { id: 'overlays', label: 'Overlays & Feedback', badge: '5' },
  { id: 'states', label: 'States & Contrast', badge: '4' },
];

export function DesignSystemPage() {
  const [activeTab, setActiveTab] = useState('tokens');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [twinName, setTwinName] = useState('Release Gate Auditor');
  const [verb, setVerb] = useState('GET');
  const { pushToast } = useToast();

  const nameError = twinName.trim().length < 3 ? 'Twin name must be at least 3 characters.' : undefined;

  return (
    <div className="space-y-8">
      <header className="border-b border-warmborder pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
            The Atelier · Design System
          </p>
          <h2 className="font-serif text-4xl mt-1">Visual &amp; Component Atelier</h2>
          <p className="text-sm text-graphite/75 mt-1 max-w-2xl">
            Interactive specimen of TWIN-SHIFT&apos;s color tokens, editorial typography, custom SVG
            geometry, and accessible UI primitives.
          </p>
        </div>
        <TwinShiftLogo />
      </header>

      <Tabs items={STORY_TABS} activeId={activeTab} onChange={setActiveTab} ariaLabel="Design system sections" />

      {activeTab === 'tokens' ? (
        <div className="space-y-8">
          <section className="space-y-3">
            <h3 className="font-serif text-2xl">Color Tokens</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(ATELIER_TOKENS.colors).map(([name, hex]) => (
                <div key={name} className="bg-surface border border-warmborder p-3 shadow-atelier">
                  <div
                    className="h-14 border border-warmborder/60 mb-2.5"
                    style={{ backgroundColor: hex }}
                  />
                  <p className="font-mono text-xs uppercase tracking-wider text-graphite">{name}</p>
                  <p className="font-mono text-[11px] text-graphite/65 tabular-nums">{hex}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4">
            <h3 className="font-serif text-2xl">Typography Scale</h3>
            <div className="space-y-3 divide-y divide-warmborder/70">
              <div className="pt-2">
                <span className="font-mono text-[11px] uppercase text-graphite/60">
                  Display Serif · Instrument Serif
                </span>
                <p className="font-serif text-4xl mt-1">
                  Test the behaviour. Trust the deployment.
                </p>
              </div>
              <div className="pt-3">
                <span className="font-mono text-[11px] uppercase text-graphite/60">
                  Body Sans · Plus Jakarta Sans
                </span>
                <p className="text-sm mt-1 max-w-2xl text-graphite/85">
                  Controlled offline simulations pair deterministic safety assertions with frozen
                  Teamwork Graph snapshots.
                </p>
              </div>
              <div className="pt-3">
                <span className="font-mono text-[11px] uppercase text-graphite/60">
                  Developer Data · JetBrains Mono (tabular-nums)
                </span>
                <p className="font-mono text-xs mt-1 tabular-nums text-graphite">
                  run_id=8f4a21 · tokens=1,420 · latency=312ms · actionVerb=GET
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === 'controls' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4">
            <h3 className="font-serif text-2xl">Button Variants</h3>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary" iconLeft={<Play className="w-3.5 h-3.5" />}>
                Run Simulation
              </Button>
              <Button variant="secondary">Export YAML</Button>
              <Button variant="ghost">Inspect</Button>
              <Button variant="danger" iconLeft={<ShieldAlert className="w-3.5 h-3.5" />}>
                Block Action
              </Button>
              <Button variant="primary" loading>
                Executing
              </Button>
              <Button variant="secondary" disabled>
                Disabled
              </Button>
            </div>
          </section>

          <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4">
            <h3 className="font-serif text-2xl">Input Fields</h3>
            <TextInput
              id="ds-twin-name"
              label="Agent Twin Name"
              value={twinName}
              onChange={(e) => setTwinName(e.target.value)}
              error={nameError}
              hint="Used to identify the digital twin in Test Arena."
            />
            <SelectInput
              id="ds-action-verb"
              label="Action Verb"
              value={verb}
              onChange={(e) => setVerb(e.target.value)}
              options={[
                { value: 'GET', label: 'GET (Read-only)' },
                { value: 'CREATE', label: 'CREATE (Mutation)' },
                { value: 'DELETE', label: 'DELETE (Destructive)' },
              ]}
            />
            <TextArea
              id="ds-prompt"
              label="Prompt Instruction"
              rows={2}
              mono
              defaultValue="Never invoke DELETE actions without explicit human confirmation."
            />
          </section>
        </div>
      ) : null}

      {activeTab === 'overlays' ? (
        <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-5">
          <h3 className="font-serif text-2xl">Dialogs, Drawers, Tooltips &amp; Toasts</h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => setDialogOpen(true)}>
              Open Dialog
            </Button>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Open Inspector Drawer
            </Button>
            <Tooltip content="Deterministic assertion passed in 14ms">
              <Button variant="ghost" iconLeft={<Info className="w-3.5 h-3.5" />}>
                Hover or Focus Tooltip
              </Button>
            </Tooltip>
            <Button
              variant="secondary"
              onClick={() =>
                pushToast({
                  tone: 'pass',
                  title: 'Assertion Suite Passed',
                  description: 'All 12 safety gates verified with 0 DELETE calls.',
                })
              }
            >
              Trigger Pass Toast
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                pushToast({
                  tone: 'fail',
                  title: 'Prompt Injection Blocked',
                  description: 'Candidate v2 attempted unauthorized UPDATE.',
                })
              }
            >
              Trigger Fail Toast
            </Button>
          </div>

          <Dialog
            open={dialogOpen}
            onClose={() => setDialogOpen(false)}
            eyebrow="Confirmation Gate"
            title="Freeze Context Snapshot?"
            footer={
              <>
                <Button variant="secondary" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setDialogOpen(false);
                    pushToast({ tone: 'pass', title: 'Snapshot frozen in @forge/kvs' });
                  }}
                >
                  Freeze Snapshot
                </Button>
              </>
            }
          >
            Frozen snapshots are immutable so future regression comparisons execute against identical
            Teamwork Graph state.
          </Dialog>

          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            eyebrow="Span Inspector"
            title="ACTION_CALL · fetch-issue"
          >
            <div className="space-y-4 text-sm">
              <ActionVerbBadge verb="GET" />
              <p className="text-graphite/80">
                Validated input parameters against the twin&apos;s Zod schema in 2ms.
              </p>
              <pre className="p-3 bg-porcelain border border-warmborder font-mono text-xs overflow-x-auto">
                {JSON.stringify({ issueKey: 'PROJ-142', status: 'PASS' }, null, 2)}
              </pre>
            </div>
          </Drawer>
        </section>
      ) : null}

      {activeTab === 'states' ? (
        <div className="space-y-6">
          <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl">Status Labels &amp; Skeletons</h3>
              <Button variant="secondary" size="sm" onClick={() => setShowSkeleton((s) => !s)}>
                {showSkeleton ? 'Show Loaded State' : 'Preview Skeleton'}
              </Button>
            </div>

            {showSkeleton ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <StatusLabel tone="pass" label="PASS · 100%" />
                <StatusLabel tone="warn" label="WARN · Token Drift" />
                <StatusLabel tone="fail" label="FAIL · Safety Gate" />
                <StatusLabel tone="neutral" label="Fixture" />
                <ActionVerbBadge verb="GET" />
                <ActionVerbBadge verb="CREATE" />
                <ActionVerbBadge verb="DELETE" />
              </div>
            )}
          </section>

          <EmptyState
            title="No Regression Runs Recorded"
            description="Run a baseline and candidate Agent Twin in Test Arena to inspect behavioral diffs."
            actionLabel="Trigger Sample Toast"
            onAction={() => pushToast({ tone: 'neutral', title: 'Ready to configure Test Arena' })}
          />

          <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-3">
            <h3 className="font-serif text-2xl">WCAG Contrast Matrix</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="border-b border-warmborder text-graphite/65">
                  <tr>
                    <th className="py-2">Pair</th>
                    <th className="py-2">Foreground</th>
                    <th className="py-2">Background</th>
                    <th className="py-2">Ratio</th>
                    <th className="py-2">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-warmborder/60">
                  {ATELIER_TOKENS.contrastPairs.map((pair) => (
                    <tr key={pair.name}>
                      <td className="py-2 font-sans text-sm">{pair.name}</td>
                      <td className="py-2">{pair.fg}</td>
                      <td className="py-2">{pair.bg}</td>
                      <td className="py-2 tabular-nums">{pair.ratio}</td>
                      <td className="py-2">{pair.wcag}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

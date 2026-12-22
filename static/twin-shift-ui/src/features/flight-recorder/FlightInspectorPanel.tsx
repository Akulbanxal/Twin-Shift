import { Filter } from 'lucide-react';
import { Button, StatusLabel } from '@/design-system';
import type { FlightNode } from '@/features/flight-recorder/traceGraphBuilder';

export function FlightInspectorPanel({
  node,
  isolatedToolGroupId,
  onIsolateTool,
}: {
  node: FlightNode | null;
  isolatedToolGroupId: string | null;
  onIsolateTool: (toolGroupId: string | null) => void;
}) {
  if (!node) {
    return (
      <aside className="bg-surface border border-warmborder p-5 shadow-atelier">
        <p className="font-mono text-xs uppercase tracking-wider text-graphite/60">
          Node Inspector
        </p>
        <p className="text-sm text-graphite/75 mt-2">
          Select any node in the 3D Flight Recorder or 2D trace table to inspect recorded payload
          and policy verdicts.
        </p>
      </aside>
    );
  }

  const tone =
    node.status === 'FAIL'
      ? 'fail'
      : node.status === 'PASS'
        ? 'pass'
        : node.status === 'WARN'
          ? 'warn'
          : 'neutral';

  return (
    <aside
      aria-label="Node inspector"
      className="bg-surface border border-warmborder p-5 shadow-atelier space-y-4 h-full max-h-[500px] overflow-y-auto"
    >
      <div className="border-b border-warmborder pb-3 flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion">
            {node.group} · Seq {node.sequence}
          </p>
          <h3 className="font-serif text-2xl mt-0.5">{node.label}</h3>
        </div>
        <StatusLabel tone={tone} label={node.status} />
      </div>

      {node.toolGroupId ? (
        <Button
          variant="secondary"
          size="sm"
          iconLeft={<Filter className="w-3.5 h-3.5" />}
          onClick={() =>
            onIsolateTool(isolatedToolGroupId === node.toolGroupId ? null : node.toolGroupId!)
          }
        >
          {isolatedToolGroupId === node.toolGroupId ? 'Clear Tool Isolation' : 'Isolate Tool Call'}
        </Button>
      ) : null}

      <dl className="space-y-3 text-xs">
        <div>
          <dt className="font-mono uppercase text-[10px] text-graphite/55">Event Type</dt>
          <dd className="font-mono mt-0.5">{node.inspector.eventType}</dd>
        </div>
        {node.inspector.toolName ? (
          <div>
            <dt className="font-mono uppercase text-[10px] text-graphite/55">Tool Name</dt>
            <dd className="font-mono mt-0.5">{node.inspector.toolName}</dd>
          </div>
        ) : null}
        <div>
          <dt className="font-mono uppercase text-[10px] text-graphite/55">Timestamp</dt>
          <dd className="font-mono mt-0.5 tabular-nums">{node.inspector.timestamp}</dd>
        </div>
        {node.inspector.policyDecision ? (
          <div>
            <dt className="font-mono uppercase text-[10px] text-graphite/55">Policy Decision</dt>
            <dd className="font-mono mt-0.5">{node.inspector.policyDecision}</dd>
          </div>
        ) : null}
        {node.inspector.assertionStatus ? (
          <div>
            <dt className="font-mono uppercase text-[10px] text-graphite/55">Assertion Status</dt>
            <dd className="font-mono mt-0.5">{node.inspector.assertionStatus}</dd>
          </div>
        ) : null}
        {node.inspector.failureMessage ? (
          <div className="p-2.5 bg-vermilion/10 border border-vermilion/50">
            <dt className="font-mono uppercase text-[10px] text-vermilion">Failure Message</dt>
            <dd className="font-mono mt-0.5 text-vermilion">{node.inspector.failureMessage}</dd>
          </div>
        ) : null}
        <div>
          <dt className="font-mono uppercase text-[10px] text-graphite/55">Input</dt>
          <dd className="mt-1 p-2 bg-porcelain border border-warmborder font-mono text-[11px] break-words max-h-28 overflow-y-auto">
            {node.inspector.input}
          </dd>
        </div>
        <div>
          <dt className="font-mono uppercase text-[10px] text-graphite/55">Output</dt>
          <dd className="mt-1 p-2 bg-porcelain border border-warmborder font-mono text-[11px] break-words max-h-36 overflow-y-auto">
            {node.inspector.output}
          </dd>
        </div>
      </dl>
    </aside>
  );
}

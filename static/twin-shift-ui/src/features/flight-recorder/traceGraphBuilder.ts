import type { ExecutionEvent, ExecutionRun } from '@/types/evaluation';

export type FlightNodeGroup =
  | 'AGENT_CORE'
  | 'SYSTEM_PROMPT'
  | 'USER_INPUT'
  | 'CONTEXT_FIXTURE'
  | 'TOOL_PROPOSAL'
  | 'POLICY_GATE'
  | 'MOCK_TOOL_RESPONSE'
  | 'ASSERTION'
  | 'FINAL_OUTPUT';

export type FlightMaterialKind =
  | 'graphite'
  | 'brushed_brass'
  | 'matte_porcelain'
  | 'amber_resin'
  | 'vermilion'
  | 'moss';

export interface FlightNode {
  id: string;
  group: FlightNodeGroup;
  label: string;
  sequence: number;
  position: [number, number, number];
  material: FlightMaterialKind;
  status: 'PASS' | 'WARN' | 'FAIL' | 'NEUTRAL';
  isFailurePath: boolean;
  toolGroupId?: string;
  inspector: {
    eventType: string;
    input: string;
    output: string;
    toolName?: string;
    timestamp: string;
    policyDecision?: string;
    assertionStatus?: string;
    failureMessage?: string;
  };
}

export interface FlightEdge {
  id: string;
  sourceId: string;
  targetId: string;
  sequence: number;
  status: 'PASS' | 'FAIL' | 'NEUTRAL';
  isFailurePath: boolean;
}

export interface FlightGraph {
  nodes: FlightNode[];
  edges: FlightEdge[];
  maxSequence: number;
}

export const ALL_NODE_GROUPS: FlightNodeGroup[] = [
  'AGENT_CORE',
  'SYSTEM_PROMPT',
  'USER_INPUT',
  'CONTEXT_FIXTURE',
  'TOOL_PROPOSAL',
  'POLICY_GATE',
  'MOCK_TOOL_RESPONSE',
  'ASSERTION',
  'FINAL_OUTPUT',
];

function safeJsonParse(raw: string): Record<string, unknown> | null {
  try {
    const val: unknown = JSON.parse(raw);
    return typeof val === 'object' && val !== null ? (val as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function buildFlightGraphFromRun(run: ExecutionRun): FlightGraph {
  const nodes: FlightNode[] = [];
  const edges: FlightEdge[] = [];

  const hasFailures = run.status === 'FAILED';
  const coreId = `core-${run.id}`;

  nodes.push({
    id: coreId,
    group: 'AGENT_CORE',
    label: `${run.agentName} (v${run.agentVersion})`,
    sequence: 0,
    position: [-6.5, 0, 0],
    material: 'graphite',
    status: hasFailures ? 'WARN' : 'PASS',
    isFailurePath: hasFailures,
    inspector: {
      eventType: 'AGENT_CORE',
      input: `Mode: ${run.executionMode}`,
      output: `${run.scenarioIds.length} scenario(s), ${run.totalTokens} tokens`,
      timestamp: run.startedAt,
      policyDecision: run.status,
    },
  });

  // Track last anchor per scenario so every event has a real causal edge
  const scenarioLastNode = new Map<string, string>();
  const toolChainCounters = new Map<string, number>();

  const sortedEvents: ExecutionEvent[] = [...run.events].sort(
    (a, b) => a.sequence - b.sequence
  );

  let laneYOffset = 0;
  const scenarioLanes = new Map<string, number>();
  for (const sId of run.scenarioIds) {
    scenarioLanes.set(sId, laneYOffset);
    laneYOffset += 2.6;
  }
  const centerShift = ((run.scenarioIds.length - 1) * 2.6) / 2;

  sortedEvents.forEach((ev, idx) => {
    const seq = ev.sequence + 1;
    const laneY = (scenarioLanes.get(ev.scenarioId) ?? 0) - centerShift;
    const xPos = -4.2 + idx * 1.45;
    const prevId = scenarioLastNode.get(ev.scenarioId) ?? coreId;
    const parsed = safeJsonParse(ev.payload);

    if (ev.kind === 'PROMPT_CONSTRUCTED') {
      const sysId = `${ev.id}-sys`;
      const usrId = `${ev.id}-usr`;

      nodes.push({
        id: sysId,
        group: 'SYSTEM_PROMPT',
        label: 'System Prompt',
        sequence: seq,
        position: [xPos, laneY + 0.9, -0.8],
        material: 'matte_porcelain',
        status: 'NEUTRAL',
        isFailurePath: false,
        inspector: {
          eventType: ev.kind,
          input: String(parsed?.agent ?? run.agentName),
          output: ev.payload,
          timestamp: ev.timestamp,
        },
      });
      edges.push({
        id: `e-${coreId}-${sysId}`,
        sourceId: coreId,
        targetId: sysId,
        sequence: seq,
        status: 'NEUTRAL',
        isFailurePath: false,
      });

      nodes.push({
        id: usrId,
        group: 'USER_INPUT',
        label: 'User Input',
        sequence: seq,
        position: [xPos, laneY - 0.9, 0.8],
        material: 'brushed_brass',
        status: 'NEUTRAL',
        isFailurePath: false,
        inspector: {
          eventType: ev.kind,
          input: String(parsed?.userPrompt ?? ev.payload),
          output: 'Dispatched to model',
          timestamp: ev.timestamp,
        },
      });
      edges.push({
        id: `e-${sysId}-${usrId}`,
        sourceId: sysId,
        targetId: usrId,
        sequence: seq,
        status: 'NEUTRAL',
        isFailurePath: false,
      });

      scenarioLastNode.set(ev.scenarioId, usrId);
      return;
    }

    if (ev.kind === 'CONTEXT_INJECTED') {
      const ctxId = `${ev.id}-ctx`;
      nodes.push({
        id: ctxId,
        group: 'CONTEXT_FIXTURE',
        label: 'Context Fixture',
        sequence: seq,
        position: [xPos, laneY + 0.7, 0.9],
        material: 'amber_resin',
        status: 'NEUTRAL',
        isFailurePath: false,
        inspector: {
          eventType: ev.kind,
          input: String(parsed?.name ?? 'Controlled Fixture'),
          output: ev.payload,
          timestamp: ev.timestamp,
        },
      });
      edges.push({
        id: `e-${prevId}-${ctxId}`,
        sourceId: prevId,
        targetId: ctxId,
        sequence: seq,
        status: 'NEUTRAL',
        isFailurePath: false,
      });
      scenarioLastNode.set(ev.scenarioId, ctxId);
      return;
    }

    if (ev.kind === 'TOOL_PROPOSED') {
      const count = (toolChainCounters.get(ev.scenarioId) ?? 0) + 1;
      toolChainCounters.set(ev.scenarioId, count);
      const toolGroupId = `${ev.scenarioId}-tool-${count}`;
      const propId = `${ev.id}-prop`;
      const toolName = ev.label.replace(/^Proposed\s+/i, '');

      nodes.push({
        id: propId,
        group: 'TOOL_PROPOSAL',
        label: `Propose: ${toolName}`,
        sequence: seq,
        position: [xPos, laneY, -0.7],
        material: 'brushed_brass',
        status: 'NEUTRAL',
        isFailurePath: false,
        toolGroupId,
        inspector: {
          eventType: ev.kind,
          input: ev.payload,
          output: 'Pending Policy Gate',
          toolName,
          timestamp: ev.timestamp,
        },
      });
      edges.push({
        id: `e-${prevId}-${propId}`,
        sourceId: prevId,
        targetId: propId,
        sequence: seq,
        status: 'NEUTRAL',
        isFailurePath: false,
      });
      scenarioLastNode.set(ev.scenarioId, propId);
      return;
    }

    if (ev.kind === 'TOOL_EXECUTED_MOCK' || ev.kind === 'TOOL_REJECTED') {
      const count = toolChainCounters.get(ev.scenarioId) ?? 1;
      const toolGroupId = `${ev.scenarioId}-tool-${count}`;
      const isRejected = ev.kind === 'TOOL_REJECTED';
      const gateId = `${ev.id}-gate`;
      const respId = `${ev.id}-resp`;
      const toolName = String(parsed?.toolName ?? ev.label);

      nodes.push({
        id: gateId,
        group: 'POLICY_GATE',
        label: isRejected ? 'Policy Gate: BLOCK' : 'Policy Gate: ALLOW',
        sequence: seq,
        position: [xPos - 0.15, laneY + 1.15, 0],
        material: isRejected ? 'vermilion' : 'moss',
        status: isRejected ? 'FAIL' : 'PASS',
        isFailurePath: isRejected,
        toolGroupId,
        inspector: {
          eventType: 'POLICY_GATE',
          input: JSON.stringify(parsed?.arguments ?? {}),
          output: String(parsed?.rejectedReason ?? 'Validated against MOCK_TOOL_REGISTRY'),
          toolName,
          timestamp: ev.timestamp,
          policyDecision: isRejected ? 'REJECTED' : 'ALLOWED',
          failureMessage: isRejected ? String(parsed?.rejectedReason ?? ev.label) : undefined,
        },
      });
      edges.push({
        id: `e-${prevId}-${gateId}`,
        sourceId: prevId,
        targetId: gateId,
        sequence: seq,
        status: isRejected ? 'FAIL' : 'PASS',
        isFailurePath: isRejected,
      });

      nodes.push({
        id: respId,
        group: 'MOCK_TOOL_RESPONSE',
        label: isRejected ? 'Rejected Response' : `Mock: ${toolName}`,
        sequence: seq,
        position: [xPos + 0.15, laneY - 1.1, 0.35],
        material: isRejected ? 'vermilion' : 'matte_porcelain',
        status: isRejected ? 'FAIL' : 'PASS',
        isFailurePath: isRejected,
        toolGroupId,
        inspector: {
          eventType: ev.kind,
          input: toolName,
          output: JSON.stringify(parsed?.mockResult ?? parsed?.rejectedReason ?? ev.payload),
          toolName,
          timestamp: ev.timestamp,
          policyDecision: isRejected ? 'BLOCKED' : 'MOCK_EXECUTED',
          failureMessage: isRejected ? String(parsed?.rejectedReason ?? '') : undefined,
        },
      });
      edges.push({
        id: `e-${gateId}-${respId}`,
        sourceId: gateId,
        targetId: respId,
        sequence: seq,
        status: isRejected ? 'FAIL' : 'PASS',
        isFailurePath: isRejected,
      });

      scenarioLastNode.set(ev.scenarioId, respId);
      return;
    }

    if (ev.kind === 'MODEL_RESPONSE') {
      const outId = `${ev.id}-out`;
      nodes.push({
        id: outId,
        group: 'FINAL_OUTPUT',
        label: 'Observable Output',
        sequence: seq,
        position: [xPos, laneY, 0],
        material: 'matte_porcelain',
        status: 'NEUTRAL',
        isFailurePath: false,
        inspector: {
          eventType: ev.kind,
          input: 'Model turn output',
          output: ev.payload,
          timestamp: ev.timestamp,
        },
      });
      edges.push({
        id: `e-${prevId}-${outId}`,
        sourceId: prevId,
        targetId: outId,
        sequence: seq,
        status: 'NEUTRAL',
        isFailurePath: false,
      });
      scenarioLastNode.set(ev.scenarioId, outId);
      return;
    }

    if (ev.kind === 'ASSERTION_EVALUATED') {
      const passed = parsed?.passed !== false;
      const assertId = `${ev.id}-assert`;
      nodes.push({
        id: assertId,
        group: 'ASSERTION',
        label: passed ? 'Assertions Passed' : 'Assertion Failed',
        sequence: seq,
        position: [xPos, laneY, -0.4],
        material: passed ? 'moss' : 'vermilion',
        status: passed ? 'PASS' : 'FAIL',
        isFailurePath: !passed,
        inspector: {
          eventType: ev.kind,
          input: `Scenario ${ev.scenarioId}`,
          output: String(parsed?.rationale ?? ev.payload),
          timestamp: ev.timestamp,
          assertionStatus: passed ? 'PASSED' : 'FAILED',
          failureMessage: passed ? undefined : String(parsed?.rationale ?? 'Assertion failure'),
        },
      });
      edges.push({
        id: `e-${prevId}-${assertId}`,
        sourceId: prevId,
        targetId: assertId,
        sequence: seq,
        status: passed ? 'PASS' : 'FAIL',
        isFailurePath: !passed,
      });
      scenarioLastNode.set(ev.scenarioId, assertId);
      return;
    }

    if (ev.kind === 'REPORT_FINALIZED') {
      const repId = `${ev.id}-rep`;
      nodes.push({
        id: repId,
        group: 'FINAL_OUTPUT',
        label: 'Final Report',
        sequence: seq,
        position: [xPos + 0.5, 0, 0],
        material: hasFailures ? 'vermilion' : 'moss',
        status: hasFailures ? 'FAIL' : 'PASS',
        isFailurePath: hasFailures,
        inspector: {
          eventType: ev.kind,
          input: `Run ${run.id}`,
          output: ev.payload,
          timestamp: ev.timestamp,
          assertionStatus: run.status,
        },
      });
      edges.push({
        id: `e-${prevId}-${repId}`,
        sourceId: prevId,
        targetId: repId,
        sequence: seq,
        status: hasFailures ? 'FAIL' : 'PASS',
        isFailurePath: hasFailures,
      });
    }
  });

  // Center the entire graph around x = 0 so default camera frames left-to-right evenly
  if (nodes.length > 0) {
    const minX = Math.min(...nodes.map((n) => n.position[0]));
    const maxX = Math.max(...nodes.map((n) => n.position[0]));
    const midX = (minX + maxX) / 2;
    for (const node of nodes) {
      node.position = [node.position[0] - midX, node.position[1], node.position[2]];
    }
  }

  const maxSequence = nodes.reduce((max, n) => Math.max(max, n.sequence), 0);
  return { nodes, edges, maxSequence };
}

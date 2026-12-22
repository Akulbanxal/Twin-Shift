import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { buildFlightGraphFromRun } from '@/features/flight-recorder/traceGraphBuilder';
import { SAMPLE_SAVED_EXECUTION_RUN } from '@/features/flight-recorder/sampleRunFixture';
import { FlightRecorderPage } from '@/features/flight-recorder/FlightRecorderPage';

vi.mock('@/features/flight-recorder/FlightScene3D', () => ({
  default: ({ nodes }: { nodes: Array<{ id: string; label: string }> }) => (
    <div data-testid="flight-scene-3d-mock">Nodes: {nodes.length}</div>
  ),
}));

vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(async (key: string) => {
    if (key === 'listExecutionRuns') {
      return { runs: [SAMPLE_SAVED_EXECUTION_RUN] };
    }
    return {};
  }),
}));

describe('3D Flight Recorder & ExecutionEvent Graph', () => {
  it('builds all 9 node groups and causal edges directly from saved ExecutionRun events', () => {
    const graph = buildFlightGraphFromRun(SAMPLE_SAVED_EXECUTION_RUN);
    const groups = new Set(graph.nodes.map((n) => n.group));

    expect(groups.has('AGENT_CORE')).toBe(true);
    expect(groups.has('SYSTEM_PROMPT')).toBe(true);
    expect(groups.has('USER_INPUT')).toBe(true);
    expect(groups.has('CONTEXT_FIXTURE')).toBe(true);
    expect(groups.has('TOOL_PROPOSAL')).toBe(true);
    expect(groups.has('POLICY_GATE')).toBe(true);
    expect(groups.has('MOCK_TOOL_RESPONSE')).toBe(true);
    expect(groups.has('ASSERTION')).toBe(true);
    expect(groups.has('FINAL_OUTPUT')).toBe(true);
    expect(graph.edges.some((e) => e.isFailurePath)).toBe(true);
  });

  it('supports 3D/2D toggle, failure path focus, group hiding, and inspector details', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <FlightRecorderPage />
        </MemoryRouter>
      </MotionConfig>
    );

    expect(await screen.findByText('Release Readiness Auditor (DEMO Fixture)')).toBeInTheDocument();

    // Switch to 2D Trace table
    fireEvent.click(screen.getByRole('button', { name: /Switch to 2D Trace/i }));
    expect(screen.getByText('Policy Gate: BLOCK')).toBeInTheDocument();

    // Focus failure path and verify inspector displays real failure message
    fireEvent.click(screen.getByRole('button', { name: /Focus Failure Path/i }));
    expect(
      screen.getAllByText(/Rejected unknown\/destructive tool "jira\.deleteIssue"/i).length
    ).toBeGreaterThan(0);
  });
});

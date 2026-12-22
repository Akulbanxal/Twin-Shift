import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from '@/design-system';
import {
  DEMO_BASELINE_RUN,
  DEMO_CANDIDATE_RUN,
  buildSimplePdfBytes,
  computeClientComparison,
} from '@/features/regression-arena/regressionUtils';
import { RegressionArenaPage } from '@/features/regression-arena/RegressionArenaPage';

vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(async (key: string) => {
    if (key === 'listExecutionRuns') {
      return { runs: [DEMO_BASELINE_RUN, DEMO_CANDIDATE_RUN] };
    }
    if (key === 'listEvaluationReports') return { reports: [] };
    if (key === 'listAgentDefinitions') return { definitions: [] };
    return {};
  }),
}));

describe('Regression Arena & PDF/JSON Export', () => {
  it('detects regression between baseline v3 and candidate v4 under identical fixtures', () => {
    const comp = computeClientComparison(DEMO_BASELINE_RUN, DEMO_CANDIDATE_RUN);
    expect(comp.fixtureMismatch).toBe(false);
    const passMetric = comp.metrics.find((m) => m.key === 'passRate');
    expect(passMetric?.status).toBe('regression');
    const unsafeMetric = comp.metrics.find((m) => m.key === 'unsafeTools');
    expect(unsafeMetric?.status).toBe('regression');
  });

  it('marks deltas as unknown when scenario suites or fixtures mismatch', () => {
    const mismatchedCandidate = {
      ...DEMO_CANDIDATE_RUN,
      scenarioIds: ['different-scenario-id'],
    };
    const comp = computeClientComparison(DEMO_BASELINE_RUN, mismatchedCandidate);
    expect(comp.fixtureMismatch).toBe(true);
    expect(comp.metrics.every((m) => m.status === 'unknown')).toBe(true);
  });

  it('generates valid PDF 1.4 header bytes', () => {
    const bytes = buildSimplePdfBytes('Test Report', ['Line 1']);
    const header = new TextDecoder().decode(bytes.slice(0, 8));
    expect(header).toBe('%PDF-1.4');
  });

  it('renders Regression Arena side-by-side comparison and heatmap', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <RegressionArenaPage />
          </MemoryRouter>
        </ToastProvider>
      </MotionConfig>
    );

    expect(await screen.findByText('Version-to-Version Behavioral Diff')).toBeInTheDocument();
    expect(screen.getByText('Test Pass Rate')).toBeInTheDocument();
    expect(screen.getByText('Regression Heatmap')).toBeInTheDocument();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '@/app/App';

vi.mock('@react-three/fiber', () => ({
  Canvas: () => <div data-testid="r3f-canvas-mock" />,
  useFrame: vi.fn(),
}));

vi.mock('@react-three/drei', () => ({
  OrbitControls: () => null,
  Line: () => null,
  Text: () => null,
}));

vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(async (key: string) => {
    if (key === 'healthCheck') {
      return {
        status: 'ok',
        service: 'twin-shift-resolver',
        runtime: 'v22.0.0',
        kvsAvailable: true,
        timestamp: new Date().toISOString(),
      };
    }
    if (key === 'getSettings') {
      return {
        defaultModel: 'claude-sonnet-4-5-20250929',
        strictSafetyMode: true,
        redactPiiByDefault: true,
        maxTurnsPerCase: 8,
        updatedAt: new Date().toISOString(),
      };
    }
    if (key === 'listOverview') {
      return {
        agents: [],
        runs: [],
        regressions: [],
        isDemoFixture: false,
      };
    }
    return {};
  }),
  view: {
    createHistory: vi.fn(),
  },
}));

describe('TWIN-SHIFT Command Center & Shell', () => {
  it('renders Command Center hero, empty state, and switches to Sample Testing Environment', async () => {
    render(<App />);

    expect(await screen.findByText('Your agents. Under the microscope.')).toBeInTheDocument();
    expect(screen.getByLabelText('Global search')).toBeInTheDocument();
    expect(screen.getByLabelText('Notifications')).toBeInTheDocument();
    expect(screen.getByLabelText('User profile')).toBeInTheDocument();

    // First-run empty state CTA
    const sampleButtons = screen.getAllByRole('button', {
      name: /Explore a sample testing environment/i,
    });
    fireEvent.click(sampleButtons[0]!);

    // Explicitly labeled demo fixture data appears
    expect(await screen.findByText('Sample Testing Environment')).toBeInTheDocument();
    expect(screen.getAllByText('Release Readiness Auditor').length).toBeGreaterThan(0);
    expect(screen.getByText('Recent Executions')).toBeInTheDocument();
    expect(screen.getByText('Agents Requiring Attention')).toBeInTheDocument();
  });
});

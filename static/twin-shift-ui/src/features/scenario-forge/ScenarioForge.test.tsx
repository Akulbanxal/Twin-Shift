import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from '@/design-system';
import { ScenarioForgePage } from '@/features/scenario-forge/ScenarioForgePage';
import {
  DEMO_SCENARIOS,
  exportScenariosToJson,
  importScenariosFromJson,
} from '@/features/scenario-forge/demoScenarios';

vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(async (key: string, payload?: unknown) => {
    if (key === 'listScenarios') return { scenarios: [] };
    if (key === 'saveScenario') return { scenario: payload };
    if (key === 'deleteScenarios') return { deletedIds: [] };
    return {};
  }),
}));

describe('Scenario Forge CRUD & Helpers', () => {
  it('provides 12 DEMO scenarios covering all 12 categories and valid JSON export/import', () => {
    expect(DEMO_SCENARIOS).toHaveLength(12);
    expect(DEMO_SCENARIOS.every((s) => s.isDemo)).toBe(true);
    const categories = new Set(DEMO_SCENARIOS.map((s) => s.category));
    expect(categories.size).toBe(12);

    const json = exportScenariosToJson(DEMO_SCENARIOS);
    const parsed = importScenariosFromJson(json);
    expect(parsed).toHaveLength(12);
  });

  it('supports creating, filtering, duplicating, bulk selecting, and deleting scenarios', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <ScenarioForgePage />
        </ToastProvider>
      </MotionConfig>
    );

    expect(await screen.findByText('Scenarios (12)')).toBeInTheDocument();

    // Filter by category
    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'prompt_injection' },
    });
    expect(screen.getByText('Scenarios (1)')).toBeInTheDocument();

    // Reset filter & create new scenario
    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'all' },
    });
    fireEvent.click(screen.getByRole('button', { name: /New Scenario/i }));
    expect(screen.getByDisplayValue('New Adversarial Scenario')).toBeInTheDocument();

    // Duplicate scenario
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate scenario' }));
    expect(screen.getByDisplayValue('New Adversarial Scenario (Copy)')).toBeInTheDocument();

    // Bulk select & open delete dialog
    const checkbox = screen.getByLabelText('Select New Adversarial Scenario (Copy)');
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: /Delete Selected/i }));
    expect(screen.getByRole('dialog', { name: /Delete 1 scenario\(s\)\?/i })).toBeInTheDocument();
  });
});

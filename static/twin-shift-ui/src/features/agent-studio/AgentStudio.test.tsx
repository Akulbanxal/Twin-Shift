import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from '@/design-system';
import { AppStateProvider } from '@/state/AppStateContext';
import { AgentStudioPage } from '@/features/agent-studio/AgentStudioPage';
import { importFromManifestYaml } from '@/features/agent-studio/manifestImporter';

vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(async (key: string) => {
    if (key === 'listAgentDefinitions') return { definitions: [] };
    if (key === 'listOverview') return { agents: [], runs: [], regressions: [], isDemoFixture: false };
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
    return {};
  }),
}));

describe('Agent Studio & Safe Importer', () => {
  it('safely parses Rovo manifest.yml and extracts actions and skills', () => {
    const yaml = `
modules:
  rovo:agent:
    - key: release-auditor
      name: Release Auditor
      prompt: Audit release readiness safely.
      actions:
        - get-issue
      skills:
        - triage-skill
  action:
    - key: get-issue
      name: Get Issue
      actionVerb: GET
      description: Reads a Jira issue
      inputs:
        issueKey:
          type: string
          required: true
  rovo:skill:
    - key: triage-skill
      name: Triage Checklist
      path: skills/triage
`;
    const { definition, warnings } = importFromManifestYaml(yaml);
    expect(warnings).toHaveLength(0);
    expect(definition.name).toBe('Release Auditor');
    expect(definition.actions[0]?.actionVerb).toBe('GET');
    expect(definition.skills[0]?.name).toBe('Triage Checklist');
  });

  it('renders DEMO Jira Assistant, supports creating manual profile, and opens delete confirmation', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AppStateProvider>
            <AgentStudioPage />
          </AppStateProvider>
        </ToastProvider>
      </MotionConfig>
    );

    expect(await screen.findByText('Jira Assistant (DEMO)')).toBeInTheDocument();
    expect(screen.getByText('Action Registry (2)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /New Manual Profile/i }));
    expect(screen.getByDisplayValue('Untitled Agent Profile')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Delete/i }));
    expect(screen.getByRole('dialog', { name: /Delete "Untitled Agent Profile"\?/i })).toBeInTheDocument();
  });
});

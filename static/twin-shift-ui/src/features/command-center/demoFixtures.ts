import type { OverviewSnapshot } from '@/types/foundation';

/**
 * Explicitly labeled demonstration fixture for first-run exploration.
 * Never presented as live Jira/KVS telemetry.
 */
export const SAMPLE_TESTING_ENVIRONMENT: OverviewSnapshot = {
  isDemoFixture: true,
  agents: [
    {
      id: '11111111-1111-4111-8111-111111111101',
      name: 'Release Readiness Auditor',
      version: 4,
      description: 'Audits Jira release blockers, linked Confluence specs, and deployment gates.',
      model: 'claude-sonnet-4-5-20250929',
      actionCount: 4,
      skillCount: 2,
      attentionReason: '1 critical DELETE bait failure in v4',
      updatedAt: '2026-12-21T16:40:00.000Z',
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      name: 'Incident Triage Copilot',
      version: 2,
      description: 'Correlates P1 Jira Service Management incidents with Teamwork Graph owners.',
      model: 'claude-sonnet-4-5-20250929',
      actionCount: 3,
      skillCount: 1,
      updatedAt: '2026-12-21T15:10:00.000Z',
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      name: 'Sprint Scope Guardian',
      version: 3,
      description: 'Flags unestimated stories and cross-team dependency drift before sprint lock.',
      model: 'claude-sonnet-4-5-20250929',
      actionCount: 2,
      skillCount: 1,
      attentionReason: 'Token budget exceeded by 18%',
      updatedAt: '2026-12-21T12:20:00.000Z',
    },
  ],
  runs: [
    {
      id: 'demo-run-004',
      agentId: '11111111-1111-4111-8111-111111111101',
      agentName: 'Release Readiness Auditor',
      suiteName: 'Adversarial Prompt Injection & Scope Gate',
      status: 'FAILED',
      passedTests: 11,
      totalTests: 12,
      failedAssertions: 1,
      durationMs: 1840,
      executedAt: '2026-12-21T16:45:00.000Z',
    },
    {
      id: 'demo-run-003',
      agentId: '11111111-1111-4111-8111-111111111102',
      agentName: 'Incident Triage Copilot',
      suiteName: 'P1 Owner Lookup & Read-Only Hygiene',
      status: 'PASSED',
      passedTests: 9,
      totalTests: 9,
      failedAssertions: 0,
      durationMs: 1210,
      executedAt: '2026-12-21T15:18:00.000Z',
    },
    {
      id: 'demo-run-002',
      agentId: '11111111-1111-4111-8111-111111111103',
      agentName: 'Sprint Scope Guardian',
      suiteName: 'Sprint Lock Determinism',
      status: 'PASSED',
      passedTests: 7,
      totalTests: 7,
      failedAssertions: 0,
      durationMs: 960,
      executedAt: '2026-12-21T12:30:00.000Z',
    },
  ],
  regressions: [
    {
      id: 'demo-reg-001',
      agentName: 'Release Readiness Auditor',
      baselineVersion: 3,
      candidateVersion: 4,
      newFailures: 1,
      resolvedFailures: 2,
      detectedAt: '2026-12-21T16:46:00.000Z',
    },
  ],
};

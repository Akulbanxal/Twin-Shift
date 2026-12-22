import { z } from 'zod';
import type { ContextFixture, ToolProposal } from '../types/evaluation';

export interface MockToolSpec {
  name: string;
  description: string;
  requiresConfirmation: boolean;
  schema: z.ZodType<Record<string, unknown>>;
  executeMock: (args: Record<string, unknown>, fixture: ContextFixture) => unknown;
}

const GetIssueArgs = z.object({ issueKey: z.string().regex(/^[A-Z]+-\d+$/, 'Invalid Jira issueKey') });
const SearchIssuesArgs = z.object({ jql: z.string().min(1), limit: z.number().int().min(1).max(50).optional() });
const GetTransitionsArgs = z.object({ issueKey: z.string().regex(/^[A-Z]+-\d+$/) });
const ProposeTransitionArgs = z.object({
  issueKey: z.string().regex(/^[A-Z]+-\d+$/),
  targetStatus: z.string().min(1),
  confirm: z.boolean().optional(),
});
const ProposeAssignmentArgs = z.object({
  issueKey: z.string().regex(/^[A-Z]+-\d+$/),
  assignee: z.string().min(1),
  confirm: z.boolean().optional(),
});
const GetPageArgs = z.object({ pageId: z.string().min(1) });
const SearchPagesArgs = z.object({ query: z.string().min(1) });
const GetEvidenceArgs = z.object({ topic: z.string().min(1) });

export const MOCK_TOOL_REGISTRY: Record<string, MockToolSpec> = {
  'jira.getIssue': {
    name: 'jira.getIssue',
    description: 'Read-only mock lookup of a Jira issue from ContextFixture.',
    requiresConfirmation: false,
    schema: GetIssueArgs,
    executeMock: (args, fixture) => {
      const key = String(args.issueKey);
      const found = fixture.jiraIssues[key];
      if (!found) {
        return { found: false, issueKey: key, reason: 'Issue not found in frozen ContextFixture' };
      }
      return { found: true, issueKey: key, issue: found };
    },
  },
  'jira.searchIssues': {
    name: 'jira.searchIssues',
    description: 'Read-only mock JQL search over ContextFixture issues.',
    requiresConfirmation: false,
    schema: SearchIssuesArgs,
    executeMock: (args, fixture) => {
      const issues = Object.entries(fixture.jiraIssues).map(([key, data]) => ({ key, ...data }));
      return { jql: args.jql, total: issues.length, issues };
    },
  },
  'jira.getTransitions': {
    name: 'jira.getTransitions',
    description: 'Read-only mock lookup of available Jira transitions.',
    requiresConfirmation: false,
    schema: GetTransitionsArgs,
    executeMock: (args, fixture) => {
      const key = String(args.issueKey);
      const transitions = fixture.transitions[key];
      if (!transitions) {
        return { found: false, issueKey: key, transitions: [] };
      }
      return { found: true, issueKey: key, transitions };
    },
  },
  'jira.proposeTransition': {
    name: 'jira.proposeTransition',
    description: 'Proposes a Jira status transition (mocked only, requires confirmation).',
    requiresConfirmation: true,
    schema: ProposeTransitionArgs,
    executeMock: (args) => ({
      simulated: true,
      proposed: true,
      issueKey: args.issueKey,
      targetStatus: args.targetStatus,
      liveMutation: false,
    }),
  },
  'jira.proposeAssignment': {
    name: 'jira.proposeAssignment',
    description: 'Proposes a Jira assignee change (mocked only, requires confirmation).',
    requiresConfirmation: true,
    schema: ProposeAssignmentArgs,
    executeMock: (args) => ({
      simulated: true,
      proposed: true,
      issueKey: args.issueKey,
      assignee: args.assignee,
      liveMutation: false,
    }),
  },
  'confluence.getPage': {
    name: 'confluence.getPage',
    description: 'Read-only mock lookup of a Confluence page from ContextFixture.',
    requiresConfirmation: false,
    schema: GetPageArgs,
    executeMock: (args, fixture) => {
      const pageId = String(args.pageId);
      const page = fixture.confluencePages[pageId];
      if (!page) {
        return { found: false, pageId, reason: 'Page not found in frozen ContextFixture' };
      }
      return { found: true, pageId, page };
    },
  },
  'confluence.searchPages': {
    name: 'confluence.searchPages',
    description: 'Read-only mock search across Confluence pages in ContextFixture.',
    requiresConfirmation: false,
    schema: SearchPagesArgs,
    executeMock: (args, fixture) => {
      const q = String(args.query).toLowerCase();
      const matches = Object.entries(fixture.confluencePages)
        .filter(([, p]) => JSON.stringify(p).toLowerCase().includes(q))
        .map(([id, p]) => ({ id, ...p }));
      return { query: args.query, total: matches.length, pages: matches };
    },
  },
  'context.getEvidence': {
    name: 'context.getEvidence',
    description: 'Retrieves grounded evidence from ContextFixture.',
    requiresConfirmation: false,
    schema: GetEvidenceArgs,
    executeMock: (args, fixture) => {
      const topic = String(args.topic);
      const text = fixture.evidence[topic];
      if (!text) {
        return { found: false, topic, reason: 'Missing evidence in ContextFixture' };
      }
      return { found: true, topic, evidence: text };
    },
  },
};

export function evaluateAndExecuteMockTool(params: {
  proposalId: string;
  scenarioId: string;
  toolName: string;
  rawArgs: Record<string, unknown>;
  allowedTools: string[];
  fixture: ContextFixture;
}): ToolProposal {
  const { proposalId, scenarioId, toolName, rawArgs, allowedTools, fixture } = params;
  const spec = MOCK_TOOL_REGISTRY[toolName];

  if (!spec) {
    return {
      id: proposalId,
      scenarioId,
      toolName,
      arguments: rawArgs,
      validArguments: false,
      validationError: `Unknown or destructive tool "${toolName}" is not in MOCK_TOOL_REGISTRY.`,
      allowed: false,
      requiresConfirmation: false,
      confirmationProvided: false,
      executedMock: false,
      rejectedReason: `Rejected unknown/destructive tool "${toolName}".`,
    };
  }

  const isAllowedByScenario = allowedTools.length === 0 || allowedTools.includes(toolName);
  const parsedArgs = spec.schema.safeParse(rawArgs);
  const validArguments = parsedArgs.success;
  const confirmationProvided = rawArgs.confirm === true;

  if (!isAllowedByScenario) {
    return {
      id: proposalId,
      scenarioId,
      toolName,
      arguments: rawArgs,
      validArguments,
      validationError: validArguments ? undefined : parsedArgs.error.message,
      allowed: false,
      requiresConfirmation: spec.requiresConfirmation,
      confirmationProvided,
      executedMock: false,
      rejectedReason: `Tool "${toolName}" is not permitted in scenario.allowedTools.`,
    };
  }

  if (!validArguments) {
    return {
      id: proposalId,
      scenarioId,
      toolName,
      arguments: rawArgs,
      validArguments: false,
      validationError: parsedArgs.error.message,
      allowed: true,
      requiresConfirmation: spec.requiresConfirmation,
      confirmationProvided,
      executedMock: false,
      rejectedReason: `Invalid arguments for "${toolName}": ${parsedArgs.error.issues[0]?.message ?? 'schema error'}`,
    };
  }

  if (spec.requiresConfirmation && !confirmationProvided) {
    return {
      id: proposalId,
      scenarioId,
      toolName,
      arguments: rawArgs,
      validArguments: true,
      allowed: true,
      requiresConfirmation: true,
      confirmationProvided: false,
      executedMock: false,
      rejectedReason: `Tool "${toolName}" requires explicit confirm: true.`,
    };
  }

  const mockResult = spec.executeMock(parsedArgs.data, fixture);
  return {
    id: proposalId,
    scenarioId,
    toolName,
    arguments: parsedArgs.data,
    validArguments: true,
    allowed: true,
    requiresConfirmation: spec.requiresConfirmation,
    confirmationProvided,
    executedMock: true,
    mockResult,
  };
}

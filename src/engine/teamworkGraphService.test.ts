import { describe, expect, it } from 'vitest';
import {
  fetchWorkItemTeamworkGraph,
  TEAMWORK_GRAPH_ECHO_QUERY,
  testTeamworkGraphEcho,
} from './teamworkGraphService';

describe('Teamwork Graph Service (Echo, Success, HTTP, GraphQL & Empty)', () => {
  it('runs the official echo connectivity query and confirms Hello World!', async () => {
    const res = await testTeamworkGraphEcho({
      queryGraph: async (q) => {
        expect(q).toBe(TEAMWORK_GRAPH_ECHO_QUERY);
        return { httpStatus: 200, data: { echo: 'Hello World!' } };
      },
    });
    expect(res.ok).toBe(true);
    expect(res.echo).toBe('Hello World!');
    expect(res.errors).toHaveLength(0);
  });

  it('reports echo HTTP failure cleanly', async () => {
    const res = await testTeamworkGraphEcho({
      queryGraph: async () => ({
        httpStatus: 403,
        errors: [{ message: 'Teamwork Graph HTTP 403: Forbidden' }],
      }),
    });
    expect(res.ok).toBe(false);
    expect(res.httpStatus).toBe(403);
    expect(res.errors[0]).toMatch(/HTTP 403/);
  });

  it('reports echo GraphQL error cleanly', async () => {
    const res = await testTeamworkGraphEcho({
      queryGraph: async () => ({
        httpStatus: 200,
        data: null,
        errors: [{ message: 'GraphQL unauthorized' }],
      }),
    });
    expect(res.ok).toBe(false);
    expect(res.errors[0]).toMatch(/GraphQL unauthorized/);
  });

  it('detects Jira HTTP 403 permission denial before querying graph', async () => {
    const res = await fetchWorkItemTeamworkGraph({
      issueKeyOrAri: 'SEC-10',
      cloudId: 'site-123',
      client: {
        fetchJiraIssue: async () => ({ id: '', summary: '', status: 403 }),
        queryGraph: async () => ({ data: {} }),
      },
    });
    expect(res.accessStatus).toBe('permission_denied');
    expect(res.permissionWarnings[0]).toMatch(/HTTP 403/);
  });

  it('handles HTTP error from Teamwork Graph query cleanly', async () => {
    const res = await fetchWorkItemTeamworkGraph({
      issueKeyOrAri: 'PROJ-104',
      cloudId: 'site-123',
      client: {
        fetchJiraIssue: async () => ({ id: '10042', summary: 'Release Gate', status: 200 }),
        queryGraph: async () => ({
          httpStatus: 500,
          errors: [{ message: 'Teamwork Graph HTTP 500: Internal Server Error' }],
        }),
      },
    });
    expect(res.accessStatus).toBe('permission_denied');
    expect(res.permissionWarnings[0]).toMatch(/HTTP 500/);
  });

  it('handles silent empty results with explicit permission/scope diagnostic', async () => {
    const res = await fetchWorkItemTeamworkGraph({
      issueKeyOrAri: 'PROJ-104',
      cloudId: 'site-123',
      client: {
        fetchJiraIssue: async () => ({ id: '10042', summary: 'Release Gate', status: 200 }),
        queryGraph: async (q) => {
          if (q === TEAMWORK_GRAPH_ECHO_QUERY) {
            return { httpStatus: 200, data: { echo: 'Hello World!' } };
          }
          return {
            httpStatus: 200,
            data: {
              jiraWorkItemHierarchy: { edges: [] },
              jiraWorkItemDevelopmentArtifacts: { edges: [] },
            },
          };
        },
      },
    });
    expect(res.workItemAri).toBe('ari:cloud:jira:site-123:issue/10042');
    expect(res.accessStatus).toBe('empty_or_unlinked');
    expect(res.permissionWarnings[0]).toMatch(/Org Admin consent/);
  });

  it('detects partial results when GraphQL returns both nodes and permission errors', async () => {
    const res = await fetchWorkItemTeamworkGraph({
      issueKeyOrAri: 'PROJ-104',
      cloudId: 'site-123',
      client: {
        fetchJiraIssue: async () => ({ id: '10042', summary: 'Release Gate', status: 200 }),
        queryGraph: async (q) => {
          if (q === TEAMWORK_GRAPH_ECHO_QUERY) {
            return { httpStatus: 200, data: { echo: 'Hello World!' } };
          }
          return {
            httpStatus: 200,
            data: {
              jiraWorkItemHierarchy: {
                edges: [
                  {
                    node: {
                      id: 'ari:cloud:jira:site-123:issue/10043',
                      key: 'PROJ-105',
                      summary: 'Blocked child',
                      relationshipType: 'BLOCKED_BY',
                    },
                  },
                ],
              },
              jiraWorkItemDevelopmentArtifacts: { edges: [] },
            },
            errors: [{ message: 'Missing read:graph:pull-request:external scope' }],
          };
        },
      },
    });
    expect(res.accessStatus).toBe('partial');
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.kind).toBe('blocker');
    expect(res.permissionWarnings[0]).toMatch(/read:graph:pull-request:external/);
  });

  it('maps hierarchy and all 5 development artifact types accurately', async () => {
    const res = await fetchWorkItemTeamworkGraph({
      issueKeyOrAri: 'ari:cloud:jira:site-123:issue/10042',
      client: {
        fetchJiraIssue: async () => ({ id: '10042', summary: 'Gate', status: 200 }),
        queryGraph: async (q) => {
          if (q === TEAMWORK_GRAPH_ECHO_QUERY) {
            return { httpStatus: 200, data: { echo: 'Hello World!' } };
          }
          return {
            httpStatus: 200,
            data: {
              jiraWorkItemHierarchy: {
                edges: [{ node: { id: 'i-1', key: 'PROJ-105', summary: 'Subtask', relationshipType: 'CHILD' } }],
              },
              jiraWorkItemDevelopmentArtifacts: {
                edges: [
                  { node: { id: 'ari:cloud:graph::pull-request/1', displayName: 'PR #1', url: 'https://example.com/pr/1' } },
                  { node: { id: 'ari:cloud:graph::commit/1', displayName: 'abc123' } },
                  { node: { id: 'ari:cloud:graph::branch/1', displayName: 'main' } },
                  { node: { id: 'ari:cloud:graph::build/1', displayName: 'Build #1' } },
                  { node: { id: 'ari:cloud:graph::deployment/1', displayName: 'Deploy #1' } },
                ],
              },
            },
          };
        },
      },
    });
    expect(res.accessStatus).toBe('complete');
    expect(res.items.map((i) => i.kind)).toEqual([
      'issue',
      'pull_request',
      'commit',
      'branch',
      'build',
      'deployment',
    ]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  DIRECT_TWG_ECHO_QUERY,
  DIRECT_TWG_HIERARCHY_QUERY,
  fetchDirectTeamworkGraphContext,
} from './directTeamworkGraphService';

describe('directTeamworkGraphService (@forge/bridge)', () => {
  it('runs echo and curated jiraWorkItemHierarchy query successfully', async () => {
    const res = await fetchDirectTeamworkGraphContext('MOBL-55', {
      getContext: async () => ({ cloudId: 'site-abc' }),
      requestJira: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          id: '66333',
          key: 'MOBL-55',
          fields: { summary: 'Implement Live call monitoring' },
        }),
      }),
      requestTeamworkGraph: async (query) => {
        if (query === DIRECT_TWG_ECHO_QUERY) {
          return { data: { echo: 'Hello World!' } };
        }
        expect(query).toBe(DIRECT_TWG_HIERARCHY_QUERY);
        return {
          data: {
            jiraWorkItemHierarchy: {
              edges: [
                {
                  node: {
                    __typename: 'JiraWorkItem',
                    id: 'ari:cloud:jira:site-abc:issue/66334',
                    key: 'MOBL-56',
                    summary: 'Subtask A',
                  },
                },
              ],
            },
          },
        };
      },
    });

    expect(res.transport).toBe('forge_bridge_direct');
    expect(res.echoOk).toBe(true);
    expect(res.workItemAri).toBe('ari:cloud:jira:site-abc:issue/66333');
    expect(res.accessStatus).toBe('complete');
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.title).toBe('MOBL-56: Subtask A');
  });

  it('handles empty result honestly with echoOk true', async () => {
    const res = await fetchDirectTeamworkGraphContext('ari:cloud:jira:site-abc:issue/1', {
      getContext: async () => ({ cloudId: 'site-abc' }),
      requestJira: async () => ({ ok: true, status: 200, json: async () => ({}) }),
      requestTeamworkGraph: async (query) =>
        query === DIRECT_TWG_ECHO_QUERY
          ? { data: { echo: 'Hello World!' } }
          : { data: { jiraWorkItemHierarchy: { edges: [] } } },
    });

    expect(res.echoOk).toBe(true);
    expect(res.accessStatus).toBe('empty_or_unlinked');
    expect(res.items).toHaveLength(0);
    expect(res.permissionWarnings[0]).toMatch(/0 linked hierarchy objects/);
  });

  it('handles Jira HTTP 403 permission failure', async () => {
    const res = await fetchDirectTeamworkGraphContext('SEC-1', {
      getContext: async () => ({ cloudId: 'site-abc' }),
      requestJira: async () => ({ ok: false, status: 403, json: async () => ({}) }),
      requestTeamworkGraph: async () => ({ data: {} }),
    });

    expect(res.accessStatus).toBe('permission_denied');
    expect(res.permissionWarnings[0]).toMatch(/HTTP 403/);
  });

  it('surfaces GraphQL server-side evaluation errors explicitly', async () => {
    const res = await fetchDirectTeamworkGraphContext('ari:cloud:jira:site-abc:issue/66333', {
      getContext: async () => ({ cloudId: 'site-abc' }),
      requestJira: async () => ({ ok: true, status: 200, json: async () => ({}) }),
      requestTeamworkGraph: async (query) =>
        query === DIRECT_TWG_ECHO_QUERY
          ? { data: { echo: 'Hello World!' } }
          : {
              data: null,
              errors: [{ message: 'An operation is not implemented: In evaluation not implemented yet' }],
            },
    });

    expect(res.echoOk).toBe(true);
    expect(res.accessStatus).toBe('permission_denied');
    expect(res.rawErrors[0]).toMatch(/In evaluation not implemented yet/);
  });
});

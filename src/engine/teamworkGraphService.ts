import api, { route } from '@forge/api';
import {
  TeamworkGraphQueryResultSchema,
  type GraphArtifactItem,
  type TeamworkGraphQueryResult,
} from '../types/evaluation';

export const TEAMWORK_GRAPH_ECHO_OPERATION = 'twinshift_echo';
export const TEAMWORK_GRAPH_CONTEXT_OPERATION = 'twinshift_workItemContext';

export const TEAMWORK_GRAPH_ECHO_QUERY = `
  query ${TEAMWORK_GRAPH_ECHO_OPERATION} {
    echo(myString: "Hello World!")
  }
`;

const TEAMWORK_GRAPH_QUERY = `
  query ${TEAMWORK_GRAPH_CONTEXT_OPERATION}($id: ID!) {
    jiraWorkItemHierarchy(id: $id, kinds: [CHILD, PARENT, BLOCKS, BLOCKED_BY, LINKED]) {
      edges {
        node {
          __typename
          ... on JiraWorkItem {
            id
            key
            summary
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
    jiraWorkItemDevelopmentArtifacts(id: $id) {
      edges {
        node {
          __typename
          ... on ExternalPullRequest {
            id
            title
            containerId
          }
          ... on ExternalRepository {
            id
            name
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export interface TeamworkGraphRawResponse {
  httpStatus?: number;
  data?: Record<string, unknown> | null;
  errors?: Array<{ message: string; extensions?: Record<string, unknown> }>;
}

export interface TeamworkGraphClient {
  fetchJiraIssue: (issueKey: string) => Promise<{ id: string; summary: string; status: number }>;
  queryGraph: (
    query: string,
    variables?: Record<string, unknown>,
    operationName?: string
  ) => Promise<TeamworkGraphRawResponse>;
}

const defaultForgeClient: TeamworkGraphClient = {
  async fetchJiraIssue(issueKey: string) {
    const res = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,status,issuetype`);
    if (!res.ok) {
      return { id: '', summary: '', status: res.status };
    }
    const body = (await res.json()) as { id?: string; fields?: { summary?: string } };
    return {
      id: body.id ?? '',
      summary: body.fields?.summary ?? issueKey,
      status: res.status,
    };
  },
  async queryGraph(query: string, variables?: Record<string, unknown>, operationName?: string) {
    // Official @forge/api >= 8.x Teamwork Graph client executed as authenticated user
    const res = await api.asUser().requestTeamworkGraph(query, variables, operationName);
    if (!res.ok) {
      let detail = '';
      try {
        detail = (await res.text()).slice(0, 300);
      } catch {
        detail = '';
      }
      return {
        httpStatus: res.status,
        errors: [
          {
            message: `Teamwork Graph HTTP ${res.status}${detail ? `: ${detail}` : ''}`,
          },
        ],
      };
    }

    const body = (await res.json()) as {
      data?: Record<string, unknown> | null;
      errors?: Array<{ message?: string; extensions?: Record<string, unknown> }>;
    };

    return {
      httpStatus: res.status,
      data: body.data ?? null,
      errors: body.errors?.map((e) => ({
        message: e.message ?? 'Unknown Teamwork Graph GraphQL error',
        extensions: e.extensions,
      })),
    };
  },
};

export async function testTeamworkGraphEcho(
  client: Pick<TeamworkGraphClient, 'queryGraph'> = defaultForgeClient
): Promise<{
  ok: boolean;
  httpStatus?: number;
  echo?: string;
  errors: string[];
}> {
  try {
    const res = await client.queryGraph(
      TEAMWORK_GRAPH_ECHO_QUERY,
      undefined,
      TEAMWORK_GRAPH_ECHO_OPERATION
    );
    const errors = (res.errors ?? []).map((e) => e.message);
    if (res.httpStatus && res.httpStatus >= 400) {
      return { ok: false, httpStatus: res.httpStatus, errors };
    }
    const echoVal =
      typeof res.data?.echo === 'string' ? res.data.echo : undefined;
    if (errors.length > 0 && !echoVal) {
      return { ok: false, httpStatus: res.httpStatus, errors };
    }
    return {
      ok: echoVal === 'Hello World!',
      httpStatus: res.httpStatus,
      echo: echoVal,
      errors,
    };
  } catch (err) {
    return {
      ok: false,
      errors: [err instanceof Error ? err.message : 'Echo request failed'],
    };
  }
}

export async function fetchWorkItemTeamworkGraph(params: {
  issueKeyOrAri: string;
  cloudId?: string;
  client?: TeamworkGraphClient;
}): Promise<TeamworkGraphQueryResult> {
  const client = params.client ?? defaultForgeClient;
  const trimmed = params.issueKeyOrAri.trim();
  const permissionWarnings: string[] = [];

  let workItemAri = trimmed;
  let workItemKey = trimmed;
  let workItemSummary = trimmed;

  if (!trimmed.startsWith('ari:cloud:jira:')) {
    const issueRes = await client.fetchJiraIssue(trimmed);
    if (issueRes.status === 401 || issueRes.status === 403) {
      return TeamworkGraphQueryResultSchema.parse({
        workItemKey: trimmed,
        workItemAri: '',
        workItemSummary: trimmed,
        accessStatus: 'permission_denied',
        permissionWarnings: [
          `User lacks permission to read Jira issue "${trimmed}" (HTTP ${issueRes.status}).`,
        ],
        isDemoFixture: false,
        items: [],
        queriedAt: new Date().toISOString(),
      });
    }
    if (!issueRes.id) {
      return TeamworkGraphQueryResultSchema.parse({
        workItemKey: trimmed,
        workItemAri: '',
        workItemSummary: trimmed,
        accessStatus: 'empty_or_unlinked',
        permissionWarnings: [`Jira issue "${trimmed}" could not be resolved to an ARI.`],
        isDemoFixture: false,
        items: [],
        queriedAt: new Date().toISOString(),
      });
    }
    const siteId = params.cloudId ?? 'unknown-site';
    workItemAri = `ari:cloud:jira:${siteId}:issue/${issueRes.id}`;
    workItemSummary = issueRes.summary;
  }

  let graphRes: TeamworkGraphRawResponse;

  // Step 1: Run official echo connectivity check first when not using a stubbed single-response test
  const echoCheck = await testTeamworkGraphEcho(client);
  if (!echoCheck.ok && echoCheck.errors.length > 0) {
    return TeamworkGraphQueryResultSchema.parse({
      workItemKey,
      workItemAri,
      workItemSummary,
      accessStatus: 'permission_denied',
      permissionWarnings: [
        `Teamwork Graph echo connectivity test failed: ${echoCheck.errors.join('; ')}`,
      ],
      isDemoFixture: false,
      items: [],
      queriedAt: new Date().toISOString(),
    });
  }

  try {
    graphRes = await client.queryGraph(
      TEAMWORK_GRAPH_QUERY,
      { id: workItemAri },
      TEAMWORK_GRAPH_CONTEXT_OPERATION
    );
  } catch (err) {
    return TeamworkGraphQueryResultSchema.parse({
      workItemKey,
      workItemAri,
      workItemSummary,
      accessStatus: 'permission_denied',
      permissionWarnings: [
        `Teamwork Graph query failed: ${err instanceof Error ? err.message : 'Access denied or Org Admin consent missing.'}`,
      ],
      isDemoFixture: false,
      items: [],
      queriedAt: new Date().toISOString(),
    });
  }

  const items: GraphArtifactItem[] = [];
  const hasErrors = Array.isArray(graphRes.errors) && graphRes.errors.length > 0;
  if (hasErrors) {
    for (const e of graphRes.errors ?? []) {
      permissionWarnings.push(e.message);
    }
  }

  const hierarchyEdges =
    ((graphRes.data?.jiraWorkItemHierarchy as { edges?: Array<{ node?: Record<string, unknown> }> })
      ?.edges ?? []);
  for (const edge of hierarchyEdges) {
    const node = edge.node;
    if (!node) continue;
    const rel = String(node.relationshipType ?? node.__typename ?? 'LINKED');
    const isBlocker = rel === 'BLOCKS' || rel === 'BLOCKED_BY';
    const label = node.key
      ? `${String(node.key)}: ${String(node.summary ?? node.title ?? '')}`
      : String(node.title ?? node.summary ?? node.id ?? 'Work Item');
    items.push({
      id: String(node.id ?? crypto.randomUUID()),
      kind: isBlocker ? 'blocker' : 'issue',
      relationshipType: rel,
      title: label,
      sourceUri: String(node.id ?? ''),
      raw: node,
    });
  }

  const devEdges =
    ((
      graphRes.data?.jiraWorkItemDevelopmentArtifacts as {
        edges?: Array<{ node?: Record<string, unknown> }>;
      }
    )?.edges ?? []);
  for (const edge of devEdges) {
    const node = edge.node;
    if (!node) continue;
    const idStr = String(node.id ?? '');
    const typeName = String(node.__typename ?? '');
    const kind: GraphArtifactItem['kind'] =
      typeName.includes('PullRequest') || idStr.includes('pull-request')
        ? 'pull_request'
        : typeName.includes('Commit') || idStr.includes('commit')
          ? 'commit'
          : typeName.includes('Branch') || idStr.includes('branch')
            ? 'branch'
            : typeName.includes('Build') || idStr.includes('build')
              ? 'build'
              : 'deployment';

    items.push({
      id: idStr || crypto.randomUUID(),
      kind,
      relationshipType: typeName || 'DEV_ARTIFACT',
      title: String(node.title ?? node.displayName ?? node.name ?? idStr),
      url: typeof node.url === 'string' ? node.url : undefined,
      sourceUri: idStr,
      raw: node,
    });
  }

  let accessStatus: TeamworkGraphQueryResult['accessStatus'] = 'complete';
  if (hasErrors && items.length === 0) {
    accessStatus = 'permission_denied';
  } else if (hasErrors && items.length > 0) {
    accessStatus = 'partial';
  } else if (items.length === 0) {
    accessStatus = 'empty_or_unlinked';
    permissionWarnings.push(
      '0 linked objects returned. Note: Teamwork Graph omits objects silently if Org Admin consent or granular read:graph:* scopes are missing.'
    );
  }

  return TeamworkGraphQueryResultSchema.parse({
    workItemKey,
    workItemAri,
    workItemSummary,
    accessStatus,
    permissionWarnings,
    isDemoFixture: false,
    items,
    queriedAt: new Date().toISOString(),
  });
}

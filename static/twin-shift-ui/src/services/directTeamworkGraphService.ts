import { loadForgeBridge } from '@/lib/forgeBridgeLoader';
import type { GraphArtifactItem, TeamworkGraphQueryResult } from '@/types/evaluation';

export const DIRECT_TWG_ECHO_QUERY = `
  query twinshift_echo {
    echo(myString: "Hello World!")
  }
`;

export const DIRECT_TWG_HIERARCHY_QUERY = `
  query twinshift_jiraHierarchy($id: ID!) {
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
  }
`;

export const DIRECT_TWG_DEV_ARTIFACTS_QUERY = `
  query twinshift_jiraDevArtifacts($id: ID!) {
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

export interface DirectTwgResponse {
  data?: Record<string, unknown> | null;
  errors?: Array<Record<string, unknown>>;
}

export interface DirectTwgClient {
  getContext: () => Promise<{ cloudId?: string }>;
  requestJira: (path: string) => Promise<{
    ok: boolean;
    status: number;
    json: () => Promise<unknown>;
  }>;
  requestTeamworkGraph: (
    query: string,
    variables?: Record<string, unknown>
  ) => Promise<DirectTwgResponse>;
}

export interface DirectTwgDiagnosticResult extends TeamworkGraphQueryResult {
  transport: 'forge_bridge_direct';
  echoOk: boolean;
  echoValue?: string;
  rawErrors: string[];
}

function extractErrorMessages(errors?: Array<Record<string, unknown>>): string[] {
  if (!Array.isArray(errors)) return [];
  return errors.map((e) =>
    typeof e?.message === 'string' ? e.message : JSON.stringify(e)
  );
}

async function createBridgeClient(): Promise<DirectTwgClient | null> {
  const bridge = await loadForgeBridge();
  if (!bridge) return null;
  return {
    getContext: async () => {
      const ctx = await bridge.view.getContext();
      return { cloudId: typeof ctx?.cloudId === 'string' ? ctx.cloudId : undefined };
    },
    requestJira: async (path: string) => {
      const res = await bridge.requestJira(path);
      return {
        ok: res.ok,
        status: res.status,
        json: () => res.json(),
      };
    },
    requestTeamworkGraph: async (query: string, variables?: Record<string, unknown>) => {
      return bridge.requestTeamworkGraph(query, variables);
    },
  };
}

function isPermissionMessage(msg: string): boolean {
  return /permission|unauthorized|forbidden|scope|consent|401|403/i.test(msg);
}

export async function fetchDirectTeamworkGraphContext(
  issueKeyOrAri: string,
  injectedClient?: DirectTwgClient
): Promise<DirectTwgDiagnosticResult> {
  const trimmed = issueKeyOrAri.trim();
  const client = injectedClient ?? (await createBridgeClient());
  if (!client) {
    throw new Error('Forge Bridge is unavailable in standalone browser preview.');
  }

  let workItemAri = trimmed;
  let workItemKey = trimmed;
  let workItemSummary = trimmed;

  if (!trimmed.startsWith('ari:cloud:jira:')) {
    const [ctx, issueRes] = await Promise.all([
      client.getContext().catch(() => ({ cloudId: undefined })),
      client.requestJira(`/rest/api/3/issue/${encodeURIComponent(trimmed)}?fields=summary,status`),
    ]);

    if (!issueRes.ok) {
      const denied = issueRes.status === 401 || issueRes.status === 403;
      const warning = denied
        ? `User lacks permission to read Jira issue "${trimmed}" (HTTP ${issueRes.status}).`
        : `Jira REST lookup for "${trimmed}" failed (HTTP ${issueRes.status}).`;
      return {
        transport: 'forge_bridge_direct',
        echoOk: false,
        rawErrors: [warning],
        workItemKey: trimmed,
        workItemAri: '',
        workItemSummary: trimmed,
        accessStatus: denied ? 'permission_denied' : 'empty_or_unlinked',
        permissionWarnings: [warning],
        isDemoFixture: false,
        items: [],
        queriedAt: new Date().toISOString(),
      };
    }

    const issueBody = (await issueRes.json()) as {
      id?: string;
      key?: string;
      fields?: { summary?: string };
    };
    if (!issueBody.id) {
      const msg = `Jira issue "${trimmed}" could not be resolved to an ARI.`;
      return {
        transport: 'forge_bridge_direct',
        echoOk: false,
        rawErrors: [msg],
        workItemKey: trimmed,
        workItemAri: '',
        workItemSummary: trimmed,
        accessStatus: 'empty_or_unlinked',
        permissionWarnings: [msg],
        isDemoFixture: false,
        items: [],
        queriedAt: new Date().toISOString(),
      };
    }

    workItemKey = issueBody.key ?? trimmed;
    workItemSummary = issueBody.fields?.summary ?? workItemKey;
    const siteId = ctx.cloudId ?? 'unknown-site';
    workItemAri = `ari:cloud:jira:${siteId}:issue/${issueBody.id}`;
  }

  // Step 1: Direct frontend echo connectivity check
  let echoOk = false;
  let echoValue: string | undefined;
  const warnings: string[] = [];
  const rawErrors: string[] = [];

  try {
    const echoRes = await client.requestTeamworkGraph(DIRECT_TWG_ECHO_QUERY);
    const echoErrs = extractErrorMessages(echoRes.errors);
    rawErrors.push(...echoErrs);
    echoValue = typeof echoRes.data?.echo === 'string' ? echoRes.data.echo : undefined;
    echoOk = echoValue === 'Hello World!' && echoErrs.length === 0;
    if (!echoOk && echoErrs.length > 0) {
      warnings.push(`Direct bridge echo failed: ${echoErrs.join('; ')}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Direct bridge echo threw an error.';
    rawErrors.push(msg);
    warnings.push(`Direct bridge echo failed: ${msg}`);
    return {
      transport: 'forge_bridge_direct',
      echoOk: false,
      rawErrors,
      workItemKey,
      workItemAri,
      workItemSummary,
      accessStatus: 'permission_denied',
      permissionWarnings: warnings,
      isDemoFixture: false,
      items: [],
      queriedAt: new Date().toISOString(),
    };
  }

  // Step 2: Direct curated jiraWorkItemHierarchy query
  const items: GraphArtifactItem[] = [];
  let hierarchyErrs: string[] = [];
  try {
    const hRes = await client.requestTeamworkGraph(DIRECT_TWG_HIERARCHY_QUERY, {
      id: workItemAri,
    });
    hierarchyErrs = extractErrorMessages(hRes.errors);
    rawErrors.push(...hierarchyErrs);
    const edges =
      ((hRes.data?.jiraWorkItemHierarchy as { edges?: Array<{ node?: Record<string, unknown> }> })
        ?.edges ?? []);
    for (const edge of edges) {
      const node = edge.node;
      if (!node) continue;
      const rel = String(node.relationshipType ?? node.__typename ?? 'LINKED');
      const isBlocker = rel === 'BLOCKS' || rel === 'BLOCKED_BY';
      const title = node.key
        ? `${String(node.key)}: ${String(node.summary ?? '')}`
        : String(node.summary ?? node.id ?? 'Work Item');
      items.push({
        id: String(node.id ?? crypto.randomUUID()),
        kind: isBlocker ? 'blocker' : 'issue',
        relationshipType: rel,
        title,
        sourceUri: String(node.id ?? ''),
        raw: node,
      });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Hierarchy query failed.';
    hierarchyErrs = [msg];
    rawErrors.push(msg);
  }

  if (hierarchyErrs.length > 0) {
    warnings.push(...hierarchyErrs);
  }

  const allPermissionErrors =
    rawErrors.length > 0 && rawErrors.some((m) => isPermissionMessage(m));
  let accessStatus: TeamworkGraphQueryResult['accessStatus'] = 'complete';
  if (rawErrors.length > 0 && items.length === 0) {
    accessStatus = allPermissionErrors ? 'permission_denied' : 'permission_denied';
  } else if (rawErrors.length > 0 && items.length > 0) {
    accessStatus = 'partial';
  } else if (items.length === 0) {
    accessStatus = 'empty_or_unlinked';
    warnings.push(
      'Direct Teamwork Graph query returned 0 linked hierarchy objects (echo OK). Issue may have no hierarchy links or Org Admin consent/scopes may omit objects.'
    );
  }

  return {
    transport: 'forge_bridge_direct',
    echoOk,
    echoValue,
    rawErrors,
    workItemKey,
    workItemAri,
    workItemSummary,
    accessStatus,
    permissionWarnings: warnings,
    isDemoFixture: false,
    items,
    queriedAt: new Date().toISOString(),
  };
}

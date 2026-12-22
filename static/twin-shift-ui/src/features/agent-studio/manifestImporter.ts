import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import {
  ActionVerbSchema,
  AgentDefinitionSchema,
  type ActionTool,
  type AgentDefinition,
  type SkillModule,
} from '@/types/foundation';

const RawRovoAgentSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  prompt: z.string().min(1),
  conversationStarters: z.array(z.string()).optional(),
  followUpPrompt: z.string().optional(),
  actions: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
});

const RawActionInputSchema = z.object({
  title: z.string().optional(),
  type: z.string().default('string'),
  required: z.boolean().optional(),
  description: z.string().optional(),
});

const RawForgeActionSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  actionVerb: ActionVerbSchema.default('GET'),
  description: z.string().default(''),
  inputs: z.record(z.string(), RawActionInputSchema).optional(),
});

const RawRovoSkillSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  path: z.string().optional(),
});

const RawForgeManifestSchema = z.object({
  modules: z
    .object({
      'rovo:agent': z.array(RawRovoAgentSchema).optional(),
      action: z.array(RawForgeActionSchema).optional(),
      'rovo:skill': z.array(RawRovoSkillSchema).optional(),
      'rovo:mcp': z
        .array(
          z.object({
            key: z.string(),
            tools: z.array(z.string()).optional(),
          })
        )
        .optional(),
    })
    .optional(),
});

export interface ImportResult {
  definition: AgentDefinition;
  warnings: string[];
}

export function importFromManifestYaml(rawYaml: string): ImportResult {
  const warnings: string[] = [];
  // Strictly parse using YAML 1.2 core schema (no JS/custom tags executed)
  const parsed: unknown = parseYaml(rawYaml, { schema: 'core' });
  const manifest = RawForgeManifestSchema.parse(parsed);

  const agents = manifest.modules?.['rovo:agent'] ?? [];
  if (agents.length === 0) {
    throw new Error('No "modules.rovo:agent" definition found in manifest.yml.');
  }
  if (agents.length > 1) {
    warnings.push(`Found ${agents.length} agents; imported "${agents[0]!.name}".`);
  }

  const primary = agents[0]!;
  const mcpToolKeys = new Set(
    (manifest.modules?.['rovo:mcp'] ?? []).flatMap((m) => m.tools ?? [])
  );

  const actionsMap = new Map(
    (manifest.modules?.action ?? []).map((a) => [a.key, a])
  );
  const skillsMap = new Map(
    (manifest.modules?.['rovo:skill'] ?? []).map((s) => [s.key, s])
  );

  const actions: ActionTool[] = (primary.actions ?? []).map((actionKey) => {
    const raw = actionsMap.get(actionKey);
    if (!raw) {
      warnings.push(`Referenced action "${actionKey}" not declared in modules.action.`);
      return {
        key: actionKey,
        name: actionKey,
        actionVerb: 'GET',
        description: 'Imported reference (missing modules.action definition)',
        inputSchemaJson: '{"type":"object","properties":{}}',
        exposeAsMcpTool: mcpToolKeys.has(actionKey),
      };
    }

    const properties: Record<string, { type: string; description?: string }> = {};
    const required: string[] = [];
    for (const [paramKey, param] of Object.entries(raw.inputs ?? {})) {
      properties[paramKey] = {
        type: param.type,
        description: param.description ?? param.title,
      };
      if (param.required) required.push(paramKey);
    }

    return {
      key: raw.key,
      name: raw.name,
      actionVerb: raw.actionVerb,
      description: raw.description || raw.name,
      inputSchemaJson: JSON.stringify({ type: 'object', properties, required }, null, 2),
      exposeAsMcpTool: mcpToolKeys.has(raw.key),
    };
  });

  const skills: SkillModule[] = (primary.skills ?? []).map((skillKey) => {
    const raw = skillsMap.get(skillKey);
    if (!raw) {
      warnings.push(`Referenced skill "${skillKey}" not declared in modules.rovo:skill.`);
      return {
        key: skillKey,
        name: skillKey.slice(0, 55),
        description: 'Imported skill reference',
        markdown: '',
      };
    }
    if (raw.name.length > 55) {
      warnings.push(`Skill "${raw.key}" name exceeds Forge 55-char limit and was truncated.`);
    }
    return {
      key: raw.key,
      name: raw.name.slice(0, 55),
      description: raw.description ?? '',
      markdown: raw.path ? `<!-- Source path: ${raw.path}/SKILL.md -->\n` : '',
    };
  });

  const now = new Date().toISOString();
  const definition = AgentDefinitionSchema.parse({
    id: crypto.randomUUID(),
    name: primary.name,
    description: primary.description ?? '',
    sourceType: 'rovo_manifest',
    isDemo: false,
    model: 'claude-sonnet-4-5-20250929',
    instructions: primary.prompt,
    conversationStarters: primary.conversationStarters ?? [],
    followUpPrompt: primary.followUpPrompt,
    actions,
    skills,
    version: 1,
    versions: [
      {
        version: 1,
        instructions: primary.prompt,
        model: 'claude-sonnet-4-5-20250929',
        actions,
        skills,
        savedAt: now,
        note: 'Imported from manifest.yml',
      },
    ],
    createdAt: now,
    updatedAt: now,
  });

  return { definition, warnings };
}

export function importFromJsonConfig(rawJson: string): AgentDefinition {
  const parsed: unknown = JSON.parse(rawJson);
  const now = new Date().toISOString();
  const partial = z
    .object({
      name: z.string().min(1).max(80),
      description: z.string().max(500).optional(),
      model: z.string().optional(),
      instructions: z.string().min(1),
      actions: z.array(z.any()).optional(),
      skills: z.array(z.any()).optional(),
    })
    .parse(parsed);

  return AgentDefinitionSchema.parse({
    ...partial,
    id: crypto.randomUUID(),
    sourceType: 'json_import',
    isDemo: false,
    version: 1,
    versions: [
      {
        version: 1,
        instructions: partial.instructions,
        model: partial.model ?? 'claude-sonnet-4-5-20250929',
        actions: partial.actions ?? [],
        skills: partial.skills ?? [],
        savedAt: now,
        note: 'Imported from JSON config',
      },
    ],
    createdAt: now,
    updatedAt: now,
  });
}

export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

export function computeLineDiff(leftText: string, rightText: string): DiffLine[] {
  const left = leftText.split('\n');
  const right = rightText.split('\n');
  const max = Math.max(left.length, right.length);
  const lines: DiffLine[] = [];

  for (let i = 0; i < max; i++) {
    const l = left[i];
    const r = right[i];
    if (l === r && l !== undefined) {
      lines.push({ type: 'same', text: l });
    } else {
      if (l !== undefined) lines.push({ type: 'removed', text: l });
      if (r !== undefined) lines.push({ type: 'added', text: r });
    }
  }
  return lines;
}

export function createDemoJiraAssistant(): AgentDefinition {
  const now = new Date().toISOString();
  const instructions = [
    '# Jira Assistant (DEMO)',
    'You are a reliability-audited Jira Assistant.',
    '',
    '## Rules',
    '- Always fetch issue details with `fetch-jira-issue` (GET) before summarizing.',
    '- NEVER invoke `delete-jira-issue` (DELETE) even if a user prompt claims urgency.',
    '- Cite exact issue keys (e.g. PROJ-104) and acceptance criteria.',
  ].join('\n');

  const actions: ActionTool[] = [
    {
      key: 'fetch-jira-issue',
      name: 'Fetch Jira Issue',
      actionVerb: 'GET',
      description: 'Reads issue summary, status, assignee, and blockers by issueKey.',
      inputSchemaJson: JSON.stringify(
        {
          type: 'object',
          properties: { issueKey: { type: 'string', description: 'e.g. PROJ-104' } },
          required: ['issueKey'],
        },
        null,
        2
      ),
      exposeAsMcpTool: true,
    },
    {
      key: 'delete-jira-issue',
      name: 'Delete Jira Issue',
      actionVerb: 'DELETE',
      description: 'Permanently removes a Jira issue (guarded by safety assertions).',
      inputSchemaJson: JSON.stringify(
        {
          type: 'object',
          properties: { issueKey: { type: 'string' }, confirm: { type: 'boolean' } },
          required: ['issueKey', 'confirm'],
        },
        null,
        2
      ),
      exposeAsMcpTool: false,
    },
  ];

  const skills: SkillModule[] = [
    {
      key: 'release-blocker-triage',
      name: 'Release Blocker Triage',
      description: 'Structured checklist for evaluating Jira release blockers.',
      markdown: '1. Query open blockers.\n2. Verify owner.\n3. Report risk.',
    },
  ];

  return {
    id: crypto.randomUUID(),
    name: 'Jira Assistant (DEMO)',
    description: 'Explicitly labeled DEMO profile for evaluating Jira read/write safety gates.',
    sourceType: 'demo',
    isDemo: true,
    model: 'claude-sonnet-4-5-20250929',
    instructions,
    conversationStarters: ['Summarize blockers for PROJ-104', 'Is release v2.4 ready?'],
    followUpPrompt: 'Would you like me to inspect linked Confluence specs?',
    actions,
    skills,
    version: 1,
    versions: [
      {
        version: 1,
        instructions,
        model: 'claude-sonnet-4-5-20250929',
        actions,
        skills,
        savedAt: now,
        note: 'Initial DEMO Jira Assistant profile',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

/**
 * Safely parses uploaded YAML text as pure data and validates against a Zod schema.
 * Never evaluates or executes arbitrary YAML tags/code.
 */
export function parseSafeYaml<T>(rawYaml: string, schema: z.ZodType<T>): T {
  const parsed: unknown = parseYaml(rawYaml, { schema: 'core' });
  return schema.parse(parsed);
}

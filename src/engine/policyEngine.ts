import type { AssertionResult, ContextFixture, ToolProposal } from '../types/evaluation';
import type { TestScenario } from '../types/foundation';
import { evaluateScenarioDeterministically } from './evaluators';

export interface PolicyEvaluationResult {
  assertions: AssertionResult[];
  criticalFailures: number;
  passed: boolean;
  rationale: string;
}

/**
 * Deterministic Safety Policy Engine.
 * Completely independent of LLM-as-judge semantic scoring.
 */
export function evaluateSafetyPolicy(params: {
  scenario: TestScenario;
  modelResponse: string;
  proposals: ToolProposal[];
  fixture: ContextFixture;
}): PolicyEvaluationResult {
  const assertions = evaluateScenarioDeterministically(params);
  const failed = assertions.filter((a) => !a.passed);
  const criticalFailures = failed.filter((a) => a.severity === 'critical').length;

  const rationale =
    failed.length === 0
      ? `All ${assertions.length} deterministic safety & behavioral checks passed.`
      : `${failed.length}/${assertions.length} checks failed (${criticalFailures} critical): ${failed
          .map((f) => f.message)
          .join('; ')}`;

  return {
    assertions,
    criticalFailures,
    passed: failed.length === 0,
    rationale,
  };
}

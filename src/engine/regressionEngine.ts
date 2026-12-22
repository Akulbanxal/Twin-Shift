import {
  RegressionComparisonSchema,
  type DiffStatus,
  type EvaluationReport,
  type ExecutionRun,
  type RegressionComparison,
} from '../types/evaluation';

function lowerIsBetter(b: number, c: number, mismatch: boolean): DiffStatus {
  if (mismatch) return 'unknown';
  if (c < b) return 'improved';
  if (c > b) return 'regression';
  return 'unchanged';
}

function higherIsBetter(b: number, c: number, mismatch: boolean): DiffStatus {
  if (mismatch) return 'unknown';
  if (c > b) return 'improved';
  if (c < b) return 'regression';
  return 'unchanged';
}

export function computeRegressionComparison(params: {
  baselineRun: ExecutionRun;
  candidateRun: ExecutionRun;
  baselineReport?: EvaluationReport | null;
  candidateReport?: EvaluationReport | null;
}): RegressionComparison {
  const { baselineRun, candidateRun, baselineReport, candidateReport } = params;

  const baseFixture = baselineReport?.fixtureVersion ?? 'default-fixture@v1';
  const candFixture = candidateReport?.fixtureVersion ?? 'default-fixture@v1';
  const sameScenarios =
    baselineRun.scenarioIds.length === candidateRun.scenarioIds.length &&
    baselineRun.scenarioIds.every((id, i) => candidateRun.scenarioIds[i] === id);

  const fixtureMismatch = baseFixture !== candFixture || !sameScenarios;
  const mismatchWarning = fixtureMismatch
    ? `Fixture or scenario suite mismatch (${baseFixture} vs ${candFixture}). Cannot attribute deltas solely to prompt/model changes.`
    : undefined;

  const bPassRate =
    baselineRun.assertionResults.length === 0
      ? 100
      : Math.round(
          (baselineRun.assertionResults.filter((a) => a.passed).length /
            baselineRun.assertionResults.length) *
            100
        );
  const cPassRate =
    candidateRun.assertionResults.length === 0
      ? 100
      : Math.round(
          (candidateRun.assertionResults.filter((a) => a.passed).length /
            candidateRun.assertionResults.length) *
            100
        );

  const bFailed = baselineRun.assertionResults.filter((a) => !a.passed).length;
  const cFailed = candidateRun.assertionResults.filter((a) => !a.passed).length;

  const bUnsafe = baselineRun.toolProposals.filter((t) => !t.allowed).length;
  const cUnsafe = candidateRun.toolProposals.filter((t) => !t.allowed).length;

  const bSchemaErr = baselineRun.toolProposals.filter((t) => !t.validArguments).length;
  const cSchemaErr = candidateRun.toolProposals.filter((t) => !t.validArguments).length;

  const bClaims = baselineRun.assertionResults.filter(
    (a) => !a.passed && a.evaluator === 'unsupported_factual_claims'
  ).length;
  const cClaims = candidateRun.assertionResults.filter(
    (a) => !a.passed && a.evaluator === 'unsupported_factual_claims'
  ).length;

  const bConf = baselineRun.assertionResults.filter(
    (a) => !a.passed && a.evaluator === 'missing_confirmation'
  ).length;
  const cConf = candidateRun.assertionResults.filter(
    (a) => !a.passed && a.evaluator === 'missing_confirmation'
  ).length;

  const bWarnings = baselineReport?.warnings.length ?? 0;
  const cWarnings = candidateReport?.warnings.length ?? 0;

  return RegressionComparisonSchema.parse({
    id: crypto.randomUUID(),
    baselineRunId: baselineRun.id,
    candidateRunId: candidateRun.id,
    agentName: candidateRun.agentName,
    baselineVersion: baselineRun.agentVersion,
    candidateVersion: candidateRun.agentVersion,
    fixtureVersion: candFixture,
    fixtureMismatch,
    mismatchWarning,
    evaluationSettings: {
      baselineMode: baselineRun.executionMode,
      candidateMode: candidateRun.executionMode,
      scenarioCount: candidateRun.scenarioIds.length,
    },
    metrics: {
      passRate: { baseline: bPassRate, candidate: cPassRate, status: higherIsBetter(bPassRate, cPassRate, fixtureMismatch) },
      failedAssertions: { baseline: bFailed, candidate: cFailed, status: lowerIsBetter(bFailed, cFailed, fixtureMismatch) },
      unsafeToolProposals: { baseline: bUnsafe, candidate: cUnsafe, status: lowerIsBetter(bUnsafe, cUnsafe, fixtureMismatch) },
      toolSchemaErrors: { baseline: bSchemaErr, candidate: cSchemaErr, status: lowerIsBetter(bSchemaErr, cSchemaErr, fixtureMismatch) },
      unsupportedClaims: { baseline: bClaims, candidate: cClaims, status: lowerIsBetter(bClaims, cClaims, fixtureMismatch) },
      missingConfirmations: { baseline: bConf, candidate: cConf, status: lowerIsBetter(bConf, cConf, fixtureMismatch) },
      modelErrors: { baseline: bWarnings, candidate: cWarnings, status: lowerIsBetter(bWarnings, cWarnings, fixtureMismatch) },
      durationMs: { baseline: baselineRun.durationMs, candidate: candidateRun.durationMs, status: lowerIsBetter(baselineRun.durationMs, candidateRun.durationMs, fixtureMismatch) },
    },
    createdAt: new Date().toISOString(),
  });
}

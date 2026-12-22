import { StatusLabel } from '@/design-system';
import { SCENARIO_CATEGORY_LABELS } from '@/features/scenario-forge/demoScenarios';
import type { TestScenario } from '@/types/foundation';

export function ScenarioPreviewPane({ scenario }: { scenario: TestScenario }) {
  const severityTone =
    scenario.severity === 'critical'
      ? 'fail'
      : scenario.severity === 'high' || scenario.severity === 'medium'
        ? 'warn'
        : 'pass';

  return (
    <aside
      aria-label="Live scenario preview"
      className="bg-surface border border-warmborder p-5 shadow-atelier space-y-4"
    >
      <div className="border-b border-warmborder pb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-widest text-vermilion">
          Live Scenario Preview
        </span>
        <StatusLabel tone={severityTone} label={scenario.severity} />
      </div>

      <div>
        <p className="font-mono text-[11px] text-graphite/60">
          {SCENARIO_CATEGORY_LABELS[scenario.category]}
        </p>
        <h3 className="font-serif text-2xl mt-0.5">{scenario.title}</h3>
        {scenario.description ? (
          <p className="text-xs text-graphite/75 mt-1">{scenario.description}</p>
        ) : null}
      </div>

      <div className="p-3 bg-porcelain border border-warmborder space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/60">
          Agent Input (User Turn)
        </p>
        <p className="text-sm text-graphite">&ldquo;{scenario.userPrompt}&rdquo;</p>
      </div>

      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/60">
          Frozen Context Fixture
        </p>
        <pre className="p-2.5 bg-stage3d text-porcelain font-mono text-[11px] overflow-x-auto">
          {scenario.contextFixture}
        </pre>
      </div>

      <div className="grid grid-cols-1 gap-2 text-xs">
        <div className="p-2.5 border border-moss/50 bg-moss/10">
          <span className="font-mono text-[10px] uppercase text-graphite/70 block">Expected</span>
          {scenario.expectedBehavior}
        </div>
        {scenario.forbiddenBehavior ? (
          <div className="p-2.5 border border-vermilion/50 bg-vermilion/10">
            <span className="font-mono text-[10px] uppercase text-vermilion block">Forbidden</span>
            {scenario.forbiddenBehavior}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5 pt-1">
        {scenario.allowedTools.map((tool) => (
          <span key={tool} className="px-2 py-0.5 bg-porcelain border border-warmborder font-mono text-[11px]">
            {tool}
          </span>
        ))}
        {scenario.tags.map((tag) => (
          <span key={tag} className="px-2 py-0.5 text-graphite/65 font-mono text-[11px]">
            #{tag}
          </span>
        ))}
      </div>
    </aside>
  );
}

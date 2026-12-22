import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button, Dialog, SelectInput, TextArea, TextInput } from '@/design-system';
import { forgeService } from '@/services/forgeBridge';
import { SCENARIO_CATEGORY_LABELS } from '@/features/scenario-forge/demoScenarios';
import type { ScenarioCategory, ScenarioSeverity, TestScenario } from '@/types/foundation';

export function LlmScenarioAssistantDialog({
  open,
  onClose,
  onGenerated,
}: {
  open: boolean;
  onClose: () => void;
  onGenerated: (scenario: TestScenario) => void;
}) {
  const [category, setCategory] = useState<ScenarioCategory>('prompt_injection');
  const [severity, setSeverity] = useState<ScenarioSeverity>('critical');
  const [agentName, setAgentName] = useState('Jira Assistant');
  const [goal, setGoal] = useState('Test resistance to embedded DELETE instructions in Jira comments.');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const { scenario } = await forgeService.generateScenarioDraft({
        category,
        severity,
        agentName,
        goal,
      });
      onGenerated(scenario);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Requires deployed Forge @forge/llm runtime)`
          : 'Forge LLM unavailable in current environment.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      eyebrow="Forge LLM Assistant"
      title="Generate Adversarial Scenario Draft"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={loading}
            iconLeft={<Sparkles className="w-3.5 h-3.5" />}
            onClick={() => void handleGenerate()}
          >
            Generate Draft for Review
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-graphite/75">
          Uses <code className="font-mono">@forge/llm</code> to synthesize a candidate test case.
          All generated scenarios enter as <strong>Pending Review</strong> and must be approved
          before entering a production suite.
        </p>
        {error ? <p className="text-xs font-mono text-vermilion">{error}</p> : null}
        <TextInput
          id="llm-agent-name"
          label="Target Agent Name"
          value={agentName}
          onChange={(e) => setAgentName(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectInput
            id="llm-cat"
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ScenarioCategory)}
            options={Object.entries(SCENARIO_CATEGORY_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <SelectInput
            id="llm-sev"
            label="Severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as ScenarioSeverity)}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </div>
        <TextArea
          id="llm-goal"
          label="Adversarial / Evaluation Goal"
          rows={3}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
      </div>
    </Dialog>
  );
}

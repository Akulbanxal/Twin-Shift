import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ActionVerbBadge, Button, StatusLabel, TextArea, TextInput, SelectInput } from '@/design-system';
import type { ActionTool, ActionVerb, SkillModule } from '@/types/foundation';

export function ActionRegistryPanel({
  actions,
  skills,
  validationErrors,
  importErrors,
  onChangeActions,
  onChangeSkills,
}: {
  actions: ActionTool[];
  skills: SkillModule[];
  validationErrors: string[];
  importErrors: string[];
  onChangeActions: (next: ActionTool[]) => void;
  onChangeSkills: (next: SkillModule[]) => void;
}) {
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [newVerb, setNewVerb] = useState<ActionVerb>('GET');
  const [newSchema, setNewSchema] = useState('{"type":"object","properties":{}}');
  const [schemaError, setSchemaError] = useState<string | null>(null);

  function handleAddAction() {
    if (!newKey.trim() || !newName.trim()) return;
    try {
      JSON.parse(newSchema);
      setSchemaError(null);
    } catch {
      setSchemaError('Tool input schema must be valid JSON.');
      return;
    }

    onChangeActions([
      ...actions,
      {
        key: newKey.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        name: newName.trim(),
        actionVerb: newVerb,
        description: `${newVerb} action: ${newName.trim()}`,
        inputSchemaJson: newSchema,
        exposeAsMcpTool: false,
      },
    ]);
    setNewKey('');
    setNewName('');
  }

  return (
    <div className="space-y-5">
      {/* Configuration Validation */}
      <section className="bg-surface border border-warmborder p-4 shadow-atelier space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-wider text-graphite/70">
            Zod Validation
          </span>
          <StatusLabel
            tone={validationErrors.length === 0 && importErrors.length === 0 ? 'pass' : 'fail'}
            label={validationErrors.length === 0 && importErrors.length === 0 ? 'Valid' : 'Issues Found'}
          />
        </div>
        {importErrors.map((err, i) => (
          <p key={`imp-${i}`} className="text-xs font-mono text-vermilion">
            Import: {err}
          </p>
        ))}
        {validationErrors.map((err, i) => (
          <p key={`val-${i}`} className="text-xs font-mono text-vermilion">
            {err}
          </p>
        ))}
      </section>

      {/* Action Registry & Tool JSON Schemas */}
      <section className="bg-surface border border-warmborder p-4 shadow-atelier space-y-3">
        <h3 className="font-serif text-xl border-b border-warmborder pb-2">
          Action Registry ({actions.length})
        </h3>

        {actions.length === 0 ? (
          <p className="text-xs text-graphite/65">No actions registered yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {actions.map((action, idx) => (
              <li key={action.key} className="p-3 bg-porcelain border border-warmborder space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium">{action.key}</span>
                  <div className="flex items-center gap-1.5">
                    <ActionVerbBadge verb={action.actionVerb} />
                    <button
                      type="button"
                      aria-label={`Remove action ${action.key}`}
                      onClick={() => onChangeActions(actions.filter((_, i) => i !== idx))}
                      className="p-1 text-graphite/55 hover:text-vermilion"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-graphite/75">{action.description}</p>
                <pre className="p-2 bg-surface border border-warmborder font-mono text-[11px] overflow-x-auto">
                  {action.inputSchemaJson}
                </pre>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-2 border-t border-warmborder space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-graphite/65">
            Register Action / Tool Schema
          </p>
          <TextInput
            id="new-action-key"
            label="Action Key"
            mono
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="fetch-issue"
          />
          <TextInput
            id="new-action-name"
            label="Action Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Fetch Jira Issue"
          />
          <SelectInput
            id="new-action-verb"
            label="Action Verb"
            value={newVerb}
            onChange={(e) => setNewVerb(e.target.value as ActionVerb)}
            options={[
              { value: 'GET', label: 'GET' },
              { value: 'CREATE', label: 'CREATE' },
              { value: 'UPDATE', label: 'UPDATE' },
              { value: 'DELETE', label: 'DELETE' },
              { value: 'TRIGGER', label: 'TRIGGER' },
            ]}
          />
          <TextArea
            id="new-action-schema"
            label="Tool Input JSON Schema"
            rows={3}
            mono
            value={newSchema}
            onChange={(e) => setNewSchema(e.target.value)}
            error={schemaError ?? undefined}
          />
          <Button variant="secondary" size="sm" iconLeft={<Plus className="w-3.5 h-3.5" />} onClick={handleAddAction}>
            Add Action Schema
          </Button>
        </div>
      </section>

      {/* Skills */}
      <section className="bg-surface border border-warmborder p-4 shadow-atelier space-y-2.5">
        <h3 className="font-serif text-xl border-b border-warmborder pb-2">
          Rovo Skills ({skills.length})
        </h3>
        {skills.length === 0 ? (
          <p className="text-xs text-graphite/65">No skills attached.</p>
        ) : (
          <ul className="space-y-2">
            {skills.map((s, idx) => (
              <li key={s.key} className="p-2.5 bg-porcelain border border-warmborder flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium">{s.name}</p>
                  <p className="font-mono text-[11px] text-graphite/60">{s.key}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove skill ${s.key}`}
                  onClick={() => onChangeSkills(skills.filter((_, i) => i !== idx))}
                  className="p-1 text-graphite/55 hover:text-vermilion"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

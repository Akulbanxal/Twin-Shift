import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { forgeService } from '@/services/forgeBridge';
import { useAppState } from '@/hooks/useAppState';
import { Button, TextArea, TextInput, useToast } from '@/design-system';
import type { AgentDefinition } from '@/types/foundation';

export function NewAgentPage() {
  const { refreshAll } = useAppState();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [model, setModel] = useState('claude-sonnet-4-5-20250929');
  const [instructions, setInstructions] = useState(
    '# System Instructions\nAlways verify read-only Jira context before proposing changes.'
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const def: AgentDefinition = {
        id: crypto.randomUUID(),
        name: name.trim(),
        description: description.trim(),
        sourceType: 'manual',
        isDemo: false,
        model,
        instructions,
        conversationStarters: [],
        actions: [],
        skills: [],
        version: 1,
        versions: [
          {
            version: 1,
            instructions,
            model,
            actions: [],
            skills: [],
            savedAt: now,
            note: 'Created via New Agent wizard',
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      await forgeService.saveAgentDefinition(def);
      await refreshAll();
      pushToast({ tone: 'pass', title: `Created "${def.name}"` });
      navigate('/agents');
    } catch (err) {
      pushToast({
        tone: 'fail',
        title: 'Create failed',
        description: err instanceof Error ? err.message : 'Unable to save AgentDefinition',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <header className="border-b border-warmborder pb-4">
        <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
          Agent Studio · New Profile
        </p>
        <h2 className="font-serif text-4xl mt-1">Register Agent Twin</h2>
      </header>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4"
      >
        <TextInput
          id="new-agent-name"
          label="Twin Name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Release Readiness Auditor"
        />
        <TextInput
          id="new-agent-desc"
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Responsibilities and safety boundaries..."
        />
        <TextInput
          id="new-agent-model"
          label="Forge LLM Model"
          mono
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
        <TextArea
          id="new-agent-instructions"
          label="Initial Instructions"
          rows={6}
          mono
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" variant="primary" loading={submitting}>
            Save Agent Twin
          </Button>
          <Button variant="secondary" onClick={() => navigate('/agents')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

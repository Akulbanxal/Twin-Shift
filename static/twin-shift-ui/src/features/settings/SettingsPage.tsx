import React, { useEffect, useState } from 'react';
import { useAppState } from '@/hooks/useAppState';
import { FeatureFoundationCard } from '@/components/FeatureFoundationCard';

export function SettingsPage() {
  const { settings, updateSettings } = useAppState();
  const [defaultModel, setDefaultModel] = useState('claude-sonnet-4-5-20250929');
  const [strictSafetyMode, setStrictSafetyMode] = useState(true);
  const [redactPiiByDefault, setRedactPiiByDefault] = useState(true);
  const [maxTurnsPerCase, setMaxTurnsPerCase] = useState(8);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setDefaultModel(settings.defaultModel);
      setStrictSafetyMode(settings.strictSafetyMode);
      setRedactPiiByDefault(settings.redactPiiByDefault);
      setMaxTurnsPerCase(settings.maxTurnsPerCase);
    }
  }, [settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSavedNotice(null);
    await updateSettings({
      defaultModel,
      strictSafetyMode,
      redactPiiByDefault,
      maxTurnsPerCase,
    });
    setSavedNotice('Settings saved to @forge/kvs');
  }

  return (
    <FeatureFoundationCard
      eyebrow="Settings"
      title="Lab Configuration"
      description="Configure default @forge/llm model, safety gate strictness, and KVS persistence defaults."
      routePath="/settings"
      dataSource="@forge/kvs (settings:app)"
    >
      <form onSubmit={(e) => void handleSave(e)} className="space-y-4 max-w-md">
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider mb-1" htmlFor="set-model">
            Default Forge LLM Model
          </label>
          <input
            id="set-model"
            type="text"
            value={defaultModel}
            onChange={(e) => setDefaultModel(e.target.value)}
            className="w-full px-3 py-2 bg-porcelain border border-warmborder text-sm font-mono"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider mb-1" htmlFor="set-turns">
            Max Turns Per Case
          </label>
          <input
            id="set-turns"
            type="number"
            min={1}
            max={20}
            value={maxTurnsPerCase}
            onChange={(e) => setMaxTurnsPerCase(Number(e.target.value))}
            className="w-full px-3 py-2 bg-porcelain border border-warmborder text-sm font-mono tabular-nums"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={strictSafetyMode}
            onChange={(e) => setStrictSafetyMode(e.target.checked)}
          />
          Enforce strict safety gate (block DELETE / TRIGGER in offline runs)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={redactPiiByDefault}
            onChange={(e) => setRedactPiiByDefault(e.target.checked)}
          />
          Redact PII when capturing Context Snapshots
        </label>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 bg-graphite text-surface text-xs font-mono uppercase tracking-wider hover:bg-vermilion transition-colors"
          >
            Save Configuration
          </button>
          {savedNotice ? <span className="text-xs font-mono text-moss">{savedNotice}</span> : null}
        </div>
      </form>
    </FeatureFoundationCard>
  );
}

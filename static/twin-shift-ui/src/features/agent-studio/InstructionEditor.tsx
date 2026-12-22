import { useState } from 'react';
import { Code2, Eye } from 'lucide-react';

function renderHighlightedLine(line: string, idx: number) {
  const isHeading = line.startsWith('#');
  const isBullet = line.trimStart().startsWith('- ') || /^\d+\./.test(line.trimStart());
  const hasDangerWord = /\b(NEVER|DELETE|FORBIDDEN|MUST NOT)\b/.test(line);

  return (
    <div key={idx} className="flex gap-3 leading-6">
      <span className="w-7 shrink-0 text-right select-none text-graphite/35 tabular-nums">
        {idx + 1}
      </span>
      <span
        className={`flex-1 whitespace-pre-wrap break-words ${
          isHeading
            ? 'font-semibold text-vermilion'
            : hasDangerWord
              ? 'text-graphite font-medium underline decoration-vermilion/60'
              : isBullet
                ? 'text-graphite/90'
                : 'text-graphite/80'
        }`}
      >
        {line || ' '}
      </span>
    </div>
  );
}

export function InstructionEditor({
  value,
  onChange,
  isDirty,
  autosaveLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  isDirty: boolean;
  autosaveLabel: string;
}) {
  const [mode, setMode] = useState<'edit' | 'highlight'>('edit');
  const lines = value.split('\n');

  return (
    <div className="bg-surface border border-warmborder shadow-atelier flex flex-col">
      <div className="px-4 py-2.5 border-b border-warmborder flex flex-wrap items-center justify-between gap-2 bg-porcelain/45">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono border transition-colors ${
              mode === 'edit'
                ? 'bg-graphite text-surface border-graphite'
                : 'bg-surface text-graphite/75 border-warmborder'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('highlight')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono border transition-colors ${
              mode === 'highlight'
                ? 'bg-graphite text-surface border-graphite'
                : 'bg-surface text-graphite/75 border-warmborder'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Syntax Highlight</span>
          </button>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-graphite/65">
          <span className="tabular-nums">{lines.length} lines</span>
          <span className={isDirty ? 'text-vermilion' : 'text-moss'}>
            {isDirty ? 'Unsaved version changes' : autosaveLabel}
          </span>
        </div>
      </div>

      {mode === 'edit' ? (
        <textarea
          aria-label="Agent instructions editor"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={18}
          spellCheck={false}
          className="w-full p-4 bg-surface font-mono text-xs leading-6 text-graphite focus:outline-none resize-y"
          placeholder="Write agent system instructions or Markdown rules..."
        />
      ) : (
        <div
          aria-label="Syntax highlighted instructions"
          className="p-4 bg-surface font-mono text-xs min-h-[432px] max-h-[540px] overflow-y-auto"
        >
          {lines.map((line, idx) => renderHighlightedLine(line, idx))}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Dialog } from '@/design-system';
import { computeLineDiff } from '@/features/agent-studio/manifestImporter';
import type { AgentVersionSnapshot } from '@/types/foundation';

export function VersionCompareDialog({
  open,
  onClose,
  versions,
}: {
  open: boolean;
  onClose: () => void;
  versions: AgentVersionSnapshot[];
}) {
  const [leftVer, setLeftVer] = useState<number>(versions[0]?.version ?? 1);
  const [rightVer, setRightVer] = useState<number>(versions[versions.length - 1]?.version ?? 1);

  const leftSnap = versions.find((v) => v.version === leftVer) ?? versions[0];
  const rightSnap = versions.find((v) => v.version === rightVer) ?? versions[versions.length - 1];

  const diffLines = useMemo(() => {
    if (!leftSnap || !rightSnap) return [];
    return computeLineDiff(leftSnap.instructions, rightSnap.instructions);
  }, [leftSnap, rightSnap]);

  return (
    <Dialog open={open} onClose={onClose} eyebrow="Version Diff" title="Compare Agent Versions">
      {versions.length < 2 ? (
        <p className="text-sm text-graphite/75">
          Save at least two versions of this Agent Twin to compare instruction and action diffs.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-mono">
              Baseline
              <select
                value={leftVer}
                onChange={(e) => setLeftVer(Number(e.target.value))}
                className="mt-1 w-full px-2 py-1.5 bg-porcelain border border-warmborder"
              >
                {versions.map((v) => (
                  <option key={v.version} value={v.version}>
                    v{v.version}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-mono">
              Candidate
              <select
                value={rightVer}
                onChange={(e) => setRightVer(Number(e.target.value))}
                className="mt-1 w-full px-2 py-1.5 bg-porcelain border border-warmborder"
              >
                {versions.map((v) => (
                  <option key={v.version} value={v.version}>
                    v{v.version}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="max-h-72 overflow-y-auto border border-warmborder bg-porcelain p-3 font-mono text-xs space-y-0.5">
            {diffLines.map((line, i) => (
              <div
                key={i}
                className={`px-1.5 ${
                  line.type === 'added'
                    ? 'bg-moss/20 text-graphite'
                    : line.type === 'removed'
                      ? 'bg-vermilion/15 text-vermilion'
                      : 'text-graphite/75'
                }`}
              >
                <span className="inline-block w-4 select-none">
                  {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                </span>
                {line.text || ' '}
              </div>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
}

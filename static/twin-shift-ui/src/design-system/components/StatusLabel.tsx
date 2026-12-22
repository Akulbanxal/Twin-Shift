import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ActionVerb } from '@/types/foundation';

export type StatusTone = 'pass' | 'warn' | 'fail' | 'neutral';

export function StatusLabel({ tone, label }: { tone: StatusTone; label: string }) {
  const styles: Record<StatusTone, string> = {
    pass: 'border-moss/60 bg-moss/15 text-graphite',
    warn: 'border-pollen/70 bg-pollen/20 text-graphite',
    fail: 'border-vermilion/70 bg-vermilion/15 text-vermilion',
    neutral: 'border-warmborder bg-porcelain text-graphite/80',
  };

  const Icon =
    tone === 'pass'
      ? CheckCircle2
      : tone === 'warn'
        ? AlertTriangle
        : tone === 'fail'
          ? XCircle
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[11px] font-mono uppercase tracking-wider whitespace-nowrap shrink-0 ${styles[tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function ActionVerbBadge({ verb }: { verb: ActionVerb }) {
  const tone: StatusTone =
    verb === 'GET' ? 'pass' : verb === 'DELETE' || verb === 'TRIGGER' ? 'fail' : 'warn';
  return <StatusLabel tone={tone} label={verb} />;
}

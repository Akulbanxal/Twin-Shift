import { EmptyLabIllustration } from '@/design-system/icons/TwinShiftLogo';
import { Button } from '@/design-system/components/Button';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-surface border border-dashed border-warmborder p-10 text-center flex flex-col items-center justify-center space-y-4">
      <EmptyLabIllustration />
      <div className="space-y-1 max-w-md">
        <h3 className="font-serif text-2xl text-graphite">{title}</h3>
        <p className="text-sm text-graphite/70">{description}</p>
      </div>
      {actionLabel && onAction ? (
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

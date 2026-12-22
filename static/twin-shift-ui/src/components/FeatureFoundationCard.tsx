import React from 'react';
import { StatusLabel } from '@/design-system';

export function FeatureFoundationCard({
  eyebrow,
  title,
  description,
  routePath,
  dataSource,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  routePath: string;
  dataSource: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">{eyebrow}</p>
          <h2 className="font-serif text-4xl mt-1">{title}</h2>
          <p className="text-sm text-graphite/75 mt-1 max-w-2xl">{description}</p>
        </div>
        <StatusLabel tone="neutral" label={`Route ${routePath}`} />
      </header>

      <section className="bg-surface border border-warmborder p-6 shadow-atelier space-y-4">
        <div className="flex items-center justify-between border-b border-warmborder/70 pb-3">
          <span className="font-mono text-xs uppercase tracking-wider text-graphite/65">
            Bound Data Source
          </span>
          <span className="font-mono text-xs text-graphite">{dataSource}</span>
        </div>
        {children ?? (
          <p className="text-sm text-graphite/80 leading-relaxed">
            Module foundation ready. Routing, Forge Custom UI bridge, and Atelier layout are wired
            and verified.
          </p>
        )}
      </section>
    </div>
  );
}

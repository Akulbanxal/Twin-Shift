import React from 'react';
import { motion } from 'framer-motion';

export interface TabItem {
  id: string;
  label: string;
  badge?: string;
}

export function Tabs({
  items,
  activeId,
  onChange,
  ariaLabel = 'Section tabs',
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}) {
  function handleKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = items[(index + 1) % items.length];
      if (next) onChange(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = items[(index - 1 + items.length) % items.length];
      if (prev) onChange(prev.id);
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex items-center gap-1 border-b border-warmborder overflow-x-auto"
    >
      {items.map((item, idx) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-colors ${
              isActive ? 'text-graphite font-medium' : 'text-graphite/60 hover:text-graphite'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <span>{item.label}</span>
              {item.badge ? (
                <span className="px-1.5 py-0.5 text-[10px] bg-porcelain border border-warmborder tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </span>
            {isActive ? (
              <motion.span
                layoutId="atelier-tab-indicator"
                className="absolute left-0 right-0 bottom-0 h-[2px] bg-vermilion"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

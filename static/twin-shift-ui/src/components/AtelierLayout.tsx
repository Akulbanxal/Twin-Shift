import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Bot,
  Box,
  Database,
  FileBarChart,
  FlaskConical,
  GitCompare,
  Menu,
  Play,
  Settings,
  X,
} from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { PageTransition, StatusLabel, TwinShiftLogo } from '@/design-system';
import { TopBar } from '@/components/TopBar';

const NAV_GROUPS = [
  {
    title: 'Laboratory',
    items: [
      { to: '/overview', label: 'Command Center', icon: Activity },
      { to: '/agents', label: 'Agent Studio', icon: Bot },
      { to: '/scenarios', label: 'Scenario Forge', icon: FlaskConical },
      { to: '/arena', label: 'Test Arena', icon: Play },
      { to: '/runs', label: 'Flight Recorder', icon: Box },
    ],
  },
  {
    title: 'Verification & Context',
    items: [
      { to: '/regression', label: 'Regression Arena', icon: GitCompare },
      { to: '/context', label: 'Context Foundry', icon: Database },
      { to: '/reports', label: 'Reports', icon: FileBarChart },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function AtelierLayout({ children }: { children: React.ReactNode }) {
  const { health, loading, error } = useAppState();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarContent = (
    <>
      <div>
        <div className="px-5 py-5 border-b border-warmborder flex items-center justify-between">
          <div>
            <TwinShiftLogo />
            <p className="text-xs text-graphite/70 mt-2 italic">
              Test the behaviour. Trust the deployment.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="md:hidden p-1 text-graphite/70 hover:text-graphite"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Primary" className="p-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2.5 mb-1.5 font-mono text-[11px] uppercase tracking-widest text-graphite/55">
                {group.title}
              </p>
              <ul className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 text-sm transition-colors border ${
                          isActive
                            ? 'bg-porcelain border-warmborder text-graphite font-medium'
                            : 'border-transparent text-graphite/75 hover:text-graphite hover:bg-porcelain/60'
                        }`
                      }
                    >
                      <Icon
                        className="w-4 h-4 shrink-0 text-vermilion"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-warmborder text-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-graphite/60">
            Resolver
          </span>
          {loading ? (
            <StatusLabel tone="neutral" label="Connecting" />
          ) : error || !health ? (
            <StatusLabel tone="warn" label="Offline" />
          ) : (
            <StatusLabel
              tone={health.kvsAvailable ? 'pass' : 'warn'}
              label={health.kvsAvailable ? 'Forge Ready' : 'KVS Degraded'}
            />
          )}
        </div>
        {health?.runtime ? (
          <p className="font-mono text-[11px] text-graphite/60 tabular-nums">
            Runtime {health.runtime}
          </p>
        ) : null}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-porcelain text-graphite flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 bg-surface border-r border-warmborder flex-col justify-between sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-graphite/35"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 bg-surface border-r border-warmborder flex flex-col justify-between h-full">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center md:block">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
            className="md:hidden h-14 px-3 bg-surface border-b border-r border-warmborder text-graphite"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <TopBar />
          </div>
        </div>

        <main className="flex-1">
          <PageTransition>
            <div className="max-w-6xl mx-auto p-6 md:p-10">{children}</div>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

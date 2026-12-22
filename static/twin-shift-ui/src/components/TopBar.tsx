import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Search, User } from 'lucide-react';
import { useAppState } from '@/hooks/useAppState';
import { StatusLabel } from '@/design-system';

const ROUTE_LABELS: Record<string, string> = {
  '/overview': 'Command Center',
  '/agents': 'Agent Studio',
  '/agents/new': 'Agent Studio / New Twin',
  '/scenarios': 'Scenario Forge',
  '/arena': 'Test Arena',
  '/runs': 'Flight Recorder',
  '/regression': 'Regression Arena',
  '/context': 'Context Foundry',
  '/reports': 'Reports',
  '/settings': 'Settings',
  '/design-system': 'Design System',
};

const QUICK_ROUTES = [
  { label: 'Command Center', path: '/overview' },
  { label: 'Agent Studio', path: '/agents' },
  { label: 'Create Agent Twin', path: '/agents/new' },
  { label: 'Scenario Forge', path: '/scenarios' },
  { label: 'Test Arena', path: '/arena' },
  { label: 'Flight Recorder', path: '/runs' },
  { label: 'Regression Arena', path: '/regression' },
  { label: 'Context Foundry', path: '/context' },
  { label: 'Reports', path: '/reports' },
  { label: 'Settings', path: '/settings' },
];

export function TopBar() {
  const {
    health,
    agents,
    demoMode,
    enterDemoMode,
    exitDemoMode,
    workspaceName,
    notifications,
    markAllNotificationsRead,
  } = useAppState();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const breadcrumb = useMemo(() => {
    if (location.pathname.startsWith('/runs/')) {
      return `Flight Recorder / ${location.pathname.replace('/runs/', '')}`;
    }
    return ROUTE_LABELS[location.pathname] ?? 'Command Center';
  }, [location.pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const routeHits = QUICK_ROUTES.filter((r) => r.label.toLowerCase().includes(q)).map((r) => ({
      id: r.path,
      label: r.label,
      meta: 'Module',
      path: r.path,
    }));
    const agentHits = agents
      .filter((a) => a.name.toLowerCase().includes(q))
      .map((a) => ({
        id: a.id,
        label: a.name,
        meta: `Agent v${a.version}`,
        path: '/agents',
      }));
    return [...agentHits, ...routeHits].slice(0, 6);
  }, [searchQuery, agents]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="h-14 bg-surface border-b border-warmborder px-4 md:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left: Breadcrumb & Workspace Selector */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-mono text-xs text-graphite/60 truncate whitespace-nowrap hidden sm:inline">
          <span className="hidden xl:inline">TWIN-SHIFT / </span>
          <strong className="text-graphite font-medium">{breadcrumb}</strong>
        </span>

        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setWorkspaceMenuOpen((o) => !o)}
            aria-expanded={workspaceMenuOpen}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-porcelain border border-warmborder text-xs font-mono text-graphite hover:border-graphite transition-colors whitespace-nowrap"
          >
            <span className="truncate max-w-[125px] xl:max-w-[165px]">{workspaceName}</span>
            <ChevronDown className="w-3.5 h-3.5 text-graphite/60 shrink-0" aria-hidden="true" />
          </button>

          {workspaceMenuOpen ? (
            <div className="absolute left-0 mt-1.5 w-64 bg-surface border border-graphite shadow-elevated p-1.5 z-40">
              <button
                type="button"
                onClick={() => {
                  exitDemoMode();
                  setWorkspaceMenuOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 text-xs font-mono transition-colors ${
                  !demoMode ? 'bg-porcelain text-graphite font-medium' : 'hover:bg-porcelain/60'
                }`}
              >
                Atlassian Cloud Site (Live KVS)
              </button>
              <button
                type="button"
                onClick={() => {
                  enterDemoMode();
                  setWorkspaceMenuOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 text-xs font-mono transition-colors ${
                  demoMode ? 'bg-porcelain text-graphite font-medium' : 'hover:bg-porcelain/60'
                }`}
              >
                Sample Reliability Lab (Fixture)
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Right: Environment, Search, Notifications, Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden lg:block shrink-0">
          <StatusLabel
            tone={demoMode ? 'warn' : health?.kvsAvailable ? 'pass' : 'neutral'}
            label={demoMode ? 'Demo Fixture' : health?.kvsAvailable ? 'Offline Sandbox' : 'Local Preview'}
          />
        </div>

        {/* Global Search */}
        <div className="relative w-36 sm:w-44 xl:w-56">
          <Search
            className="w-3.5 h-3.5 text-graphite/50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Global search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search agents, routes…"
            className="w-full pl-8 pr-2.5 py-1.5 bg-porcelain border border-warmborder text-xs text-graphite placeholder:text-graphite/45 focus:border-graphite"
          />
          {searchFocused && searchResults.length > 0 ? (
            <ul className="absolute right-0 mt-1.5 w-64 bg-surface border border-graphite shadow-elevated divide-y divide-warmborder/60 z-40">
              {searchResults.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseDown={() => {
                      navigate(item.path);
                      setSearchQuery('');
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-porcelain"
                  >
                    <span className="font-medium text-graphite">{item.label}</span>
                    <span className="font-mono text-[10px] uppercase text-graphite/55">
                      {item.meta}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="relative p-1.5 border border-warmborder bg-porcelain hover:border-graphite transition-colors"
          >
            <Bell className="w-4 h-4 text-graphite" strokeWidth={1.5} />
            {unreadCount > 0 ? (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-vermilion rounded-full" />
            ) : null}
          </button>

          {notifOpen ? (
            <div className="absolute right-0 mt-1.5 w-80 bg-surface border border-graphite shadow-elevated p-4 z-40 space-y-3">
              <div className="flex items-center justify-between border-b border-warmborder pb-2">
                <span className="font-mono text-xs uppercase tracking-wider">Notifications</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="font-mono text-[11px] text-vermilion hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <ul className="space-y-2.5">
                {notifications.map((n) => (
                  <li key={n.id} className="text-xs space-y-0.5">
                    <p className="font-medium text-graphite">{n.title}</p>
                    <p className="text-graphite/70">{n.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            aria-label="User profile"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="p-1.5 border border-warmborder bg-porcelain hover:border-graphite transition-colors"
          >
            <User className="w-4 h-4 text-graphite" strokeWidth={1.5} />
          </button>

          {profileOpen ? (
            <div className="absolute right-0 mt-1.5 w-64 bg-surface border border-graphite shadow-elevated p-4 z-40 space-y-2.5 text-xs">
              <p className="font-mono uppercase tracking-wider text-graphite/60 text-[10px]">
                Forge Principal
              </p>
              <p className="font-medium text-graphite">
                {health?.siteUrl ?? 'Local Lab Session'}
              </p>
              <p className="font-mono text-[11px] text-graphite/65">
                Runtime: {health?.runtime ?? 'Browser Preview'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/settings');
                }}
                className="w-full mt-2 px-3 py-1.5 bg-graphite text-surface font-mono uppercase tracking-wider text-[11px] hover:bg-vermilion transition-colors"
              >
                Open Lab Settings
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

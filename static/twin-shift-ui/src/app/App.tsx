import { useEffect, useState } from 'react';
import {
  MemoryRouter,
  Navigate,
  type NavigationType,
  Route,
  Router,
  Routes,
} from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AtelierLayout } from '@/components/AtelierLayout';
import { AppStateProvider } from '@/state/AppStateContext';
import { CommandCenterPage } from '@/features/command-center/CommandCenterPage';
import { AgentStudioPage } from '@/features/agent-studio/AgentStudioPage';
import { NewAgentPage } from '@/features/agent-studio/NewAgentPage';
import { ScenarioForgePage } from '@/features/scenario-forge/ScenarioForgePage';
import { TestArenaPage } from '@/features/test-arena/TestArenaPage';
import { FlightRecorderPage } from '@/features/flight-recorder/FlightRecorderPage';
import { RegressionArenaPage } from '@/features/regression-arena/RegressionArenaPage';
import { ContextFoundryPage } from '@/features/context-foundry/ContextFoundryPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { DesignSystemPage } from '@/features/design-system/DesignSystemPage';
import { ToastProvider } from '@/design-system';
import { hasForgeBridge, loadForgeBridge } from '@/lib/forgeBridgeLoader';

interface ForgeHistoryLike {
  action: unknown;
  location: { pathname: string; search: string; hash: string; state: unknown; key: string };
  push: (to: unknown, state?: unknown) => void;
  replace: (to: unknown, state?: unknown) => void;
  go: (delta: number) => void;
  createHref: (to: unknown) => string;
  listen: (listener: (location: ForgeHistoryLike['location'], action: unknown) => void) => () => void;
}

function AppRoutes() {
  return (
    <AtelierLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<CommandCenterPage />} />
        <Route path="/agents" element={<AgentStudioPage />} />
        <Route path="/agents/new" element={<NewAgentPage />} />
        <Route path="/scenarios" element={<ScenarioForgePage />} />
        <Route path="/arena" element={<TestArenaPage />} />
        <Route path="/runs" element={<FlightRecorderPage />} />
        <Route path="/runs/:id" element={<FlightRecorderPage />} />
        <Route path="/regression" element={<RegressionArenaPage />} />
        <Route path="/context" element={<ContextFoundryPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/design-system" element={<DesignSystemPage />} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Routes>
    </AtelierLayout>
  );
}

export function App() {
  const isForgeIframe = hasForgeBridge();
  const [history, setHistory] = useState<ForgeHistoryLike | null>(null);
  const [historyState, setHistoryState] = useState<{
    action: NavigationType;
    location: ForgeHistoryLike['location'];
  } | null>(null);
  const [useFallbackRouter, setUseFallbackRouter] = useState<boolean>(!isForgeIframe);

  useEffect(() => {
    if (!isForgeIframe) {
      return;
    }
    let mounted = true;
    loadForgeBridge()
      .then((bridge) => {
        if (!bridge) {
          if (mounted) setUseFallbackRouter(true);
          return null;
        }
        return bridge.view.createHistory();
      })
      .then((hist) => {
        if (!mounted || !hist) return;
        const typedHist = hist as unknown as ForgeHistoryLike;
        setHistory(typedHist);
        setHistoryState({
          action: typedHist.action as unknown as NavigationType,
          location: typedHist.location,
        });
        typedHist.listen((location, action) => {
          setHistoryState({
            action: action as unknown as NavigationType,
            location,
          });
        });
      })
      .catch(() => {
        if (mounted) setUseFallbackRouter(true);
      });

    return () => {
      mounted = false;
    };
  }, [isForgeIframe]);

  const content = (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AppStateProvider>
            {useFallbackRouter ? (
              <MemoryRouter
                initialEntries={['/overview']}
                future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
              >
                <AppRoutes />
              </MemoryRouter>
            ) : history && historyState ? (
              <Router
                navigator={history}
                navigationType={historyState.action}
                location={historyState.location}
                future={{ v7_relativeSplatPath: true }}
              >
                <AppRoutes />
              </Router>
            ) : (
              <div className="min-h-screen bg-porcelain text-graphite flex items-center justify-center font-mono text-xs uppercase tracking-widest">
                Initializing Forge Bridge…
              </div>
            )}
          </AppStateProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );

  return content;
}

export default App;

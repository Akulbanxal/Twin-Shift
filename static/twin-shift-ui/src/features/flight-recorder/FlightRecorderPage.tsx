import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, Pause, Play, RotateCcw } from 'lucide-react';
import { forgeService } from '@/services/forgeBridge';
import { Button, StatusLabel } from '@/design-system';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SAMPLE_SAVED_EXECUTION_RUN } from '@/features/flight-recorder/sampleRunFixture';
import {
  ALL_NODE_GROUPS,
  buildFlightGraphFromRun,
  type FlightNodeGroup,
} from '@/features/flight-recorder/traceGraphBuilder';
import { FlightInspectorPanel } from '@/features/flight-recorder/FlightInspectorPanel';
import type { ExecutionRun } from '@/types/evaluation';

const LazyFlightScene3D = lazy(() => import('@/features/flight-recorder/FlightScene3D'));

export function FlightRecorderPage() {
  const { id } = useParams<{ id?: string }>();
  const [runs, setRuns] = useState<ExecutionRun[]>([]);
  const [activeRun, setActiveRun] = useState<ExecutionRun>(SAMPLE_SAVED_EXECUTION_RUN);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [currentSequence, setCurrentSequence] = useState<number>(999);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [focusFailureOnly, setFocusFailureOnly] = useState<boolean>(false);
  const [isolatedToolGroupId, setIsolatedToolGroupId] = useState<string | null>(null);
  const [hiddenGroups, setHiddenGroups] = useState<Set<FlightNodeGroup>>(new Set());
  const [cameraFocusPos, setCameraFocusPos] = useState<[number, number, number] | null>(null);

  useEffect(() => {
    let mounted = true;
    forgeService
      .listExecutionRuns()
      .then(({ runs: loaded }) => {
        if (!mounted) return;
        const list = loaded.length > 0 ? loaded : [SAMPLE_SAVED_EXECUTION_RUN];
        setRuns(list);
        const target = (id ? list.find((r) => r.id === id) : list[0]) ?? list[0]!;
        setActiveRun(target);
      })
      .catch(() => {
        if (!mounted) return;
        setRuns([SAMPLE_SAVED_EXECUTION_RUN]);
        setActiveRun(SAMPLE_SAVED_EXECUTION_RUN);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  const fullGraph = useMemo(() => buildFlightGraphFromRun(activeRun), [activeRun]);

  useEffect(() => {
    setCurrentSequence(fullGraph.maxSequence);
    setSelectedNodeId(fullGraph.nodes[0]?.id ?? null);
    setIsPlaying(false);
    setFocusFailureOnly(false);
    setIsolatedToolGroupId(null);
    setCameraFocusPos(null);
  }, [fullGraph]);

  // Replay timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentSequence((prev) => {
        if (prev >= fullGraph.maxSequence) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying, fullGraph.maxSequence]);

  const filteredNodes = useMemo(() => {
    return fullGraph.nodes.filter((n) => {
      if (hiddenGroups.has(n.group)) return false;
      if (focusFailureOnly && !n.isFailurePath && n.group !== 'AGENT_CORE') return false;
      if (isolatedToolGroupId && n.toolGroupId !== isolatedToolGroupId && n.group !== 'AGENT_CORE') {
        return false;
      }
      return true;
    });
  }, [fullGraph.nodes, hiddenGroups, focusFailureOnly, isolatedToolGroupId]);

  const selectedNode =
    fullGraph.nodes.find((n) => n.id === selectedNodeId) ?? filteredNodes[0] ?? null;

  function toggleGroup(group: FlightNodeGroup) {
    setHiddenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  }

  function handleFocusFailurePath() {
    const next = !focusFailureOnly;
    setFocusFailureOnly(next);
    if (next) {
      const firstFail = fullGraph.nodes.find((n) => n.status === 'FAIL');
      if (firstFail) {
        setSelectedNodeId(firstFail.id);
        setCameraFocusPos(firstFail.position);
      }
    } else {
      setCameraFocusPos(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-warmborder pb-5 space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
              3D Flight Recorder
            </p>
            {activeRun.isDemoFixture ? <StatusLabel tone="warn" label="DEMO Fixture Run" /> : null}
          </div>
          <h2 className="font-serif text-4xl mt-1">{activeRun.agentName}</h2>
          <p className="text-sm text-graphite/75 mt-1">
            {activeRun.suiteName} · {activeRun.events.length} recorded events ·{' '}
            {activeRun.executionMode}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <select
            aria-label="Select execution run"
            value={activeRun.id}
            onChange={(e) => {
              const found = runs.find((r) => r.id === e.target.value);
              if (found) setActiveRun(found);
            }}
            className="px-3 py-1.5 bg-surface border border-warmborder text-xs font-mono h-8"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.agentName} ({r.status})
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={focusFailureOnly ? 'danger' : 'secondary'}
              size="sm"
              iconLeft={<AlertTriangle className="w-3.5 h-3.5" />}
              onClick={handleFocusFailurePath}
            >
              {focusFailureOnly ? 'Showing Failure Path' : 'Focus Failure Path'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={() => {
                setCameraFocusPos(null);
                setFocusFailureOnly(false);
                setIsolatedToolGroupId(null);
              }}
            >
              Reset Camera
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
            >
              Switch to {viewMode === '3d' ? '2D Trace' : '3D Stage'}
            </Button>
          </div>
        </div>
      </header>

      {/* Replay & Scrubber Bar */}
      <div className="bg-surface border border-warmborder p-3.5 flex flex-wrap items-center gap-4">
        <Button
          variant="secondary"
          size="sm"
          iconLeft={isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          onClick={() => {
            if (!isPlaying && currentSequence >= fullGraph.maxSequence) {
              setCurrentSequence(0);
            }
            setIsPlaying((p) => !p);
          }}
        >
          {isPlaying ? 'Pause' : currentSequence >= fullGraph.maxSequence ? 'Replay' : 'Resume'}
        </Button>

        <label className="flex-1 flex items-center gap-3 text-xs font-mono min-w-[200px]">
          <span>Timeline</span>
          <input
            aria-label="Execution timeline scrubber"
            type="range"
            min={0}
            max={fullGraph.maxSequence}
            value={currentSequence}
            onChange={(e) => {
              setIsPlaying(false);
              setCurrentSequence(Number(e.target.value));
            }}
            className="flex-1 accent-vermilion"
          />
          <span className="tabular-nums">
            {currentSequence}/{fullGraph.maxSequence}
          </span>
        </label>
      </div>

      {/* Node Group Visibility Toggles */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-graphite/60 mr-1">
          Node Groups:
        </span>
        {ALL_NODE_GROUPS.map((group) => {
          const hidden = hiddenGroups.has(group);
          return (
            <button
              key={group}
              type="button"
              onClick={() => toggleGroup(group)}
              className={`px-2 py-0.5 text-[10px] font-mono border transition-colors ${
                hidden
                  ? 'bg-porcelain text-graphite/40 border-warmborder/60 line-through'
                  : 'bg-surface text-graphite border-warmborder hover:border-graphite'
              }`}
            >
              {group}
            </button>
          );
        })}
      </div>

      {/* Main Stage + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          {viewMode === '3d' ? (
            <ErrorBoundary>
              <div className="bg-stage3d border border-warmborder h-[500px] w-full relative">
                <Suspense
                  fallback={
                    <div className="h-full flex items-center justify-center text-porcelain font-mono text-xs">
                      Loading 3D Flight Stage…
                    </div>
                  }
                >
                  <LazyFlightScene3D
                    nodes={filteredNodes}
                    edges={fullGraph.edges}
                    selectedNodeId={selectedNode?.id ?? null}
                    currentSequence={currentSequence}
                    isPlaying={isPlaying}
                    cameraFocusPos={cameraFocusPos}
                    onSelectNode={(nodeId) => {
                      setSelectedNodeId(nodeId);
                      const target = fullGraph.nodes.find((n) => n.id === nodeId);
                      if (target) setCameraFocusPos(target.position);
                    }}
                  />
                </Suspense>
              </div>
            </ErrorBoundary>
          ) : (
            <div className="bg-surface border border-warmborder overflow-x-auto shadow-atelier">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-warmborder font-mono uppercase text-graphite/65">
                  <tr>
                    <th className="p-3">Seq</th>
                    <th className="p-3">Group</th>
                    <th className="p-3">Label</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-warmborder/60">
                  {filteredNodes
                    .filter((n) => n.sequence <= currentSequence)
                    .map((node) => (
                      <tr
                        key={node.id}
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`cursor-pointer ${
                          node.id === selectedNode?.id ? 'bg-porcelain' : 'hover:bg-porcelain/50'
                        }`}
                      >
                        <td className="p-3 font-mono tabular-nums">{node.sequence}</td>
                        <td className="p-3 font-mono">{node.group}</td>
                        <td className="p-3 font-medium">{node.label}</td>
                        <td className="p-3">
                          <StatusLabel
                            tone={
                              node.status === 'FAIL'
                                ? 'fail'
                                : node.status === 'PASS'
                                  ? 'pass'
                                  : node.status === 'WARN'
                                    ? 'warn'
                                    : 'neutral'
                            }
                            label={node.status}
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <FlightInspectorPanel
            node={selectedNode}
            isolatedToolGroupId={isolatedToolGroupId}
            onIsolateTool={setIsolatedToolGroupId}
          />
        </div>
      </div>
    </div>
  );
}

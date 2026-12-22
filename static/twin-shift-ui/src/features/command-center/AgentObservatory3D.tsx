import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CanvasSpriteLabel } from '@/components/CanvasSpriteLabel';
import type { AgentSummary } from '@/types/foundation';

interface OrbitNode {
  id: string;
  label: string;
  angle: number;
  radius: number;
  color: string;
}

function ObservatoryMesh({
  nodes,
  selectedId,
  onSelect,
  hasAttention,
  reducedMotion,
}: {
  nodes: OrbitNode[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  hasAttention: boolean;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += delta * 0.16;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Core Agent Twin Nucleus */}
      <mesh onClick={() => onSelect('core')}>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial
          color={hasAttention ? '#DF6545' : '#F4F0E8'}
          wireframe
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshStandardMaterial
          color={hasAttention ? '#DF6545' : '#8D9A78'}
          emissive={hasAttention ? '#DF6545' : '#8D9A78'}
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* Orbital Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.0, 0.015, 16, 64]} />
        <meshStandardMaterial color="#D9D3C8" />
      </mesh>

      {/* Functional Capability / Action Nodes */}
      {nodes.map((node) => {
        const x = Math.cos(node.angle) * node.radius;
        const z = Math.sin(node.angle) * node.radius;
        const isSelected = selectedId === node.id;

        return (
          <group key={node.id} position={[x, 0, z]}>
            <Line points={[[0, 0, 0], [-x, 0, -z]]} color="#D9D3C8" lineWidth={0.8} transparent opacity={0.35} />
            <mesh onClick={() => onSelect(node.id)}>
              <octahedronGeometry args={[isSelected ? 0.28 : 0.22, 0]} />
              <meshStandardMaterial
                color={node.color}
                emissive={isSelected ? '#DF6545' : '#000000'}
                emissiveIntensity={isSelected ? 0.4 : 0}
              />
            </mesh>
            <CanvasSpriteLabel
              text={node.label}
              position={[0, -0.38, 0]}
              fontSize={0.135}
              color="#F4F0E8"
              maxWidthPx={240}
            />
          </group>
        );
      })}
    </group>
  );
}

function ObservatoryCameraRig({
  nodes,
  controlsRef,
}: {
  nodes: OrbitNode[];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera, size } = useThree();

  const bounds = useMemo(() => {
    const maxRadius = nodes.length > 0 ? Math.max(...nodes.map((n) => n.radius)) : 2.0;
    // Account for octahedron width + CanvasSpriteLabel overhang around orbital ring
    const labelPadX = 0.78;
    const halfXZ = maxRadius + labelPadX;
    // Vertical span from node apex (+0.55) down to sprite label (-0.65)
    const halfY = 1.05;
    return { halfXZ, halfY };
  }, [nodes]);

  const targetDistance = useMemo(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const vFovRad = THREE.MathUtils.degToRad(persp.fov || 42);
    const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;

    // Reserve safe vertical clearance for the bottom inspector bar (~66px)
    const overlayHeightPx = 68;
    const usableHeightRatio = Math.max(0.58, (size.height - overlayHeightPx) / Math.max(1, size.height));
    const padding = 1.18;

    const distForWidth = (bounds.halfXZ * padding) / tanHalfH;
    // Foreshortened tilted orbit height + vertical core/label span
    const projectedHalfY = bounds.halfXZ * 0.42 + bounds.halfY * 0.65;
    const distForHeight = (projectedHalfY * padding) / (tanHalfV * usableHeightRatio);

    return Math.max(5.8, distForWidth, distForHeight);
  }, [camera, size.width, size.height, bounds]);

  useEffect(() => {
    const elevation = 0.42;
    const targetY = -0.34; // Shift look target down so the 3D model sits cleanly above the footer bar
    const y = targetY + Math.sin(elevation) * targetDistance;
    const z = Math.cos(elevation) * targetDistance;

    camera.position.set(0, y, z);
    camera.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.set(0, targetY, 0);
      controlsRef.current.minDistance = Math.max(3.6, targetDistance * 0.55);
      controlsRef.current.maxDistance = Math.max(12, targetDistance * 1.9);
      controlsRef.current.update();
    }
  }, [camera, controlsRef, targetDistance]);

  return null;
}

export function AgentObservatory3D({
  agent,
  isDemoFixture,
}: {
  agent: AgentSummary | null;
  isDemoFixture: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>('core');
  const reducedMotion = Boolean(useReducedMotion());
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const nodes = useMemo<OrbitNode[]>(() => {
    if (!agent) return [];
    const total = Math.max(2, agent.actionCount + agent.skillCount);
    return Array.from({ length: total }).map((_, idx) => {
      const isSkill = idx < agent.skillCount;
      const isFlagged = Boolean(agent.attentionReason) && idx === total - 1;
      return {
        id: `node-${idx}`,
        label: isSkill ? `Skill ${idx + 1}` : `Action ${idx - agent.skillCount + 1}`,
        angle: (idx / total) * Math.PI * 2,
        radius: 2.0,
        color: isFlagged ? '#DF6545' : isSkill ? '#D6C65B' : '#8D9A78',
      };
    });
  }, [agent]);

  const selectedLabel =
    selectedId === 'core'
      ? agent
        ? `${agent.name} · v${agent.version}`
        : 'No Active Agent'
      : nodes.find((n) => n.id === selectedId)?.label ?? 'Core Nucleus';

  return (
    <div className="bg-stage3d border border-warmborder h-[340px] relative overflow-hidden">
      {agent ? (
        <Canvas camera={{ position: [0, 2.6, 6.8], fov: 42 }} dpr={[1, 2]}>
          <color attach="background" args={['#191A18']} />
          <hemisphereLight args={['#F4F0E8', '#3A3C37', 0.9]} />
          <ambientLight intensity={0.65} />
          <directionalLight position={[5, 7, 5]} intensity={1.2} color="#F4F0E8" />
          <directionalLight position={[-5, 2, -4]} intensity={0.55} color="#D6C65B" />
          <ObservatoryCameraRig nodes={nodes} controlsRef={controlsRef} />
          <ObservatoryMesh
            nodes={nodes}
            selectedId={selectedId}
            onSelect={setSelectedId}
            hasAttention={Boolean(agent.attentionReason)}
            reducedMotion={reducedMotion}
          />
          <OrbitControls ref={controlsRef} enableDamping enablePan={false} />
        </Canvas>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-porcelain/75 px-6 text-center space-y-2">
          <p className="font-mono text-xs uppercase tracking-widest text-vermilion">
            Agent Observatory · Standby
          </p>
          <p className="font-serif text-2xl text-porcelain">No active agent twin selected</p>
          <p className="text-xs text-porcelain/65 max-w-sm">
            Create an Agent Twin or explore the sample testing environment to inspect its live 3D
            capability topology.
          </p>
        </div>
      )}

      {/* Telemetry Overlay */}
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <span className="px-2 py-0.5 bg-stage3d/90 border border-warmborder/30 font-mono text-[10px] uppercase tracking-widest text-porcelain">
          {isDemoFixture ? 'DEMO FIXTURE OBSERVATORY' : 'AGENT OBSERVATORY'}
        </span>
      </div>
      {agent ? (
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 bg-stage3d/95 border border-warmborder/30 px-3 py-1.5 text-porcelain text-[11px] font-mono pointer-events-none">
          <span className="truncate">Inspecting: {selectedLabel}</span>
          <span className="tabular-nums text-porcelain/75 whitespace-nowrap shrink-0">
            {agent.skillCount} skills · {agent.actionCount} actions
          </span>
        </div>
      ) : null}
    </div>
  );
}

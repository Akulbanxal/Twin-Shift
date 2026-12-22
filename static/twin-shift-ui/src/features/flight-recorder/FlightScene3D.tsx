import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CanvasSpriteLabel } from '@/components/CanvasSpriteLabel';
import type { FlightEdge, FlightMaterialKind, FlightNode } from '@/features/flight-recorder/traceGraphBuilder';

const MATERIAL_CONFIG: Record<
  FlightMaterialKind,
  { color: string; roughness: number; metalness: number; emissive?: string; emissiveIntensity?: number }
> = {
  // Lightened satin pewter-graphite so AGENT_CORE stands out clearly on the #191A18 stage
  graphite: {
    color: '#6E7169',
    roughness: 0.45,
    metalness: 0.2,
    emissive: '#3C3E39',
    emissiveIntensity: 0.45,
  },
  // Balanced metalness + warm bounce so brushed brass never renders dark without an HDR environment map
  brushed_brass: {
    color: '#D4B774',
    roughness: 0.32,
    metalness: 0.35,
    emissive: '#6B562B',
    emissiveIntensity: 0.28,
  },
  matte_porcelain: {
    color: '#F4F0E8',
    roughness: 0.8,
    metalness: 0.05,
    emissive: '#D9D3C8',
    emissiveIntensity: 0.08,
  },
  amber_resin: {
    color: '#E0D16B',
    roughness: 0.22,
    metalness: 0.08,
    emissive: '#7C7029',
    emissiveIntensity: 0.25,
  },
  vermilion: {
    color: '#DF6545',
    roughness: 0.38,
    metalness: 0.12,
    emissive: '#DF6545',
    emissiveIntensity: 0.42,
  },
  moss: {
    color: '#9BA886',
    roughness: 0.48,
    metalness: 0.08,
    emissive: '#8D9A78',
    emissiveIntensity: 0.26,
  },
};

function EdgeParticles({
  edges,
  nodeMap,
  isPlaying,
  reducedMotion,
}: {
  edges: FlightEdge[];
  nodeMap: Map<string, FlightNode>;
  isPlaying: boolean;
  reducedMotion: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorAttr = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    return () => {
      meshRef.current?.geometry.dispose();
    };
  }, []);

  useFrame(({ clock }) => {
    const inst = meshRef.current;
    if (!inst || edges.length === 0) return;

    const tBase = reducedMotion ? 0.5 : isPlaying ? clock.getElapsedTime() * 0.55 : 0.5;

    edges.forEach((edge, i) => {
      const src = nodeMap.get(edge.sourceId);
      const dst = nodeMap.get(edge.targetId);
      if (!src || !dst) return;

      const phase = (tBase + i * 0.17) % 1;
      dummy.position.set(
        THREE.MathUtils.lerp(src.position[0], dst.position[0], phase),
        THREE.MathUtils.lerp(src.position[1], dst.position[1], phase),
        THREE.MathUtils.lerp(src.position[2], dst.position[2], phase)
      );
      dummy.scale.setScalar(edge.isFailurePath ? 1.25 : 0.85);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      colorAttr.set(
        edge.status === 'FAIL' ? '#DF6545' : edge.status === 'PASS' ? '#8D9A78' : '#D6C65B'
      );
      inst.setColorAt(i, colorAttr);
    });

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  });

  if (edges.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, edges.length]}>
      <sphereGeometry args={[0.065, 10, 10]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

interface GraphBounds {
  center: [number, number, number];
  halfW: number;
  halfH: number;
  halfD: number;
}

function computeGraphBounds(nodes: FlightNode[]): GraphBounds {
  if (nodes.length === 0) {
    return { center: [0, 0, 0], halfW: 6, halfH: 3, halfD: 1 };
  }

  // Include node mesh radius + CanvasSpriteLabel horizontal/vertical margins
  const labelPadX = 1.15;
  const topPadY = 0.85;
  const bottomLabelPadY = 1.55;
  const depthPadZ = 0.7;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const n of nodes) {
    const [x, y, z] = n.position;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  minX -= labelPadX;
  maxX += labelPadX;
  minY -= bottomLabelPadY;
  maxY += topPadY;
  minZ -= depthPadZ;
  maxZ += depthPadZ;

  return {
    center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
    halfW: Math.max(4, (maxX - minX) / 2),
    halfH: Math.max(2.2, (maxY - minY) / 2),
    halfD: Math.max(0.6, (maxZ - minZ) / 2),
  };
}

function CameraRig({
  targetPosition,
  bounds,
  controlsRef,
  reducedMotion,
}: {
  targetPosition: [number, number, number] | null;
  bounds: GraphBounds;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();

  const overviewZ = useMemo(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const vFovRad = THREE.MathUtils.degToRad(persp.fov || 44);
    const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;

    // Safe padding on all sides so far-left AGENT_CORE and far-right FINAL_OUTPUT labels never clip
    const padding = 1.18;
    const distX = (bounds.halfW * padding) / tanHalfH;
    const distY = (bounds.halfH * padding) / tanHalfV;
    return Math.max(10.5, Math.max(distX, distY) + bounds.halfD);
  }, [camera, size.width, size.height, bounds]);

  const desiredCam = useMemo(
    () => new THREE.Vector3(bounds.center[0], bounds.center[1] + 1.15, bounds.center[2] + overviewZ),
    [bounds, overviewZ]
  );
  const desiredTarget = useMemo(
    () => new THREE.Vector3(bounds.center[0], bounds.center[1], bounds.center[2]),
    [bounds]
  );

  useEffect(() => {
    if (targetPosition) {
      desiredTarget.set(targetPosition[0], targetPosition[1], targetPosition[2]);
      desiredCam.set(targetPosition[0], targetPosition[1] + 1.35, targetPosition[2] + 5.8);
    } else {
      desiredTarget.set(bounds.center[0], bounds.center[1], bounds.center[2]);
      desiredCam.set(bounds.center[0], bounds.center[1] + 1.15, bounds.center[2] + overviewZ);
    }
    if (reducedMotion) {
      camera.position.copy(desiredCam);
      controlsRef.current?.target.copy(desiredTarget);
      controlsRef.current?.update();
    }
  }, [targetPosition, bounds, overviewZ, camera, controlsRef, desiredCam, desiredTarget, reducedMotion]);

  useFrame((_state, delta) => {
    if (reducedMotion) return;
    if (camera.position.distanceTo(desiredCam) > 0.05) {
      camera.position.lerp(desiredCam, Math.min(1, delta * 3.5));
      controlsRef.current?.target.lerp(desiredTarget, Math.min(1, delta * 3.5));
      controlsRef.current?.update();
    }
  });

  return null;
}

export function FlightScene3D({
  nodes,
  edges,
  selectedNodeId,
  currentSequence,
  isPlaying,
  cameraFocusPos,
  onSelectNode,
}: {
  nodes: FlightNode[];
  edges: FlightEdge[];
  selectedNodeId: string | null;
  currentSequence: number;
  isPlaying: boolean;
  cameraFocusPos: [number, number, number] | null;
  onSelectNode: (id: string) => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const visibleNodes = useMemo(
    () => nodes.filter((n) => n.sequence <= currentSequence),
    [nodes, currentSequence]
  );
  const nodeMap = useMemo(() => new Map(visibleNodes.map((n) => [n.id, n])), [visibleNodes]);
  const visibleEdges = useMemo(
    () => edges.filter((e) => nodeMap.has(e.sourceId) && nodeMap.has(e.targetId)),
    [edges, nodeMap]
  );

  const bounds = useMemo(() => computeGraphBounds(nodes), [nodes]);
  const initialZ = Math.max(12, bounds.halfW * 1.45);

  return (
    <Canvas camera={{ position: [bounds.center[0], bounds.center[1] + 1.15, bounds.center[2] + initialZ], fov: 44 }} dpr={[1, 2]}>
      <color attach="background" args={['#191A18']} />
      {/* Balanced studio 3-point + hemisphere light rig so every material reads clearly */}
      <hemisphereLight args={['#F4F0E8', '#3A3C37', 0.95]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 8, 6]} intensity={1.25} color="#F4F0E8" />
      <directionalLight position={[-6, 3, -4]} intensity={0.65} color="#D6C65B" />
      <directionalLight position={[0, -5, 5]} intensity={0.45} color="#FBFAF7" />

      <CameraRig
        targetPosition={cameraFocusPos}
        bounds={bounds}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />

      {/* Trace Edges */}
      {visibleEdges.map((edge) => {
        const src = nodeMap.get(edge.sourceId);
        const dst = nodeMap.get(edge.targetId);
        if (!src || !dst) return null;
        const color =
          edge.status === 'FAIL' ? '#DF6545' : edge.status === 'PASS' ? '#8D9A78' : '#D9D3C8';
        return (
          <Line
            key={edge.id}
            points={[src.position, dst.position]}
            color={color}
            lineWidth={edge.isFailurePath ? 2.2 : 1.2}
            transparent
            opacity={edge.isFailurePath ? 0.95 : 0.65}
          />
        );
      })}

      {/* Instanced Edge Particles */}
      <EdgeParticles
        edges={visibleEdges}
        nodeMap={nodeMap}
        isPlaying={isPlaying}
        reducedMotion={reducedMotion}
      />

      {/* Execution Nodes */}
      {visibleNodes.map((node) => {
        const mat = MATERIAL_CONFIG[node.material];
        const isSelected = node.id === selectedNodeId;
        const isActiveSeq = node.sequence === currentSequence;

        return (
          <group key={node.id} position={node.position}>
            <mesh onClick={() => onSelectNode(node.id)}>
              {node.group === 'AGENT_CORE' ? (
                <icosahedronGeometry args={[0.48, 1]} />
              ) : node.group === 'POLICY_GATE' || node.group === 'ASSERTION' ? (
                <octahedronGeometry args={[0.34, 0]} />
              ) : node.group === 'TOOL_PROPOSAL' || node.group === 'MOCK_TOOL_RESPONSE' ? (
                <boxGeometry args={[0.46, 0.46, 0.46]} />
              ) : (
                <sphereGeometry args={[0.28, 20, 20]} />
              )}
              <meshStandardMaterial
                color={mat.color}
                roughness={mat.roughness}
                metalness={mat.metalness}
                emissive={isSelected ? '#DF6545' : mat.emissive ?? '#000000'}
                emissiveIntensity={isSelected ? 0.45 : mat.emissiveIntensity ?? 0}
              />
            </mesh>

            {node.group === 'AGENT_CORE' ? (
              <mesh>
                <icosahedronGeometry args={[0.56, 1]} />
                <meshBasicMaterial color="#D9D3C8" wireframe transparent opacity={0.55} />
              </mesh>
            ) : null}

            {isSelected || isActiveSeq ? (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.62, 0.024, 12, 36]} />
                <meshBasicMaterial color={isSelected ? '#DF6545' : '#D6C65B'} />
              </mesh>
            ) : null}

            <CanvasSpriteLabel
              text={node.label}
              position={[0, -0.82, 0]}
              fontSize={0.145}
              color="#F4F0E8"
              outlineColor="#191A18"
              maxWidthPx={320}
              lineHeight={1.15}
            />
          </group>
        );
      })}

      <OrbitControls ref={controlsRef} enableDamping enablePan enableZoom enableRotate />
    </Canvas>
  );
}

export default FlightScene3D;

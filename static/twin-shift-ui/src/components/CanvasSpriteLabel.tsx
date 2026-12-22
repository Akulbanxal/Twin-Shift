import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface CanvasSpriteLabelProps {
  text: string;
  position: [number, number, number];
  fontSize?: number;
  color?: string;
  outlineColor?: string;
  maxWidthPx?: number;
  lineHeight?: number;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

/**
 * Forge-CSP-safe 3D label rendered with an offscreen CanvasTexture + Sprite.
 * Avoids troika-three-text's blob: Web Worker which Atlassian Forge CDN CSP blocks.
 */
export function CanvasSpriteLabel({
  text,
  position,
  fontSize = 0.14,
  color = '#F4F0E8',
  outlineColor = '#191A18',
  maxWidthPx = 280,
  lineHeight = 1.2,
}: CanvasSpriteLabelProps) {
  const { texture, scale } = useMemo(() => {
    const pxFont = 34;
    const padX = 18;
    const padY = 10;
    const linePx = Math.round(pxFont * lineHeight);

    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');
    if (!measureCtx) {
      const empty = new THREE.CanvasTexture(measureCanvas);
      return { texture: empty, scale: [1, 0.25, 1] as [number, number, number] };
    }

    const fontSpec = `500 ${pxFont}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
    measureCtx.font = fontSpec;
    const lines = wrapText(measureCtx, text, maxWidthPx - padX * 2);
    const widest = Math.max(
      ...lines.map((line) => measureCtx.measureText(line).width),
      40
    );

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(widest + padX * 2);
    canvas.height = Math.ceil(lines.length * linePx + padY * 2);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = fontSpec;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = outlineColor;
      ctx.fillStyle = color;

      lines.forEach((line, idx) => {
        const y = padY + linePx * (idx + 0.5);
        ctx.strokeText(line, canvas.width / 2, y);
        ctx.fillText(line, canvas.width / 2, y);
      });
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    const worldHeight = fontSize * (canvas.height / pxFont);
    const worldWidth = worldHeight * (canvas.width / canvas.height);
    return {
      texture: tex,
      scale: [worldWidth, worldHeight, 1] as [number, number, number],
    };
  }, [text, fontSize, color, outlineColor, maxWidthPx, lineHeight]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <sprite position={position} scale={scale}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
}

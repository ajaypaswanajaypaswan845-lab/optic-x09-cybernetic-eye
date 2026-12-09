import React, { useLayoutEffect, useRef } from 'react';
import { getPureWebGL2Raymarcher } from '../utils/webgl2Raymarcher';

interface ExplodedEye3DProps {
  explodeFactor: number;
  orbitDeg: number;
  timeSec: number;
}

/**
 * Pure WebGL2 + GLSL SDF Exploded Mechanical Assembly Renderer (zero Three.js).
 * Dynamically detaches brow cowl, zygomatic cradle, telemetry pod, vernier rotor,
 * curved AR glass dome, bayonet mount ring, 9-blade iris, and rear optic nerve stalk.
 */
export const ExplodedEye3D: React.FC<ExplodedEye3DProps> = ({
  explodeFactor,
  orbitDeg,
  timeSec,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = getPureWebGL2Raymarcher();
    if (!engine) return;
    engine.renderExplodedToCanvas(canvas, explodeFactor, orbitDeg, timeSec);
  }, [explodeFactor, orbitDeg, timeSec]);

  return (
    <canvas
      ref={canvasRef}
      width={440}
      height={440}
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1080,
        zIndex: 18,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 20px 28px rgba(10,25,49,0.35))',
      }}
    />
  );
};

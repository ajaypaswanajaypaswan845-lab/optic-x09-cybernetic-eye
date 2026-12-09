import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { getPureWebGL2Raymarcher, RaymarchCameraConfig } from '../utils/webgl2Raymarcher';
import { FONT_MONO } from '../utils/timing';

interface PanelProps {
  title: string;
  subtitle: string;
  cfg: RaymarchCameraConfig;
}

const ClayViewport: React.FC<PanelProps> = ({ title, subtitle, cfg }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const engine = getPureWebGL2Raymarcher();
    if (!engine) return;
    engine.renderToCanvas(canvas, cfg);
  }, [cfg]);

  return (
    <div style={{ position: 'relative', width: 540, height: 540, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)' }}>
      <canvas ref={ref} width={540} height={540} style={{ width: 540, height: 540, display: 'block' }} />
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          fontFamily: FONT_MONO,
          color: 'rgba(255,255,255,0.9)',
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1.5,
          textShadow: '0 2px 6px rgba(0,0,0,0.85)',
        }}
      >
        {title}
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: 16,
          fontFamily: FONT_MONO,
          color: 'rgba(255,255,255,0.6)',
          fontSize: 10.5,
          letterSpacing: 0.9,
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};

/**
 * 2x2 Anatomical 24.0mm Clay Sculpture Review Sheet (v3)
 * Pure WebGL2 + GLSL SDF Raymarching.
 */
export const ClaySculptReview: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#16171A',
        display: 'grid',
        gridTemplateColumns: '540px 540px',
        gridTemplateRows: '540px 540px',
      }}
    >
      <ClayViewport
        title="01 // FRONT ANATOMICAL (24.0MM)"
        subtitle="SPHERICAL ORBITAL ENVELOPE + FLUSH MICRO-SENSOR + RADIAL PARTING SEAMS"
        cfg={{
          camPos: [0.05, 0.02, 4.10],
          camTarget: [0.0, 0.0, 0.0],
          fov: 35,
          pupilOpen: 0.40,
          renderMode: 0,
          samples: 2,
        }}
      />
      <ClayViewport
        title="02 // 3/4 ORBITAL & MUSCLE ANCHORS"
        subtitle="EQUATORIAL STEP SEAM + RECTUS TENDON EYELETS + HEX MICRO-SCREWS"
        cfg={{
          camPos: [2.85, 0.85, 2.75],
          camTarget: [-0.04, -0.02, -0.15],
          fov: 35,
          pupilOpen: 0.40,
          renderMode: 0,
          samples: 2,
        }}
      />
      <ClayViewport
        title="03 // POSTERIOR-NASAL INTERFACE"
        subtitle="NASAL OPTIC NERVE FLANGE + SEALED BELLOWS + FLUSH SPANNER PORT"
        cfg={{
          camPos: [-3.55, 0.58, -2.10],
          camTarget: [-0.10, -0.04, -0.62],
          fov: 37,
          pupilOpen: 0.40,
          renderMode: 0,
          samples: 2,
        }}
      />
      <ClayViewport
        title="04 // MACRO LIMBUS & MICRO-SCALE"
        subtitle="SMOOTH CNC BEVEL LIMBUS + RADIAL PARTING SEAMS + 9-BLADE IRIS"
        cfg={{
          camPos: [0.68, 0.28, 2.15],
          camTarget: [0.12, 0.02, 0.56],
          fov: 32,
          pupilOpen: 0.36,
          renderMode: 0,
          samples: 2,
        }}
      />
    </AbsoluteFill>
  );
};

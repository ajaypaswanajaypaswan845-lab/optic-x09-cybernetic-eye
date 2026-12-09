import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { getPureWebGL2Raymarcher, RaymarchCameraConfig } from '../utils/webgl2Raymarcher';
import { FONT_MONO } from '../utils/timing';

interface PanelProps {
  title: string;
  subtitle: string;
  cfg: RaymarchCameraConfig;
}

const LookdevViewport: React.FC<PanelProps> = ({ title, subtitle, cfg }) => {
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
          fontSize: 11,
          letterSpacing: 1,
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};

/**
 * 2x2 Final PBR Lookdev & Exploded Kinematics Review Sheet (1080x1080)
 * Pure WebGL2 + GLSL SDF Raymarching.
 */
export const ClaySculptReview: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#121317',
        display: 'grid',
        gridTemplateColumns: '540px 540px',
        gridTemplateRows: '540px 540px',
      }}
    >
      <LookdevViewport
        title="01 // FINAL PBR HERO 3/4"
        subtitle="CERAMIC-TITANIUM + ANODIZED BLACK + VIOLET-GREEN AR GLASS"
        cfg={{
          camPos: [2.75, 0.78, 2.95],
          camTarget: [0.02, -0.05, -0.12],
          fov: 36,
          pupilOpen: 0.44,
          explode: 0.0,
          renderMode: 1,
          samples: 2,
          glowBoost: 0.22,
        }}
      />
      <LookdevViewport
        title="02 // EXPLODED ASSEMBLY (E = 0.85)"
        subtitle="SEPARABLE SHELL + TELEMETRY POD + AR LENS + 9-BLADE IRIS + STALK"
        cfg={{
          camPos: [3.25, 0.92, 3.65],
          camTarget: [0.05, -0.04, 0.08],
          fov: 38,
          pupilOpen: 0.50,
          explode: 0.85,
          irisRot: 0.45,
          renderMode: 1,
          samples: 2,
          glowBoost: 0.30,
        }}
      />
      <LookdevViewport
        title="03 // REAR-LEFT GUNMETAL & VERNIER"
        subtitle="BEAD-BLASTED TITANIUM VERTEBRAE + CARBON TENDON CABLES"
        cfg={{
          camPos: [-3.30, 0.58, -2.85],
          camTarget: [-0.14, -0.14, -0.88],
          fov: 38,
          pupilOpen: 0.42,
          explode: 0.0,
          renderMode: 1,
          samples: 2,
        }}
      />
      <LookdevViewport
        title="04 // MACRO AR COATING & DEEP PUPIL"
        subtitle="VIOLET-EMERALD AR REFLECTION + ANODIZED IRIS + SUBTLE SENSOR GLINT"
        cfg={{
          camPos: [-0.52, -0.20, 2.25],
          camTarget: [0.04, -0.02, 0.34],
          fov: 34,
          pupilOpen: 0.38,
          explode: 0.0,
          renderMode: 1,
          samples: 2,
          glowBoost: 0.28,
        }}
      />
    </AbsoluteFill>
  );
};

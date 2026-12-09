import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ExplodedEye3D } from '../components/ExplodedEye3D';
import { RgbSplit, ShockwaveRing } from '../components/VfxOverlay';
import { FONT_DISPLAY, FONT_MONO } from '../utils/timing';

interface CalloutSpec {
  id: string;
  label: string;
  anchorX: number;
  anchorY: number;
  kneeX: number;
  kneeY: number;
  boxX: number;
  boxY: number;
  align: 'left' | 'right';
  delayFrames: number;
}

const CALLOUTS: CalloutSpec[] = [
  {
    id: '01',
    label: '[01 蓝宝石防窥角膜]',
    anchorX: 300,
    anchorY: 325,
    kneeX: 230,
    kneeY: 220,
    boxX: 54,
    boxY: 188,
    align: 'left',
    delayFrames: 30, // 5.00s
  },
  {
    id: '02',
    label: '[02 GHOST-FLUID 水母防抖缸]',
    anchorX: 540,
    anchorY: 540,
    kneeX: 660,
    kneeY: 310,
    boxX: 580,
    boxY: 256,
    align: 'left',
    delayFrames: 35, // 5.15s
  },
  {
    id: '03',
    label: '[03 35mm 记忆显影胶片槽]',
    anchorX: 655,
    anchorY: 645,
    kneeX: 730,
    kneeY: 750,
    boxX: 560,
    boxY: 740,
    align: 'left',
    delayFrames: 39, // 5.30s
  },
  {
    id: '04',
    label: '[04 2029 神经直连微针]',
    anchorX: 775,
    anchorY: 755,
    kneeX: 430,
    kneeY: 805,
    boxX: 60,
    boxY: 774,
    align: 'left',
    delayFrames: 44, // 5.45s
  },
];

/**
 * S06_DROP1_BLAST (4.0s - 5.0s | local 0..30)
 * S07_DROP1_TWIST_CALLOUT (5.0s - 6.5s | local 30..75)
 * Total: 75 frames (global 120..195)
 */
export const Section03Drop1Exploded: React.FC = () => {
  const f = useCurrentFrame(); // 0..74
  const { fps } = useVideoConfig();

  // Steep Ease-Out: first 4 frames reach 85% displacement, remaining drift in bullet-time
  const blastFast = interpolate(f, [0, 4], [0, 0.85], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });
  const bulletDrift = interpolate(f, [4, 74], [0, 0.18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const spread = blastFast + bulletDrift;

  // Shockwave + 8px RGB split on frame 0..6
  const shockProgress = interpolate(f, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
  const rgbOffset = interpolate(f, [0, 4, 10], [8, 4, 0], { extrapolateRight: 'clamp' });

  // S07 true 3D camera orbit (20°)
  const orbitDeg = interpolate(f, [30, 70], [0, 20], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Whip-pan right exit at 6.35s (frames 70..74)
  const whipOutX = interpolate(f, [70, 74], [0, -1180], {
    easing: Easing.in(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const whipBlur = f >= 70 ? (f - 69) * 5 : 0;

  const bannerSpring = spring({
    frame: Math.max(0, f - 46),
    fps,
    config: { damping: 12, stiffness: 220 },
  });

  return (
    <RgbSplit offsetPx={rgbOffset}>
      <AbsoluteFill
        style={{
          backgroundColor: '#FFD600',
          transform: `translateX(${whipOutX}px)`,
          filter: whipBlur > 0 ? `blur(${whipBlur}px)` : 'none',
          overflow: 'hidden',
        }}
      >
        {/* Drafting Grid + Deep Blue Micro Crosshairs */}
        <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <pattern id="draft-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#0A1931" strokeWidth="0.7" opacity="0.22" />
              <path d="M 21 24 L 27 24 M 24 21 L 24 27" stroke="#0A1931" strokeWidth="1" opacity="0.45" />
            </pattern>
            <radialGradient id="bioGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#00F0FF" stopOpacity={f >= 28 ? 0.42 : 0.14} />
              <stop offset="55%" stopColor="#8A2BE2" stopOpacity={f >= 28 ? 0.18 : 0.04} />
              <stop offset="100%" stopColor="#FFD600" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1080" height="1080" fill="url(#draft-grid)" />
          <circle cx="540" cy="540" r="360" fill="url(#bioGlow)" />
        </svg>

        {/* Z-Layer 1: Giant Translucent Industrial Code "X-09" */}
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: 420,
              fontWeight: 900,
              color: '#0A1931',
              opacity: 0.11,
              letterSpacing: -14,
              userSelect: 'none',
            }}
          >
            X-09
          </div>
        </AbsoluteFill>

        {/* Optical 45° Axis Blueprint Line + Measurement Arcs */}
        <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0, zIndex: 12 }}>
          <line
            x1="150"
            y1="170"
            x2="930"
            y2="910"
            stroke="#0A1931"
            strokeWidth="2"
            strokeDasharray="10 8"
            opacity="0.55"
          />
          <path
            d="M 160 880 A 120 120 0 0 1 245 795"
            fill="none"
            stroke="#0A1931"
            strokeWidth="2"
          />
          <text x="155" y="908" fill="#0A1931" fontFamily={FONT_MONO} fontSize="18" fontWeight="700">
            45.0° OPTICAL AXIS // EXPLODED_7L_3D
          </text>
        </svg>

        {/* Z-Layer 2: True 3D WebGL2 7-Layer Exploded Cybernetic Eye */}
        <ExplodedEye3D explodeFactor={spread} orbitDeg={orbitDeg} timeSec={f / fps} />

        {/* Z-Layer 3: 4 Engineering Callout Polylines */}
        <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0, zIndex: 28, pointerEvents: 'none' }}>
          {CALLOUTS.map((c) => {
            const p = spring({
              frame: Math.max(0, f - c.delayFrames),
              fps,
              config: { damping: 11, stiffness: 260, mass: 0.65 },
            });
            if (f < c.delayFrames) return null;
            return (
              <g key={c.id} opacity={Math.min(1, p * 1.4)}>
                <circle cx={c.anchorX} cy={c.anchorY} r={5 * p} fill="#000000" />
                <polyline
                  points={`${c.anchorX},${c.anchorY} ${c.kneeX},${c.kneeY} ${c.boxX + 120},${c.boxY + 22}`}
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        {/* Z-Layer 3: 4 Overshoot Spring Capsule Labels */}
        {CALLOUTS.map((c) => {
          if (f < c.delayFrames) return null;
          const pop = spring({
            frame: f - c.delayFrames,
            fps,
            config: { damping: 9, stiffness: 280, mass: 0.6 },
          });
          return (
            <div
              key={c.id}
              style={{
                position: 'absolute',
                left: c.boxX,
                top: c.boxY,
                zIndex: 35,
                transform: `scale(${pop})`,
                transformOrigin: 'left center',
                backgroundColor: '#0A0A0A',
                color: '#FFFFFF',
                border: '2.5px solid #FFFFFF',
                borderRadius: 999,
                padding: '10px 22px',
                fontFamily: FONT_MONO,
                fontSize: 21,
                fontWeight: 800,
                letterSpacing: 1,
                whiteSpace: 'nowrap',
                boxShadow: '6px 6px 0px rgba(10,25,49,0.85)',
              }}
            >
              {c.label}
            </div>
          );
        })}

        {/* Bottom Center Selling-Point Banner (S07) */}
        {f >= 46 ? (
          <div
            style={{
              position: 'absolute',
              bottom: 56,
              left: '50%',
              transform: `translateX(-50%) scale(${bannerSpring})`,
              zIndex: 40,
              backgroundColor: '#FFFFFF',
              color: '#000000',
              border: '5px solid #000000',
              padding: '14px 36px',
              fontFamily: FONT_DISPLAY,
              fontSize: 32,
              fontWeight: 900,
              letterSpacing: 2,
              whiteSpace: 'nowrap',
              boxShadow: '8px 8px 0px #000000',
            }}
          >
            SEE BEYOND THE SHELL / 透视灵魂的义眼
          </div>
        ) : null}

        <ShockwaveRing progress={shockProgress} color="#FFFFFF" />
      </AbsoluteFill>
    </RgbSplit>
  );
};

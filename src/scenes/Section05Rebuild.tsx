import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { CautionTape } from '../components/CautionTape';
import { OpticEyeSVG } from '../components/OpticEyeSVG';
import { FONT_SERIF, seededRandom } from '../utils/timing';

/**
 * S14_REBUILD (10.0s - 11.0s | local 0..30 | global 300..330)
 * - 10.0s..10.5s (f 0..15): Reverse magnetic implosion + 180° roll-back
 * - 10.5s (f 15): 1-frame white flash + blue electromagnetic sparks + red pupil glint
 * - X-crossing CautionTape bands scrolling opposite directions, whipping out at f 26..29
 * - 3-frame dip to black into S15 Breakdown
 */
export const Section05Rebuild: React.FC = () => {
  const f = useCurrentFrame(); // 0..29

  const implosion = interpolate(f, [0, 15], [1, 0], {
    easing: Easing.in(Easing.cubic),
    extrapolateRight: 'clamp',
  });

  const rollDeg = interpolate(f, [0, 15], [-180, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp',
  });

  const dollyOut = interpolate(f, [0, 15, 29], [1.34, 0.98, 1.0], {
    extrapolateRight: 'clamp',
  });

  // Lock-in vibration at f 15..20
  const lockShakeX = f >= 15 && f <= 20 ? (seededRandom(f * 31) - 0.5) * 18 : 0;
  const lockShakeY = f >= 15 && f <= 20 ? (seededRandom(f * 47) - 0.5) * 18 : 0;

  const isFlashFrame = f === 15;
  const tapeExit = interpolate(f, [25, 29], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dipToBlack = interpolate(f, [26, 29], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0B0B', overflow: 'hidden' }}>
      {/* Dark Gray Subtle Grid */}
      <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0, opacity: 0.28 }}>
        <defs>
          <pattern id="rebuild-grid" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#4A5568" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1080" height="1080" fill="url(#rebuild-grid)" />
      </svg>

      {/* Z-Layer 1: Giant Gray-White Serif "REASSEMBLED" occluded by eye */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontSize: 138,
            fontWeight: 900,
            color: '#D8DEE9',
            opacity: 0.22,
            letterSpacing: 6,
            whiteSpace: 'nowrap',
          }}
        >
          REASSEMBLED
        </div>
      </AbsoluteFill>

      {/* Imploding Ring Parts (f 0..15) */}
      {implosion > 0.02 ? (
        <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0, zIndex: 18 }}>
          {[-2, -1, 1, 2].map((idx) => (
            <circle
              key={idx}
              cx={540 + idx * 140 * implosion}
              cy={540 + idx * 120 * implosion}
              r={155 - Math.abs(idx) * 18}
              fill="none"
              stroke={idx === 1 ? '#00F0FF' : '#94A3B8'}
              strokeWidth="8"
              opacity={0.75}
            />
          ))}
        </svg>
      ) : null}

      {/* Z-Layer 2: Assembling OPTIC-X09 */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 22,
          transform: `translate(${lockShakeX}px, ${lockShakeY}px) rotate(${rollDeg}deg) scale(${dollyOut})`,
          filter: f < 14 ? `blur(${implosion * 6}px)` : 'none',
        }}
      >
        <OpticEyeSVG
          variant="standard"
          size={540}
          pupilScale={f === 16 ? 0.58 : 0.92}
          apertureGlint={f >= 15 && f <= 21 ? 1 : 0.2}
        />
        {/* Red pupil lock glint */}
        {f >= 15 && f <= 19 ? (
          <div
            style={{
              position: 'absolute',
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: '#FF1133',
              boxShadow: '0 0 32px #FF1133, 0 0 64px #FF1133',
            }}
          />
        ) : null}
      </AbsoluteFill>

      {/* Blue Electromagnetic Sparks on lock (f 15..20) */}
      {f >= 15 && f <= 20 ? (
        <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0, zIndex: 30 }}>
          {Array.from({ length: 14 }, (_, i) => {
            const angle = (i / 14) * Math.PI * 2 + f * 0.2;
            const r1 = 210;
            const r2 = 260 + (f - 15) * 35;
            return (
              <line
                key={i}
                x1={540 + Math.cos(angle) * r1}
                y1={540 + Math.sin(angle) * r1}
                x2={540 + Math.cos(angle) * r2}
                y2={540 + Math.sin(angle) * r2}
                stroke="#00F0FF"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity={1 - (f - 15) / 6}
              />
            );
          })}
        </svg>
      ) : null}

      {/* Z-Layer 3: X-Crossing Dual Caution Tape */}
      <CautionTape localFrame={f} exitProgress={tapeExit} />

      {/* 1-frame White Lock-In Flash at 10.5s */}
      {isFlashFrame ? (
        <AbsoluteFill style={{ backgroundColor: '#FFFFFF', zIndex: 55 }} />
      ) : null}

      {/* 3-frame Dip to Black into S15 Breakdown */}
      <AbsoluteFill
        style={{
          backgroundColor: '#000000',
          opacity: dipToBlack,
          zIndex: 60,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

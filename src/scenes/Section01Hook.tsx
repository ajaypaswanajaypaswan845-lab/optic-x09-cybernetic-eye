import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { HalftoneBackground } from '../components/HalftoneBackground';
import { OpticEyeSVG } from '../components/OpticEyeSVG';
import { RotatingBadge } from '../components/RotatingBadge';
import { FONT_SERIF } from '../utils/timing';

/**
 * S01_HOOK (0.0s - 2.0s | Frames 0 - 60)
 * - Z-Layer 1: Huge white serif "GHOST" / "OPTIC" occluded by eye
 * - Z-Layer 2: OPTIC-X09 centered, 5% dolly-in, 1.5s pupil shrink + aperture glint
 * - Z-Layer 3: Top-right rotating circular badge
 * - VFX: 3-frame zoom punch at 0.0s, 2-frame horizontal scanline tear at 1.9s (frame 57-59)
 */
export const Section01Hook: React.FC = () => {
  const frame = useCurrentFrame(); // 0..59 (also global frame)
  const { fps } = useVideoConfig();

  // 3-frame radial zoom punch at 0.0s + steady 5% dolly-in across 2.0s
  const punch = interpolate(frame, [0, 3], [1.14, 1.0], {
    extrapolateRight: 'clamp',
  });
  const dollyIn = interpolate(frame, [0, 60], [1.0, 1.05], {
    extrapolateRight: 'clamp',
  });

  // 1.5s (frame 45): pupil micro-contraction + mechanical aperture glint
  const glintProgress = spring({
    frame: Math.max(0, frame - 45),
    fps,
    config: { damping: 14, stiffness: 240, mass: 0.6 },
  });
  const pupilScale =
    frame < 45
      ? 1.0
      : interpolate(frame, [45, 50, 59], [1.0, 0.72, 0.85], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const apertureGlint =
    frame < 45 ? 0 : interpolate(frame, [45, 49, 57], [0, 1, 0.2], { extrapolateRight: 'clamp' });

  // 1.9s (frames 57-59): 2-frame horizontal scanline tear foreshadowing S02
  const isTearing = frame >= 57;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* BG Layer: Electric Orange-Red + 45° Deep Magenta Halftone Dots */}
      <HalftoneBackground
        bgColor="#FF2A00"
        dotColor="#B80028"
        globalFrame={frame}
        dotSpacing={26}
        baseRadius={7.5}
        pulseStrength={0.08}
      />

      {/* Z-Layer 1: Huge White Bold Serif Typography (occluded by eye) */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          pointerEvents: 'none',
          zIndex: 10,
          transform: `scale(${punch})`,
        }}
      >
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 900,
            color: '#FFFFFF',
            fontSize: 278,
            lineHeight: 0.86,
            letterSpacing: -6,
            textAlign: 'center',
            width: '100%',
            userSelect: 'none',
          }}
        >
          <div>GHOST</div>
          <div>OPTIC</div>
        </div>
      </AbsoluteFill>

      {/* Z-Layer 2: OPTIC-X09 Cybernetic Eye Subject */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
          transform: `scale(${punch * dollyIn})`,
        }}
      >
        <OpticEyeSVG
          variant="standard"
          size={560}
          pupilScale={pupilScale}
          apertureGlint={apertureGlint}
          rotationDeg={glintProgress * 22}
        />
      </AbsoluteFill>

      {/* Z-Layer 3: Top-Right Rotating Circular Stamp */}
      <RotatingBadge globalFrame={frame} />

      {/* 1.9s Horizontal Scanline Tear Precursor */}
      {isTearing ? (
        <AbsoluteFill style={{ zIndex: 50, pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              top: 290,
              left: 0,
              right: 0,
              height: 44,
              backgroundColor: 'rgba(0, 240, 255, 0.38)',
              transform: 'translateX(28px)',
              mixBlendMode: 'difference',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 660,
              left: 0,
              right: 0,
              height: 26,
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              transform: 'translateX(-34px)',
            }}
          />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

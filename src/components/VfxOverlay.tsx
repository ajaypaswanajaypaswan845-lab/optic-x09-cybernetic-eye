import React, { useId } from 'react';
import { AbsoluteFill } from 'remotion';

/**
 * Chromatic aberration (RGB split) wrapper.
 * Renders red-tinted left offset and cyan/blue-tinted right offset around children.
 */
export const RgbSplit: React.FC<{
  offsetPx: number;
  children: React.ReactNode;
}> = ({ offsetPx, children }) => {
  if (Math.abs(offsetPx) < 0.5) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <AbsoluteFill>{children}</AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `translateX(${-offsetPx}px)`,
          opacity: 0.42,
          mixBlendMode: 'screen',
          filter: 'saturate(2.5) hue-rotate(-35deg)',
          pointerEvents: 'none',
        }}
      >
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `translateX(${offsetPx}px)`,
          opacity: 0.42,
          mixBlendMode: 'screen',
          filter: 'saturate(2.5) hue-rotate(155deg)',
          pointerEvents: 'none',
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Letterbox: React.FC<{ barHeight?: number }> = ({ barHeight = 140 }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 60 }}>
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: barHeight,
        backgroundColor: '#000000',
      }}
    />
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: barHeight,
        backgroundColor: '#000000',
      }}
    />
  </AbsoluteFill>
);

export const FilmGrain: React.FC<{ opacity?: number; seed?: number }> = ({
  opacity = 0.08,
  seed = 1,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 55, opacity }}>
      <svg width="1080" height="1080">
        <filter id={`grain-${uid}`}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            seed={seed}
            stitchTiles="stitch"
          />
        </filter>
        <rect width="1080" height="1080" filter={`url(#grain-${uid})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const ShockwaveRing: React.FC<{
  progress: number;
  color?: string;
}> = ({ progress, color = '#FFFFFF' }) => {
  if (progress <= 0 || progress >= 1) return null;
  const r = 60 + progress * 680;
  const opacity = (1 - progress) * 0.85;
  const strokeWidth = Math.max(2, (1 - progress) * 28);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 45 }}>
      <svg width="1080" height="1080" viewBox="0 0 1080 1080">
        <circle
          cx="540"
          cy="540"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          opacity={opacity}
        />
      </svg>
    </AbsoluteFill>
  );
};

import React, { useId } from 'react';
import { AbsoluteFill } from 'remotion';
import { beatPulse } from '../utils/timing';

interface HalftoneBackgroundProps {
  bgColor: string;
  dotColor: string;
  /** Optional second dot layer for S04 CMYK misregistration effect */
  secondaryDotColor?: string;
  /** Global frame for 120 BPM 8% radius breathing and exact 990-frame loop alignment */
  globalFrame: number;
  dotSpacing?: number;
  baseRadius?: number;
  pulseStrength?: number;
  angleDeg?: number;
  opacity?: number;
  scanlines?: boolean;
  vignette?: boolean;
}

export const HalftoneBackground: React.FC<HalftoneBackgroundProps> = ({
  bgColor,
  dotColor,
  secondaryDotColor,
  globalFrame,
  dotSpacing = 26,
  baseRadius = 7.5,
  pulseStrength = 0.08,
  angleDeg = 45,
  opacity = 1,
  scanlines = false,
  vignette = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const pulse = beatPulse(globalFrame, 2.8);
  const radius = baseRadius * (1 + pulse * pulseStrength);

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, overflow: 'hidden' }}>
      <svg
        width="1080"
        height="1080"
        viewBox="0 0 1080 1080"
        style={{ position: 'absolute', inset: 0, opacity }}
      >
        <defs>
          <pattern
            id={`ht-${uid}`}
            width={dotSpacing}
            height={dotSpacing}
            patternUnits="userSpaceOnUse"
            patternTransform={`rotate(${angleDeg})`}
          >
            <circle cx={dotSpacing / 2} cy={dotSpacing / 2} r={radius} fill={dotColor} />
          </pattern>
          {secondaryDotColor ? (
            <pattern
              id={`ht2-${uid}`}
              width={dotSpacing}
              height={dotSpacing}
              patternUnits="userSpaceOnUse"
              patternTransform={`rotate(${angleDeg + 3}) translate(5, -4)`}
            >
              <circle
                cx={dotSpacing / 2}
                cy={dotSpacing / 2}
                r={radius * 0.85}
                fill={secondaryDotColor}
                opacity={0.78}
              />
            </pattern>
          ) : null}
        </defs>
        <rect width="1080" height="1080" fill={`url(#ht-${uid})`} />
        {secondaryDotColor ? (
          <rect
            width="1080"
            height="1080"
            fill={`url(#ht2-${uid})`}
            style={{ mixBlendMode: 'screen' }}
          />
        ) : null}
      </svg>

      {scanlines ? (
        <AbsoluteFill
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 2px, transparent 2px, transparent 5px)',
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {vignette ? (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(circle at 50% 50%, transparent 45%, rgba(0,0,0,0.55) 100%)',
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

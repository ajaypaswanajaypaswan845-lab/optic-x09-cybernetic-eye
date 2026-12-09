import React, { useId } from 'react';
import { FONT_MONO, TOTAL_FRAMES } from '../utils/timing';

interface RotatingBadgeProps {
  /** Global frame (0..990) so frame 0 and frame 990 match phase with 0° error */
  globalFrame: number;
  size?: number;
  color?: string;
  opacity?: number;
  top?: number;
  right?: number;
}

export const RotatingBadge: React.FC<RotatingBadgeProps> = ({
  globalFrame,
  size = 188,
  color = '#FFFFFF',
  opacity = 1,
  top = 42,
  right = 42,
}) => {
  const uid = useId().replace(/:/g, '');
  // 6 full revolutions across 990 frames => seamless 0° alignment at frame 0 and frame 990
  const rotation = (globalFrame / TOTAL_FRAMES) * 360 * 6;

  return (
    <div
      style={{
        position: 'absolute',
        top,
        right,
        width: size,
        height: size,
        opacity,
        pointerEvents: 'none',
        zIndex: 40,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.35))' }}
      >
        <defs>
          <path
            id={`badge-circle-${uid}`}
            d="M 100,100 m -74,0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0"
          />
        </defs>

        {/* Rotating text ring */}
        <g transform={`rotate(${rotation} 100 100)`}>
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeDasharray="6 6"
            opacity="0.7"
          />
          <text
            fill={color}
            fontSize="12.5"
            fontWeight="700"
            fontFamily={FONT_MONO}
            letterSpacing="3.1"
          >
            <textPath href={`#badge-circle-${uid}`} startOffset="0%">
              SECTION 9 // PUBLIC SECURITY // EST.2029 //
            </textPath>
          </text>
        </g>

        {/* Static center minimal crosshair */}
        <g stroke={color} strokeWidth="2" strokeLinecap="square">
          <circle cx="100" cy="100" r="24" fill="none" strokeWidth="1.5" opacity="0.85" />
          <line x1="100" y1="68" x2="100" y2="88" />
          <line x1="100" y1="112" x2="100" y2="132" />
          <line x1="68" y1="100" x2="88" y2="100" />
          <line x1="112" y1="100" x2="132" y2="100" />
          <circle cx="100" cy="100" r="2.5" fill={color} stroke="none" />
        </g>
      </svg>
    </div>
  );
};

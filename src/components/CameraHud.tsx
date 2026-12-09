import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT_MONO, formatTimecode, seededRandom } from '../utils/timing';

interface CameraHudProps {
  globalFrame: number;
  specs: string;
  afLocked?: boolean;
  showHistogram?: boolean;
  warningText?: string;
  overflowMode?: boolean;
  timecodeOverride?: string;
  opacity?: number;
}

export const CameraHud: React.FC<CameraHudProps> = ({
  globalFrame,
  specs,
  afLocked = false,
  showHistogram = false,
  warningText,
  overflowMode = false,
  timecodeOverride,
  opacity = 1,
}) => {
  const recBlink = Math.floor(globalFrame / 6) % 2 === 0;
  const tc = timecodeOverride ?? formatTimecode(globalFrame);
  const strokeColor = overflowMode ? '#FF2A00' : '#FFFFFF';

  const histogramBars = Array.from({ length: 18 }, (_, i) => {
    const h = 12 + Math.floor(seededRandom(globalFrame * 31 + i * 17) * 72);
    return h;
  });

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        zIndex: 35,
        opacity,
        fontFamily: FONT_MONO,
        color: strokeColor,
      }}
    >
      {/* 1px outer frame & L-brackets */}
      <svg width="1080" height="1080" viewBox="0 0 1080 1080" style={{ position: 'absolute', inset: 0 }}>
        {/* Four corner L-shaped crop marks */}
        <g stroke={strokeColor} strokeWidth="2.5" fill="none">
          <path d="M 48 104 L 48 48 L 104 48" />
          <path d="M 976 48 L 1032 48 L 1032 104" />
          <path d="M 48 976 L 48 1032 L 104 1032" />
          <path d="M 976 1032 L 1032 1032 L 1032 976" />
        </g>

        {/* Rule of thirds ultra-fine guide */}
        <g stroke={strokeColor} strokeWidth="1" opacity="0.22">
          <line x1="360" y1="72" x2="360" y2="1008" />
          <line x1="720" y1="72" x2="720" y2="1008" />
          <line x1="72" y1="360" x2="1008" y2="360" />
          <line x1="72" y1="720" x2="1008" y2="720" />
        </g>

        {/* Center AF reticle */}
        <g
          stroke={afLocked ? '#00FF66' : strokeColor}
          strokeWidth={afLocked ? '2.5' : '1.5'}
          fill="none"
        >
          <path d="M 465 495 L 465 465 L 495 465" />
          <path d="M 585 465 L 615 465 L 615 495" />
          <path d="M 465 585 L 465 615 L 495 615" />
          <path d="M 585 615 L 615 615 L 615 585" />
          <line x1="540" y1="526" x2="540" y2="554" />
          <line x1="526" y1="540" x2="554" y2="540" />
        </g>
      </svg>

      {/* Top Left: REC + RAW 12-BIT */}
      <div
        style={{
          position: 'absolute',
          top: 66,
          left: 72,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 2,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: '#FF1E1E',
              opacity: recBlink ? 1 : 0.15,
              boxShadow: '0 0 12px #FF1E1E',
            }}
          />
          REC
        </span>
        <span
          style={{
            border: `1.5px solid ${strokeColor}`,
            padding: '2px 10px',
            fontSize: 16,
          }}
        >
          RAW 12-BIT
        </span>
      </div>

      {/* Top Right: Camera Specs */}
      <div
        style={{
          position: 'absolute',
          top: 68,
          right: 72,
          fontSize: 21,
          fontWeight: 700,
          letterSpacing: 1.8,
          textAlign: 'right',
        }}
      >
        {specs}
      </div>

      {/* AF-C LOCKED pill */}
      {afLocked ? (
        <div
          style={{
            position: 'absolute',
            top: 626,
            left: '50%',
            transform: 'translateX(-50%)',
            color: '#00FF66',
            border: '1.5px solid #00FF66',
            backgroundColor: 'rgba(0, 20, 8, 0.72)',
            padding: '4px 14px',
            fontSize: 17,
            fontWeight: 700,
            letterSpacing: 2,
          }}
        >
          [AF-C LOCKED]
        </div>
      ) : null}

      {/* Right vertical pixel histogram (S03) */}
      {showHistogram ? (
        <div
          style={{
            position: 'absolute',
            right: 68,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            padding: '10px 8px',
            border: '1px solid rgba(255,255,255,0.65)',
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
        >
          {histogramBars.map((w, idx) => (
            <div
              key={idx}
              style={{
                width: w,
                height: 6,
                backgroundColor: idx % 3 === 0 ? '#00F0FF' : '#FFFFFF',
                alignSelf: 'flex-end',
              }}
            />
          ))}
        </div>
      ) : null}

      {/* Red warning banner (S04) */}
      {warningText ? (
        <div
          style={{
            position: 'absolute',
            top: 138,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#FF0033',
            color: '#FFFFFF',
            padding: '8px 26px',
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: 3,
            boxShadow: '0 0 24px rgba(255,0,51,0.65)',
          }}
        >
          ▲ {warningText} ▲
        </div>
      ) : null}

      {/* Bottom Center Timecode */}
      <div
        style={{
          position: 'absolute',
          bottom: 66,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: 4,
          backgroundColor: 'rgba(0,0,0,0.52)',
          border: `1px solid ${strokeColor}`,
          padding: '6px 22px',
        }}
      >
        {tc}
      </div>
    </AbsoluteFill>
  );
};

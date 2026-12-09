import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { HalftoneBackground } from '../components/HalftoneBackground';
import { OpticEyeSVG } from '../components/OpticEyeSVG';
import { RgbSplit } from '../components/VfxOverlay';
import { EyeVariant } from '../types';
import { FONT_DISPLAY, FONT_MONO } from '../utils/timing';

interface MacroShotProps {
  globalStart: number;
  letter: string;
  tag: string;
  tagPos: React.CSSProperties;
  bgColor: string;
  dotColor: string;
  variant: EyeVariant;
  whipIn: 'left' | 'right' | 'up' | 'down' | 'spin';
  whipOut: 'right' | 'up' | 'down' | 'spin' | 'slash';
  zoomScale?: number;
}

const MacroShot: React.FC<MacroShotProps> = ({
  globalStart,
  letter,
  tag,
  tagPos,
  bgColor,
  dotColor,
  variant,
  whipIn,
  whipOut,
  zoomScale = 1.65,
}) => {
  const f = useCurrentFrame(); // 0..14
  const globalFrame = globalStart + f;

  const inT = interpolate(f, [0, 3], [1, 0], { extrapolateRight: 'clamp' });
  const outT = interpolate(f, [12, 14], [0, 1], { extrapolateLeft: 'clamp' });

  let tx = 0;
  let ty = 0;
  let rot = 0;
  if (whipIn === 'left') tx -= inT * 420;
  if (whipIn === 'right') tx += inT * 420;
  if (whipIn === 'up') ty -= inT * 420;
  if (whipIn === 'down') ty += inT * 420;
  if (whipIn === 'spin') rot -= inT * 65;

  if (whipOut === 'right') tx += outT * 420;
  if (whipOut === 'up') ty -= outT * 420;
  if (whipOut === 'down') ty += outT * 420;
  if (whipOut === 'spin') rot += outT * 75;

  const blurPx = (inT + outT) * 7;

  return (
    <RgbSplit offsetPx={inT * 10 + outT * 10}>
      <AbsoluteFill
        style={{
          transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg)`,
          filter: blurPx > 0.5 ? `blur(${blurPx}px)` : 'none',
        }}
      >
        <HalftoneBackground
          bgColor={bgColor}
          dotColor={dotColor}
          globalFrame={globalFrame}
          dotSpacing={34}
          baseRadius={10}
        />

        {/* Z-Layer 1: Giant Single Letter spelling F - L - U - I - D */}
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
              fontFamily: FONT_DISPLAY,
              fontSize: 820,
              fontWeight: 900,
              color: '#FFFFFF',
              opacity: 0.9,
              lineHeight: 0.85,
              WebkitTextStroke: '8px #000000',
            }}
          >
            {letter}
          </div>
        </AbsoluteFill>

        {/* Z-Layer 2: Extreme Macro Eye Detail */}
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 20,
            transform: `scale(${interpolate(f, [0, 14], [zoomScale, zoomScale + 0.18])})`,
          }}
        >
          <OpticEyeSVG
            variant={variant}
            size={540}
            pupilScale={interpolate(f, [0, 14], [1.15, 0.42])}
            apertureGlint={0.95}
            rotationDeg={f * 14}
          />
        </AbsoluteFill>

        {/* Z-Layer 3: Micro Tag */}
        <div
          style={{
            position: 'absolute',
            zIndex: 35,
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: 2.5,
            color: '#FFFFFF',
            backgroundColor: '#000000',
            padding: '8px 18px',
            border: '2px solid #FFFFFF',
            ...tagPos,
          }}
        >
          {tag}
        </div>
      </AbsoluteFill>
    </RgbSplit>
  );
};

/**
 * S13_SPLIT_QUAD (9.0s - 10.0s | local 0..30 | global 270..300)
 * 15° diagonal skewed 4-quadrant split screen + rolling counter 000,000 -> 1,048,576
 */
const ShotS13SplitQuad: React.FC = () => {
  const f = useCurrentFrame(); // 0..29
  const { fps } = useVideoConfig();

  const panelSpring = spring({
    frame: f,
    fps,
    config: { damping: 11, stiffness: 260, mass: 0.65 },
  });

  // Gravity collapse into center at 9.9s (frames 27..29)
  const collapseScale = interpolate(f, [26, 29], [1, 0.32], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Rolling counter 000,000 -> 1,048,576 locking cleanly at frame 25 (9.85s)
  const countProgress = interpolate(f, [0, 25], [0, 1], {
    easing: Easing.out(Easing.exp),
    extrapolateRight: 'clamp',
  });
  const rawCount = Math.round(countProgress * 1048576);
  const formattedCount = rawCount.toLocaleString('en-US').padStart(7, '0');
  const isLocked = f >= 25;
  const counterBlur = isLocked ? 0 : interpolate(f, [0, 25], [6, 0.5]);

  const zoomPulse = 1 + Math.sin(f * 0.85) * 0.14;

  const quads: Array<{
    title: string;
    bg: string;
    variant: EyeVariant;
    gridArea: React.CSSProperties;
  }> = [
    {
      title: 'THERMAL_IR',
      bg: 'linear-gradient(135deg, #2D0066, #FF006E, #FF6600)',
      variant: 'thermal',
      gridArea: { top: 0, left: 0 },
    },
    {
      title: 'X-RAY_WIRE',
      bg: 'radial-gradient(circle, #0A2558, #040B1C)',
      variant: 'wireframe',
      gridArea: { top: 0, right: 0 },
    },
    {
      title: 'NVG_PHOSPHOR',
      bg: 'radial-gradient(circle, #0F3D18, #031106)',
      variant: 'nvg',
      gridArea: { bottom: 0, left: 0 },
    },
    {
      title: 'PBR_FULL_COLOR',
      bg: '#FF2A00',
      variant: 'standard',
      gridArea: { bottom: 0, right: 0 },
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* 15° Skewed 4-Quadrant Container */}
      <AbsoluteFill
        style={{
          transform: `scale(${panelSpring * collapseScale * 1.28}) skewX(-15deg)`,
          transformOrigin: 'center center',
        }}
      >
        {quads.map((q) => (
          <div
            key={q.title}
            style={{
              position: 'absolute',
              width: '50%',
              height: '50%',
              background: q.bg,
              border: '4px solid #000000',
              boxSizing: 'border-box',
              overflow: 'hidden',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              ...q.gridArea,
            }}
          >
            {/* Un-skew inner subject so the eye stays perfectly circular */}
            <div style={{ transform: `skewX(15deg) scale(${zoomPulse})` }}>
              <OpticEyeSVG
                variant={q.variant}
                size={310}
                pupilScale={0.65 + (f % 6) * 0.08}
                rotationDeg={f * 10}
              />
            </div>
            <div
              style={{
                position: 'absolute',
                top: 22,
                left: 28,
                transform: 'skewX(15deg)',
                fontFamily: FONT_MONO,
                fontSize: 16,
                fontWeight: 700,
                color: '#FFFFFF',
                backgroundColor: 'rgba(0,0,0,0.65)',
                padding: '4px 10px',
              }}
            >
              {q.title}
            </div>
          </div>
        ))}
      </AbsoluteFill>

      {/* Z-Layer 3: Giant Centered Rolling Counter 000,000 -> 1,048,576 */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 40,
          pointerEvents: 'none',
          transform: `scale(${collapseScale})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: 158,
              fontWeight: 900,
              color: isLocked ? '#CCFF00' : '#FFFFFF',
              letterSpacing: 3,
              lineHeight: 0.95,
              WebkitTextStroke: '6px #000000',
              textShadow: '0 14px 30px rgba(0,0,0,0.85)',
              filter: counterBlur > 0 ? `blur(${counterBlur}px)` : 'none',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formattedCount}
          </div>
          <div
            style={{
              backgroundColor: '#000000',
              color: '#FFFFFF',
              border: '3px solid #FFFFFF',
              borderRadius: 999,
              padding: '8px 28px',
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 3.5,
            }}
          >
            OPTICAL RESOLUTION // DPI
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Section04MontageAndSplit: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* S08 (6.5s - 7.0s) */}
      <Sequence from={0} durationInFrames={15}>
        <MacroShot
          globalStart={195}
          letter="F"
          tag="MACRO_01 // APERTURE"
          tagPos={{ bottom: 48, left: 48 }}
          bgColor="#00F0FF"
          dotColor="#FF007A"
          variant="tactical_barrel"
          whipIn="left"
          whipOut="right"
        />
      </Sequence>
      {/* S09 (7.0s - 7.5s) */}
      <Sequence from={15} durationInFrames={15}>
        <MacroShot
          globalStart={210}
          letter="L"
          tag="MACRO_02 // OIS_BIO"
          tagPos={{ top: 48, right: 48 }}
          bgColor="#7B00FF"
          dotColor="#CCFF00"
          variant="outfit_amber"
          whipIn="right"
          whipOut="up"
        />
      </Sequence>
      {/* S10 (7.5s - 8.0s) */}
      <Sequence from={30} durationInFrames={15}>
        <MacroShot
          globalStart={225}
          letter="U"
          tag="MACRO_03 // TITANIUM"
          tagPos={{ top: 48, left: 48 }}
          bgColor="#FF5500"
          dotColor="#0022CC"
          variant="split_shell"
          whipIn="up"
          whipOut="down"
        />
      </Sequence>
      {/* S11 (8.0s - 8.5s) */}
      <Sequence from={45} durationInFrames={15}>
        <MacroShot
          globalStart={240}
          letter="I"
          tag="MACRO_04 // MEMORY_REEL"
          tagPos={{ bottom: 48, right: 48 }}
          bgColor="#00FF66"
          dotColor="#0A0A0A"
          variant="standard"
          whipIn="down"
          whipOut="spin"
        />
      </Sequence>
      {/* S12 (8.5s - 9.0s) */}
      <Sequence from={60} durationInFrames={15}>
        <MacroShot
          globalStart={255}
          letter="D"
          tag="SYNCING..."
          tagPos={{ bottom: 72, left: '50%', transform: 'translateX(-50%)' }}
          bgColor="#FF0055"
          dotColor="#FFFFFF"
          variant="neural_pins"
          whipIn="spin"
          whipOut="slash"
        />
      </Sequence>
      {/* S13 (9.0s - 10.0s) */}
      <Sequence from={75} durationInFrames={30}>
        <ShotS13SplitQuad />
      </Sequence>
    </AbsoluteFill>
  );
};

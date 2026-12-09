import React from 'react';
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { CameraHud } from '../components/CameraHud';
import { HalftoneBackground } from '../components/HalftoneBackground';
import { OpticEyeSVG } from '../components/OpticEyeSVG';
import { RgbSplit } from '../components/VfxOverlay';
import { seededRandom } from '../utils/timing';

/**
 * S02_TRANS_01 (2.0s - 2.5s | local 0..15 | global 60..75)
 */
const ShotS02: React.FC = () => {
  const f = useCurrentFrame();
  const globalFrame = 60 + f;
  const rgbOffset = interpolate(f, [0, 3, 7], [14, 8, 0], { extrapolateRight: 'clamp' });
  const strobeOpacity = interpolate(f, [0, 2, 6], [0.75, 0.2, 0], { extrapolateRight: 'clamp' });

  return (
    <RgbSplit offsetPx={rgbOffset}>
      <HalftoneBackground
        bgColor="#CCFF00"
        dotColor="#0D0D0D"
        globalFrame={globalFrame}
        vignette
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `rotate(15deg) scale(${interpolate(f, [0, 15], [1.14, 1.24])})`,
        }}
      >
        <OpticEyeSVG variant="split_shell" size={620} pupilScale={0.85} rotationDeg={f * 4} />
      </AbsoluteFill>
      <CameraHud globalFrame={globalFrame} specs="ISO 3200 / F1.4 / 100mm" />
      <AbsoluteFill
        style={{ backgroundColor: '#FFFFFF', opacity: strobeOpacity, pointerEvents: 'none', zIndex: 48 }}
      />
    </RgbSplit>
  );
};

/**
 * S03_TRANS_02 (2.5s - 3.0s | local 0..15 | global 75..90)
 */
const ShotS03: React.FC = () => {
  const f = useCurrentFrame();
  const globalFrame = 75 + f;
  const rgbOffset = interpolate(f, [0, 4, 15], [20, 10, 4]);
  const shakeX = f < 3 ? (seededRandom(f * 13) - 0.5) * 26 : 0;
  const shakeY = f < 3 ? (seededRandom(f * 29) - 0.5) * 26 : 0;

  return (
    <RgbSplit offsetPx={rgbOffset}>
      <HalftoneBackground
        bgColor="#0038FF"
        dotColor="#00F0FF"
        globalFrame={globalFrame}
        dotSpacing={20}
        baseRadius={6}
        scanlines
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translate(${shakeX}px, ${shakeY}px) scale(${interpolate(f, [0, 15], [1.22, 1.38])})`,
        }}
      >
        <OpticEyeSVG
          variant="tactical_barrel"
          size={620}
          pupilScale={interpolate(f, [0, 15], [0.75, 1.18])}
          apertureGlint={0.9}
          rotationDeg={f * 12}
        />
      </AbsoluteFill>
      <CameraHud
        globalFrame={globalFrame}
        specs="ISO 6400 / F0.95 / 35mm"
        afLocked
        showHistogram
      />
    </RgbSplit>
  );
};

/**
 * S04_TRANS_03 (3.0s - 3.5s | local 0..15 | global 90..105)
 */
const ShotS04: React.FC = () => {
  const f = useCurrentFrame();
  const globalFrame = 90 + f;
  // 2fps stutter feel on first 6 frames
  const stutterFrame = f < 6 ? Math.floor(f / 3) * 3 : f;
  const jitterX = (seededRandom(stutterFrame * 41) - 0.5) * 18;
  const rgbOffset = f < 6 ? 18 : 6;

  return (
    <RgbSplit offsetPx={rgbOffset}>
      <HalftoneBackground
        bgColor="#FF006E"
        dotColor="#FFE600"
        secondaryDotColor="#00F0FF"
        globalFrame={globalFrame}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translateX(${jitterX}px) rotate(-12deg) scale(1.18)`,
        }}
      >
        <OpticEyeSVG
          variant="neural_pins"
          size={560}
          pupilScale={0.68}
          rotationDeg={stutterFrame * 9}
        />
      </AbsoluteFill>
      <CameraHud
        globalFrame={globalFrame}
        specs="ISO 12800 / 1/4000s / 50mm"
        warningText="WARNING: SYNAPSE OVERDRIVE"
      />
    </RgbSplit>
  );
};

/**
 * S05_TRANS_04 (3.5s - 4.0s | local 0..15 | global 105..120)
 */
const ShotS05: React.FC = () => {
  const f = useCurrentFrame();
  const globalFrame = 105 + f;
  const zoomScale = interpolate(f, [0, 11, 15], [1.1, 1.48, 2.35]);
  const vibX = (seededRandom(f * 53) - 0.5) * (8 + f * 1.4);
  const vibY = (seededRandom(f * 67) - 0.5) * (8 + f * 1.4);
  const isInvertFlash = f >= 13; // 2-frame full-screen invert flash before Drop 1

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#050505',
        filter: isInvertFlash ? 'invert(1)' : 'none',
      }}
    >
      {/* Radial White Speedlines converging to center */}
      <svg width="1080" height="1080" viewBox="0 0 1080 1080" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 48 }, (_, i) => {
          const angle = i * 7.5 + f * 2;
          const inner = 160 + (seededRandom(i * 19) * 140) * (1 - f / 15);
          return (
            <line
              key={i}
              x1="540"
              y1={540 - inner}
              x2="540"
              y2="-120"
              stroke="#FFFFFF"
              strokeWidth={i % 3 === 0 ? 4 : 1.5}
              opacity={0.75}
              transform={`rotate(${angle} 540 540)`}
            />
          );
        })}
      </svg>

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translate(${vibX}px, ${vibY}px) scale(${zoomScale})`,
          filter: f >= 10 ? `blur(${(f - 9) * 2.2}px)` : 'none',
        }}
      >
        <OpticEyeSVG variant="overcharge" size={560} pupilScale={1.32} apertureGlint={1} />
      </AbsoluteFill>

      <CameraHud
        globalFrame={globalFrame}
        specs="ISO MAX / OVERFLOW"
        timecodeOverride="00:00:03:29"
        overflowMode
        opacity={interpolate(f, [9, 13], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
      />
    </AbsoluteFill>
  );
};

export const Section02Transform: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={15}>
        <ShotS02 />
      </Sequence>
      <Sequence from={15} durationInFrames={15}>
        <ShotS03 />
      </Sequence>
      <Sequence from={30} durationInFrames={15}>
        <ShotS04 />
      </Sequence>
      <Sequence from={45} durationInFrames={15}>
        <ShotS05 />
      </Sequence>
    </AbsoluteFill>
  );
};

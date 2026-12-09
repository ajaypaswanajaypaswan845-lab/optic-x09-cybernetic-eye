import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { HalftoneBackground } from '../components/HalftoneBackground';
import { OpticEyeSVG } from '../components/OpticEyeSVG';
import { Letterbox, RgbSplit } from '../components/VfxOverlay';
import { EyeVariant } from '../types';
import { FONT_DISPLAY, FONT_MONO, FONT_SERIF, seededRandom } from '../utils/timing';

/**
 * S19-S24: 6-Shot Rapid 10-Frame Shutter Burst (15.0s - 17.0s | 60 frames)
 */
const BURST_SHOTS: Array<{
  counter: string;
  bg: string;
  dot: string;
  variant: EyeVariant;
  pupil: number;
  rot: number;
  scale: number;
  invert?: boolean;
}> = [
  { counter: '01/06', bg: '#FFE600', dot: '#0A0A0A', variant: 'standard', pupil: 0.35, rot: 0, scale: 1.45 },
  { counter: '02/06', bg: '#FF0055', dot: '#0038FF', variant: 'tactical_barrel', pupil: 0.72, rot: 12, scale: 1.55 },
  { counter: '03/06', bg: '#0044FF', dot: '#FFFFFF', variant: 'split_shell', pupil: 0.88, rot: -15, scale: 1.38 },
  { counter: '04/06', bg: '#00FF44', dot: '#0A0A0A', variant: 'overcharge', pupil: 0.62, rot: 0, scale: 1.62, invert: true },
  { counter: '05/06', bg: '#FF3300', dot: '#FFE600', variant: 'neural_pins', pupil: 0.55, rot: 10, scale: 1.5 },
  { counter: '06/06', bg: '#FFFFFF', dot: '#FF1133', variant: 'standard', pupil: 1.35, rot: 0, scale: 1.0 },
];

const BurstCard: React.FC<{ idx: number }> = ({ idx }) => {
  const f = useCurrentFrame(); // 0..9
  const spec = BURST_SHOTS[idx];
  const globalFrame = 450 + idx * 10 + f;
  const isFlash = f === 0;
  const isInvert = Boolean(spec.invert && (f === 2 || f === 3));

  return (
    <RgbSplit offsetPx={idx === 2 ? 12 : 0}>
      <AbsoluteFill style={{ filter: isInvert ? 'invert(1)' : 'none' }}>
        <HalftoneBackground
          bgColor={spec.bg}
          dotColor={spec.dot}
          globalFrame={globalFrame}
          dotSpacing={28}
          baseRadius={8}
        />
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            transform: `rotate(${spec.rot}deg) scale(${spec.scale})`,
          }}
        >
          <OpticEyeSVG
            variant={spec.variant}
            size={540}
            pupilScale={spec.pupil}
            apertureGlint={0.85}
            rotationDeg={f * 15}
          />
        </AbsoluteFill>

        {/* Top-Right Giant Monospace Counter 01/06 .. 06/06 */}
        <div
          style={{
            position: 'absolute',
            top: 42,
            right: 46,
            fontFamily: FONT_MONO,
            fontSize: 82,
            fontWeight: 900,
            color: idx === 5 && f >= 6 ? '#FF0033' : '#FFFFFF',
            WebkitTextStroke: '3px #000000',
            zIndex: 40,
          }}
        >
          {spec.counter}
        </div>

        {/* Bottom-Left SHUTTER_BURST label */}
        <div
          style={{
            position: 'absolute',
            bottom: 46,
            left: 46,
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 800,
            color: '#FFFFFF',
            backgroundColor: '#000000',
            padding: '6px 16px',
            letterSpacing: 3,
            zIndex: 40,
          }}
        >
          SHUTTER_BURST
        </div>

        {isFlash ? (
          <AbsoluteFill style={{ backgroundColor: '#FFFFFF', opacity: 0.72, zIndex: 50 }} />
        ) : null}
      </AbsoluteFill>
    </RgbSplit>
  );
};

/**
 * S25-S28: SURREAL TWIST #3 — Pixel-Locked Match-Cut Cross-Dimensional Outfits (17.0s - 20.0s | 90 frames)
 */
const OUTFITS: Array<{
  duration: number;
  startGlobal: number;
  variant: EyeVariant;
  bg: string;
  dot: string;
  bgWord: string;
  bgFont: string;
  verticalWord?: boolean;
  topHud: string;
  bottomSpec: string;
}> = [
  {
    duration: 23,
    startGlobal: 510,
    variant: 'outfit_tactical',
    bg: '#FF4D00',
    dot: '#1B1D20',
    bgWord: 'TACTICAL',
    bgFont: FONT_DISPLAY,
    topHud: 'OUTFIT 01/04 // BATOU-SPEC',
    bottomSpec: 'WEIGHT: 48g | ZOOM: 120X',
  },
  {
    duration: 22,
    startGlobal: 533,
    variant: 'outfit_kintsugi',
    bg: '#E60012',
    dot: '#FFD700',
    bgWord: '金繕',
    bgFont: FONT_SERIF,
    verticalWord: true,
    topHud: 'OUTFIT 02/04 // KINTSUGI-EDITION',
    bottomSpec: 'GLAZE: SONG-CELADON | CORE: BRASS',
  },
  {
    duration: 23,
    startGlobal: 555,
    variant: 'outfit_tamagotchi',
    bg: '#FF33CC',
    dot: '#00FFFF',
    bgWord: 'Y2K-PET',
    bgFont: FONT_DISPLAY,
    topHud: 'OUTFIT 03/04 // GUMMY-LCD',
    bottomSpec: 'OS: 8-BIT HEARTBEAT | SUGAR: 0%',
  },
  {
    duration: 22,
    startGlobal: 578,
    variant: 'outfit_amber',
    bg: '#004D26',
    dot: '#B8FF00',
    bgWord: 'ORGANIC',
    bgFont: FONT_SERIF,
    topHud: 'OUTFIT 04/04 // AMBER-SPORE',
    bottomSpec: 'LINK: MYCELIUM NET | BIO-SYNC 100%',
  },
];

const OutfitCard: React.FC<{ idx: number }> = ({ idx }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = OUTFITS[idx];
  const globalFrame = o.startGlobal + f;

  // 2-frame bounce pop locked to exact center (540, 540)
  const pop = spring({
    frame: f,
    fps,
    config: { damping: 10, stiffness: 320, mass: 0.5 },
  });
  const bounceScale = interpolate(pop, [0, 1], [0.92, 1.0]);

  // Spin whip exit on last 4 frames of Outfit 04 into Glitch VHS
  const spinExit =
    idx === 3 ? interpolate(f, [18, 21], [0, 140], { extrapolateLeft: 'clamp' }) : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <HalftoneBackground
        bgColor={o.bg}
        dotColor={o.dot}
        globalFrame={globalFrame}
        dotSpacing={28}
        baseRadius={8.5}
      />

      {/* Z-Layer 1: Giant Typography Behind Eye */}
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
            fontFamily: o.bgFont,
            fontSize: o.verticalWord ? 360 : 210,
            fontWeight: 900,
            color: '#FFFFFF',
            opacity: 0.92,
            writingMode: o.verticalWord ? 'vertical-rl' : 'horizontal-tb',
            letterSpacing: o.verticalWord ? 24 : -4,
            lineHeight: 0.95,
          }}
        >
          {o.bgWord}
        </div>
      </AbsoluteFill>

      {/* Z-Layer 2: Match-Cut Centered Eye (1-pixel exact anchor) */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
          transform: `scale(${bounceScale}) rotate(${spinExit}deg)`,
        }}
      >
        <OpticEyeSVG
          variant={o.variant}
          size={540}
          pupilScale={idx === 2 ? 0.92 + Math.abs(Math.sin(f * 0.5)) * 0.25 : 0.96}
          rotationDeg={f * 4.5}
        />
      </AbsoluteFill>

      {/* Z-Layer 3: Top Capsule HUD */}
      <div
        style={{
          position: 'absolute',
          top: 48,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 40,
          backgroundColor: '#0A0A0A',
          color: '#FFFFFF',
          border: '3px solid #FFFFFF',
          borderRadius: 999,
          padding: '10px 30px',
          fontFamily: FONT_MONO,
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: 2.5,
          whiteSpace: 'nowrap',
        }}
      >
        {o.topHud}
      </div>

      {/* Z-Layer 3: Bottom Spec Bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 48,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 40,
          backgroundColor: 'rgba(0,0,0,0.82)',
          color: '#FFFFFF',
          border: '2px solid rgba(255,255,255,0.75)',
          padding: '8px 26px',
          fontFamily: FONT_MONO,
          fontSize: 20,
          fontWeight: 700,
          letterSpacing: 2,
          whiteSpace: 'nowrap',
        }}
      >
        {o.bottomSpec}
      </div>
    </AbsoluteFill>
  );
};

/**
 * S29_GLITCH_VHS (20.0s - 21.5s | 45 frames | global 600..645)
 */
const ShotS29GlitchVhs: React.FC = () => {
  const f = useCurrentFrame(); // 0..44
  const variants: EyeVariant[] = [
    'standard',
    'outfit_tactical',
    'outfit_kintsugi',
    'outfit_tamagotchi',
    'outfit_amber',
  ];
  const activeVariant = variants[Math.floor(f / 2) % variants.length];
  const roll = interpolate(f, [0, 42], [0, 720]);
  const diveScale = interpolate(f, [0, 40], [1.0, 2.6]);
  const rgbShift = 22 + (seededRandom(f * 23) * 18);

  // 21.45s (frames 42..44): CRT power-off vertical collapse to white line -> center dot
  const isCrtOff = f >= 42;
  const crtScaleY = isCrtOff ? interpolate(f, [42, 44], [0.025, 0.004]) : 1;
  const crtScaleX = isCrtOff ? interpolate(f, [42, 44], [1.0, 0.03]) : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#020203', overflow: 'hidden' }}>
      <RgbSplit offsetPx={isCrtOff ? 0 : rgbShift}>
        <AbsoluteFill
          style={{
            transform: `scale(${crtScaleX}, ${crtScaleY})`,
            backgroundColor: isCrtOff ? '#FFFFFF' : '#080510',
          }}
        >
          {!isCrtOff ? (
            <>
              <AbsoluteFill
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  transform: `rotate(${roll}deg) scale(${diveScale})`,
                }}
              >
                <OpticEyeSVG variant={activeVariant} size={540} pupilScale={1.2} />
              </AbsoluteFill>

              {/* VHS Tracking Bars & Green/Purple Datamosh Blocks */}
              {Array.from({ length: 12 }, (_, i) => {
                const top = Math.floor(seededRandom(f * 17 + i * 29) * 820) + 120;
                const h = 10 + Math.floor(seededRandom(f * 31 + i) * 34);
                const bg =
                  i % 3 === 0
                    ? 'rgba(0,255,102,0.55)'
                    : i % 3 === 1
                    ? 'rgba(192,38,211,0.55)'
                    : 'rgba(255,255,255,0.45)';
                return (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      top,
                      left: 0,
                      right: 0,
                      height: h,
                      backgroundColor: bg,
                      mixBlendMode: 'difference',
                    }}
                  />
                );
              })}

              {/* VCR Green Monospace Overlay */}
              <div
                style={{
                  position: 'absolute',
                  top: 162,
                  left: 42 + (seededRandom(f * 11) - 0.5) * 18,
                  fontFamily: FONT_MONO,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#39FF14',
                  textShadow: '2px 0 #FF0055, -2px 0 #00F0FF',
                  zIndex: 50,
                }}
              >
                PLAY ► SP 00:20:{String(Math.floor(f / 30)).padStart(2, '0')}
              </div>

              {/* Center Glitch Error Box */}
              {f % 4 !== 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: `translate(-50%, -50%) translate(${(seededRandom(f * 7) - 0.5) * 30}px, 0)`,
                    backgroundColor: '#FF0033',
                    color: '#FFFFFF',
                    padding: '14px 28px',
                    fontFamily: FONT_MONO,
                    fontSize: 30,
                    fontWeight: 900,
                    letterSpacing: 3,
                    whiteSpace: 'nowrap',
                    zIndex: 55,
                  }}
                >
                  SIGNAL_LOST // ENTERING_THE_NET
                </div>
              ) : null}
            </>
          ) : null}
        </AbsoluteFill>
      </RgbSplit>
      <Letterbox barHeight={140} />
    </AbsoluteFill>
  );
};

/**
 * S30_PRE_DROP_VOID (21.5s - 22.0s | 15 frames | global 645..660)
 */
const ShotS30PreDropVoid: React.FC = () => {
  const f = useCurrentFrame(); // 0..14
  // 21.75s (f=7..8): subtle deep-breath expansion; 21.95s (f=13..14): 180° fisheye white burst
  const dotSize = interpolate(f, [0, 6, 9, 12, 14], [12, 12, 22, 16, 1300], {
    extrapolateRight: 'clamp',
  });
  const showWhisper = f === 9 || f === 10; // 21.8s 2-frame flash

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#000000',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: '50%',
          backgroundColor: f >= 13 ? '#FFFFFF' : '#7DD3FC',
          boxShadow:
            f >= 13
              ? '0 0 120px #FFFFFF'
              : '0 0 24px #38BDF8, 0 0 54px rgba(56,189,248,0.65)',
        }}
      />
      {showWhisper ? (
        <div
          style={{
            position: 'absolute',
            top: 590,
            fontFamily: FONT_MONO,
            fontSize: 18,
            letterSpacing: 8,
            color: '#E0F2FE',
          }}
        >
          OPEN YOUR EYES
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const Section07Riser: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* S19-S24: 6 × 10-frame Shutter Burst (0..60) */}
      {BURST_SHOTS.map((_, i) => (
        <Sequence key={`burst-${i}`} from={i * 10} durationInFrames={10}>
          <BurstCard idx={i} />
        </Sequence>
      ))}

      {/* S25-S28: 4 Cross-Dimensional Outfits (60..150) */}
      <Sequence from={60} durationInFrames={23}>
        <OutfitCard idx={0} />
      </Sequence>
      <Sequence from={83} durationInFrames={22}>
        <OutfitCard idx={1} />
      </Sequence>
      <Sequence from={105} durationInFrames={23}>
        <OutfitCard idx={2} />
      </Sequence>
      <Sequence from={128} durationInFrames={22}>
        <OutfitCard idx={3} />
      </Sequence>

      {/* S29: VHS Glitch Collapse (150..195) */}
      <Sequence from={150} durationInFrames={45}>
        <ShotS29GlitchVhs />
      </Sequence>

      {/* S30: 0.5s Golden Silence Void (195..210) */}
      <Sequence from={195} durationInFrames={15}>
        <ShotS30PreDropVoid />
      </Sequence>
    </AbsoluteFill>
  );
};

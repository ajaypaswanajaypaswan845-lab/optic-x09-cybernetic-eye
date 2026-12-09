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
import { RotatingBadge } from '../components/RotatingBadge';
import { RgbSplit } from '../components/VfxOverlay';
import { EyeVariant } from '../types';
import { beatPulse, FONT_DISPLAY, FONT_MONO, FONT_SERIF } from '../utils/timing';

/**
 * S31_DREAMSCAPE_01 (22.0s - 24.5s | local 0..75 | global 660..735)
 * S32_DREAMSCAPE_02 (24.5s - 27.0s | local 75..150 | global 735..810)
 * SURREAL TWIST #4: Liminal Poolrooms + Escher Sushi Conveyor Belt of Eyes + 24.5s Gaze Reversal
 */
const ShotDreamscape: React.FC = () => {
  const f = useCurrentFrame(); // 0..149
  const globalFrame = 660 + f;
  const isGazeLock = f >= 75; // 24.5s exact drop!

  // 120 BPM fisheye breathing
  const fisheyeBreath = 1 + beatPulse(globalFrame, 2.4) * 0.045;
  // 24.5s (f=75..77): 2-frame impact punch + RGB split
  const lockImpactScale = isGazeLock
    ? interpolate(f, [75, 78, 84], [1.14, 1.02, 1.0], { extrapolateRight: 'clamp' })
    : 1;
  const lockRgb = isGazeLock
    ? interpolate(f, [75, 79], [16, 0], { extrapolateRight: 'clamp' })
    : 0;

  // Spiral ascent & dive into hero eye (f=90..149)
  const spiralRot = interpolate(f, [90, 149], [0, 360], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const diveZoom = interpolate(f, [90, 149], [1, 2.45], {
    easing: Easing.in(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Conveyor belt stops dead at frame 75!
  const beltOffset = isGazeLock ? 75 * 14 : f * 14;

  const variants: EyeVariant[] = [
    'standard',
    'outfit_kintsugi',
    'outfit_tamagotchi',
    'outfit_amber',
    'outfit_tactical',
  ];

  // 3 Escher curved conveyor tiers
  const tiers = [
    { y: 315, scale: 0.42, dir: 1, count: 7 },
    { y: 540, scale: 0.72, dir: -1, count: 5 },
    { y: 805, scale: 1.05, dir: 1, count: 4 },
  ];

  return (
    <RgbSplit offsetPx={lockRgb}>
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, #FFD6EC 0%, #E8F7F7 34%, #8CE0E8 72%, #5BBED0 100%)',
          overflow: 'hidden',
          transform: `scale(${fisheyeBreath * lockImpactScale * diveZoom}) rotate(${spiralRot}deg)`,
          filter: f >= 143 ? `blur(${(f - 142) * 3.5}px)` : 'none',
        }}
      >
        {/* Liminal Poolrooms 5cm White-Cyan Mosaic Tile Arches */}
        <svg width="1080" height="1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <pattern id="pool-tiles" width="32" height="32" patternUnits="userSpaceOnUse">
              <rect width="32" height="32" fill="none" stroke="#99D8DF" strokeWidth="1.2" opacity="0.65" />
            </pattern>
          </defs>
          <rect width="1080" height="1080" fill="url(#pool-tiles)" />

          {/* Perspective poolroom arches */}
          {[140, 290, 440].map((r, i) => (
            <path
              key={i}
              d={`M ${540 - r} 1080 L ${540 - r} 460 A ${r} ${r} 0 0 1 ${540 + r} 460 L ${540 + r} 1080`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={18 - i * 4}
              opacity={0.42}
            />
          ))}
        </svg>

        {/* Z-Layer 1: Giant 3D-Space Silver-White Serif Backdrop */}
        <AbsoluteFill
          style={{
            justifyContent: 'flex-start',
            alignItems: 'center',
            paddingTop: 120,
            zIndex: 8,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontSize: isGazeLock ? 104 : 114,
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: 10,
              textAlign: 'center',
              textShadow: '0 8px 32px rgba(14,116,144,0.45)',
              transform: 'scaleY(1.45)',
              opacity: 0.92,
            }}
          >
            {isGazeLock ? 'AND INFINITE' : 'THE NET IS VAST'}
          </div>
          {isGazeLock ? (
            <div
              style={{
                marginTop: 28,
                fontFamily: FONT_SERIF,
                fontSize: 38,
                fontWeight: 700,
                color: '#0E7490',
                letterSpacing: 14,
              }}
            >
              无限凝视
            </div>
          ) : null}
        </AbsoluteFill>

        {/* Escher Chrome Sushi Conveyor Belts + Porcelain Plates of Eyes */}
        {tiers.map((tier, tIdx) => (
          <div
            key={tIdx}
            style={{
              position: 'absolute',
              top: tier.y - 80,
              left: -180,
              width: 1440,
              height: 160,
              zIndex: 15 + tIdx * 4,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {/* Chrome conveyor track */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 96,
                height: 36 * tier.scale,
                background:
                  'linear-gradient(180deg, #FFFFFF 0%, #94A3B8 45%, #334155 100%)',
                borderTop: '2px solid #FFFFFF',
                borderBottom: '3px solid #1E293B',
                boxShadow: '0 14px 26px rgba(14,116,144,0.28)',
              }}
            />

            {/* Plates carrying OPTIC-X09 variants */}
            {Array.from({ length: tier.count + 2 }, (_, i) => {
              const spacing = 1440 / tier.count;
              const rawX = (i * spacing + beltOffset * tier.dir * tier.scale) % 1440;
              const x = rawX < 0 ? rawX + 1440 : rawX;
              const variant =
                tIdx === 1 && i === 2
                  ? 'standard'
                  : variants[(i + tIdx * 2) % variants.length];
              // Before 24.5s eyes look along belt direction; at 24.5s ALL snap dead onto the camera (0, 0)!
              const gazeX = isGazeLock ? 0 : tier.dir * 0.72;
              const pupilScale = isGazeLock ? 0.58 : 1.05;

              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: x - 110,
                    top: 10,
                    transform: `scale(${tier.scale})`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <OpticEyeSVG
                    variant={variant}
                    size={168}
                    gazeX={gazeX}
                    pupilScale={pupilScale}
                    apertureGlint={isGazeLock ? 0.9 : 0.15}
                  />
                  {/* Bone-china white sushi saucer */}
                  <div
                    style={{
                      marginTop: -24,
                      width: 196,
                      height: 34,
                      borderRadius: '50%',
                      background:
                        'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 65%, #94A3B8 100%)',
                      border: '2px solid #CBD5E1',
                      boxShadow: '0 10px 18px rgba(0,0,0,0.22)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}

        {/* Z-Layer 3: Minimal Bottom-Right Frame Tag + Gaze Lock Crosshairs */}
        <div
          style={{
            position: 'absolute',
            bottom: 36,
            right: 42,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            color: '#0E7490',
            backgroundColor: 'rgba(255,255,255,0.72)',
            padding: '6px 14px',
            letterSpacing: 2,
            zIndex: 45,
          }}
        >
          DREAMCORE // ∞
        </div>
      </AbsoluteFill>
    </RgbSplit>
  );
};

/**
 * S33-S35: 360° Studio Turntable (27.0s - 30.0s | 90 frames | global 810..900)
 */
const ShotTurntable: React.FC = () => {
  const f = useCurrentFrame(); // 0..89
  const { fps } = useVideoConfig();
  const globalFrame = 810 + f;

  // 0° -> 360° with smooth buffer at 350°..360°
  const yawDeg = interpolate(f, [0, 82, 89], [0, 350, 360], {
    easing: Easing.out(Easing.quad),
    extrapolateRight: 'clamp',
  });
  const scalePull = interpolate(f, [60, 89], [1.03, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Simulated 3D horizontal turntable perspective squeeze
  const yawRad = (yawDeg * Math.PI) / 180;
  const frontFacing = Math.cos(yawRad); // 1 at front, -1 at back
  const showBackPins = frontFacing < -0.2;

  // 29.85s (f=85..89): all 3 pills fly outward
  const pillsFlyOut = interpolate(f, [84, 89], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 29.75s - 30.0s (f=82..89): Circular Iris Halftone Wipe back to #FF2A00
  const irisWipeR = interpolate(f, [82, 89], [0, 820], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tags = [
    {
      start: 2,
      text: '[01] MK-IX 军用热成像 / THERMAL-X',
      bg: '#0A0A0A',
      color: '#00F0FF',
      border: '#FFFFFF',
      rot: -6,
      style: { top: 150, left: 72 },
      flyX: -520,
      flyY: -220,
    },
    {
      start: 30,
      text: '[02] 0.01ms 神经直连 / GHOST-LINK',
      bg: '#FF4D00',
      color: '#FFFFFF',
      border: '#000000',
      rot: 5,
      style: { top: 640, right: 64 },
      flyX: 520,
      flyY: 160,
    },
    {
      start: 60,
      text: '[03] 梦核防蓝光镀膜 / DREAM-FILTER',
      bg: '#FFD600',
      color: '#000000',
      border: '#000000',
      rot: -4,
      style: { bottom: 130, left: 78 },
      flyX: -520,
      flyY: 260,
    },
  ];

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #EAECEF 0%, #C5CCD6 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Subtle 10% studio halftone texture */}
      <HalftoneBackground
        bgColor="transparent"
        dotColor="#64748B"
        globalFrame={globalFrame}
        opacity={0.12}
      />

      {/* Circular Iris Wipe expanding from pupil back to S01 Orange-Red Halftone */}
      {irisWipeR > 0 ? (
        <AbsoluteFill
          style={{
            clipPath: `circle(${irisWipeR}px at 540px 540px)`,
            zIndex: 12,
          }}
        >
          <HalftoneBackground
            bgColor="#FF2A00"
            dotColor="#B80028"
            globalFrame={globalFrame}
            dotSpacing={26}
            baseRadius={7.5}
            pulseStrength={0.08}
          />
        </AbsoluteFill>
      ) : null}

      {/* Studio 360° Floating Turntable Subject */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
          transform: `scale(${scalePull})`,
        }}
      >
        <div
          style={{
            transform: `scaleX(${Math.max(0.28, Math.abs(frontFacing))})`,
          }}
        >
          <OpticEyeSVG
            variant={showBackPins ? 'neural_pins' : 'standard'}
            size={560}
            pupilScale={0.96 + Math.sin(f * 0.14) * 0.06}
            rotationDeg={yawDeg}
          />
        </div>
      </AbsoluteFill>

      {/* 3 Tilted Streetwear Capsule Tags */}
      {tags.map((t, idx) => {
        if (f < t.start) return null;
        const pop = spring({
          frame: f - t.start,
          fps,
          config: { damping: 9, stiffness: 280, mass: 0.55 },
        });
        const floatY = Math.sin((f - t.start) * 0.12 + idx) * 5;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              zIndex: 38,
              ...t.style,
              transform: `translate(${pillsFlyOut * t.flyX}px, ${
                floatY + pillsFlyOut * t.flyY
              }px) rotate(${t.rot}deg) scale(${pop})`,
              backgroundColor: t.bg,
              color: t.color,
              border: `3px solid ${t.border}`,
              borderRadius: 999,
              padding: '14px 28px',
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: 1.5,
              boxShadow: '6px 8px 0px rgba(0,0,0,0.28)',
              whiteSpace: 'nowrap',
            }}
          >
            {t.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * S36_CTA_LOOP (30.0s - 33.0s | 90 frames | global 900..990)
 * 0-Error Seamless Loop Closure matching S01 frame 0!
 */
const ShotCtaLoop: React.FC = () => {
  const f = useCurrentFrame(); // 0..89
  const globalFrame = 900 + f;

  // 31.5s (f=45): gentle lifelike aperture blink
  const blink = interpolate(f, [42, 46, 51], [0, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 32.5s..32.85s (f=75..85): CTA & Chrome title smoothly fade out so frame 990 === frame 0
  const ctaOpacity = interpolate(f, [0, 8, 75, 85], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titleOpacity = interpolate(f, [0, 6, 82, 88], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sweepPos = interpolate(f, [0, 26], [-40, 140], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Exact Frame-0 Phase-Aligned Orange-Red Halftone */}
      <HalftoneBackground
        bgColor="#FF2A00"
        dotColor="#B80028"
        globalFrame={globalFrame}
        dotSpacing={26}
        baseRadius={7.5}
        pulseStrength={0.08}
      />

      {/* Z-Layer 1: Y2K Liquid Chrome Silver "OPTIC-X09" behind eye */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 10,
          opacity: titleOpacity,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: 215,
            fontWeight: 900,
            letterSpacing: -4,
            lineHeight: 0.9,
            textAlign: 'center',
            backgroundImage: `linear-gradient(115deg, #FFFFFF 0%, #8A95A5 ${sweepPos - 15}%, #FFFFFF ${sweepPos}%, #2B303A ${sweepPos + 20}%, #E2E8F0 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            WebkitTextStroke: '3px #0A0A0A',
            filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.45))',
          }}
        >
          <div>OPTIC</div>
          <div>X09</div>
        </div>
      </AbsoluteFill>

      {/* Z-Layer 2: Centered OPTIC-X09 (100% matching S01 frame 0 size & pose) */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
        }}
      >
        <OpticEyeSVG
          variant="standard"
          size={560}
          pupilScale={1.0}
          blinkAmount={blink}
          apertureGlint={interpolate(f, [42, 46, 54], [0, 0.85, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
        />
      </AbsoluteFill>

      {/* Z-Layer 3: Top-Right Rotating Circular Badge (phase-aligned to frame 0) */}
      <RotatingBadge globalFrame={globalFrame} />

      {/* Z-Layer 3: Minimal Bottom CTA Pill */}
      <div
        style={{
          position: 'absolute',
          bottom: 58,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 40,
          opacity: ctaOpacity,
          backgroundColor: '#0A0A0A',
          color: '#FFFFFF',
          border: '3px solid #FFFFFF',
          borderRadius: 999,
          padding: '14px 40px',
          fontFamily: FONT_MONO,
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: 4,
          boxShadow: '0 10px 28px rgba(0,0,0,0.4)',
          whiteSpace: 'nowrap',
        }}
      >
        PRE-ORDER // 2029.09
      </div>
    </AbsoluteFill>
  );
};

export const Section08DreamscapeTurntableLoop: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* S31-S32: Dreamscape Poolrooms & Gaze Reversal (22.0s - 27.0s | 150 frames) */}
      <Sequence from={0} durationInFrames={150}>
        <ShotDreamscape />
      </Sequence>
      {/* S33-S35: 360° Studio Turntable + Iris Wipe (27.0s - 30.0s | 90 frames) */}
      <Sequence from={150} durationInFrames={90}>
        <ShotTurntable />
      </Sequence>
      {/* S36: CTA & 0-Error Seamless Loop (30.0s - 33.0s | 90 frames) */}
      <Sequence from={240} durationInFrames={90}>
        <ShotCtaLoop />
      </Sequence>
    </AbsoluteFill>
  );
};

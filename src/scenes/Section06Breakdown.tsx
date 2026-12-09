import React from 'react';
import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame } from 'remotion';
import { OpticEyeSVG } from '../components/OpticEyeSVG';
import { FilmGrain, Letterbox } from '../components/VfxOverlay';
import { FONT_MONO, FONT_SERIF, seededRandom } from '../utils/timing';

const CinemaSubtitle: React.FC<{ line1: string; line2: string; opacity?: number }> = ({
  line1,
  line2,
  opacity = 0.85,
}) => (
  <div
    style={{
      position: 'absolute',
      bottom: 185,
      left: 0,
      right: 0,
      textAlign: 'center',
      zIndex: 65,
      opacity,
      pointerEvents: 'none',
    }}
  >
    <div
      style={{
        fontFamily: FONT_SERIF,
        fontSize: 32,
        fontWeight: 400,
        color: '#EDF2F7',
        letterSpacing: 3,
        textShadow: '0 2px 12px rgba(0,0,0,0.9)',
      }}
    >
      {line1}
    </div>
    <div
      style={{
        marginTop: 8,
        fontFamily: FONT_SERIF,
        fontSize: 18,
        fontStyle: 'italic',
        color: '#A0AEC0',
        letterSpacing: 1.8,
      }}
    >
      {line2}
    </div>
  </div>
);

/** S15 (11.0s - 12.0s | local 0..30) — Metallic eyelid slow blink in cold moonlight */
const ShotS15: React.FC = () => {
  const f = useCurrentFrame();
  const blink = interpolate(f, [4, 15, 26], [0, 0.92, 0], {
    easing: Easing.inOut(Easing.sin),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const driftX = interpolate(f, [0, 30], [-14, 14]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#050608' }}>
      {/* Soft cyan anamorphic bokeh */}
      <div
        style={{
          position: 'absolute',
          top: 320,
          left: 160,
          width: 260,
          height: 260,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,240,255,0.12), transparent 70%)',
          filter: 'blur(24px)',
        }}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translateX(${driftX}px) scale(1.06)`,
          filter: 'brightness(0.76) contrast(1.2) saturate(0.55)',
        }}
      >
        <OpticEyeSVG variant="standard" size={540} pupilScale={0.95} blinkAmount={blink} />
      </AbsoluteFill>
      <CinemaSubtitle
        line1="义眼也会做梦吗？"
        line2="Do prosthetic eyes dream of rain?"
      />
    </AbsoluteFill>
  );
};

/** S16 (12.0s - 13.0s | local 0..30) — Mercury-gloss teardrop swelling at lower metallic seam */
const ShotS16: React.FC = () => {
  const f = useCurrentFrame();
  const tearScale = interpolate(f, [0, 30], [0.55, 1.08], {
    easing: Easing.out(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#07090C' }}>
      {/* Horizontal blue anamorphic lens flare */}
      <div
        style={{
          position: 'absolute',
          top: 536,
          left: 0,
          right: 0,
          height: 6,
          background:
            'linear-gradient(90deg, transparent, rgba(56,189,248,0.45), rgba(255,255,255,0.7), rgba(56,189,248,0.45), transparent)',
          filter: 'blur(3px)',
          zIndex: 25,
        }}
      />
      {/* Extreme macro lower titanium rim + swelling mercury teardrop */}
      <svg width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <radialGradient id="mercuryTear" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="30%" stopColor="#FFB347" stopOpacity="0.65" />
            <stop offset="68%" stopColor="#5E7287" />
            <stop offset="100%" stopColor="#0E1520" />
          </radialGradient>
        </defs>
        {/* Lower titanium seam arc */}
        <path
          d="M 80 390 Q 540 530 1000 390"
          fill="none"
          stroke="#475569"
          strokeWidth="22"
        />
        <path
          d="M 80 404 Q 540 544 1000 404"
          fill="none"
          stroke="#0F172A"
          strokeWidth="6"
        />
        {/* Teardrop clinging by surface tension */}
        <g transform={`translate(540, 520) scale(${tearScale})`}>
          <path
            d="M 0 -55 C 24 -12, 58 22, 58 62 C 58 98, 32 122, 0 122 C -32 122, -58 98, -58 62 C -58 22, -24 -12, 0 -55 Z"
            fill="url(#mercuryTear)"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="2.5"
          />
          <ellipse cx="-18" cy="42" rx="11" ry="19" fill="#FFFFFF" opacity="0.72" transform="rotate(-18 -18 42)" />
        </g>
      </svg>
      <CinemaSubtitle line1="在零与一的缝隙里。" line2="ゼロとイチの隙間で。" />
    </AbsoluteFill>
  );
};

/** S17 (13.0s - 14.0s | local 0..30) — SURREAL TWIST #2: 1995 Rainy Laundromat & Stray Cat inside Teardrop */
const ShotS17: React.FC = () => {
  const f = useCurrentFrame();
  const pushIn = interpolate(f, [0, 30], [1.0, 1.32], {
    easing: Easing.inOut(Easing.sin),
  });
  const drumSpin = f * 10;

  return (
    <AbsoluteFill style={{ backgroundColor: '#060A12' }}>
      <svg
        width="1080"
        height="1080"
        viewBox="0 0 1080 1080"
        style={{ transform: `scale(${pushIn})` }}
      >
        <defs>
          <clipPath id="dropWorldClip">
            <circle cx="540" cy="520" r="245" />
          </clipPath>
          <radialGradient id="laundromatGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFD27D" />
            <stop offset="55%" stopColor="#B86B27" />
            <stop offset="100%" stopColor="#1A2B3C" />
          </radialGradient>
        </defs>

        {/* Outer refracted cold halo */}
        <circle cx="540" cy="520" r="262" fill="none" stroke="rgba(147,197,253,0.35)" strokeWidth="14" />

        {/* Inside the droplet: inverted warm 1995 Showa rainy laundromat + window cat */}
        <g clipPath="url(#dropWorldClip)">
          <rect x="290" y="270" width="500" height="500" fill="url(#laundromatGlow)" />

          {/* Upside-down optical refraction flip (rotate 180° around droplet center) */}
          <g transform="rotate(180 540 520)">
            {/* Warm fluorescent ceiling tube */}
            <rect x="380" y="340" width="320" height="14" rx="7" fill="#FFF7D6" opacity="0.95" />
            {/* Row of 3 vintage coin laundromat washing drums */}
            {[405, 540, 675].map((cx, idx) => (
              <g key={idx}>
                <rect x={cx - 56} y="430" width="112" height="150" rx="8" fill="#E6DFD3" stroke="#5C5346" strokeWidth="4" />
                <circle cx={cx} cy="505" r="38" fill="#2A3A4A" stroke="#9CA3AF" strokeWidth="7" />
                {/* Slowly tumbling laundry swirl */}
                <path
                  d={`M ${cx - 20} 505 A 20 20 0 0 1 ${cx + 20} 505`}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="6"
                  strokeLinecap="round"
                  transform={`rotate(${drumSpin + idx * 90} ${cx} 505)`}
                />
              </g>
            ))}

            {/* Window sill + curled ginger-white stray cat silhouette */}
            <rect x="310" y="585" width="460" height="18" fill="#3B2F2F" />
            <g transform="translate(595, 558)">
              {/* Curled cat body */}
              <ellipse cx="0" cy="12" rx="34" ry="20" fill="#E68A3E" />
              <ellipse cx="14" cy="15" rx="18" ry="12" fill="#FFF7ED" />
              {/* Cat head + ears */}
              <circle cx="-22" cy="0" r="14" fill="#E68A3E" />
              <polygon points="-32,-10 -26,-24 -18,-12" fill="#E68A3E" />
              <polygon points="-16,-12 -10,-24 -6,-8" fill="#E68A3E" />
            </g>

            {/* Rain streaks sliding down glass */}
            {Array.from({ length: 14 }, (_, i) => {
              const rx = 330 + i * 32;
              const ry = 310 + ((f * 7 + i * 43) % 340);
              return (
                <line
                  key={i}
                  x1={rx}
                  y1={ry}
                  x2={rx - 6}
                  y2={ry + 36}
                  stroke="#E0F2FE"
                  strokeWidth="2"
                  opacity="0.55"
                />
              );
            })}
          </g>

          {/* Spherical glass specular reflection */}
          <path
            d="M 380 390 A 195 195 0 0 1 680 365"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.52"
          />
        </g>

        <circle cx="540" cy="520" r="245" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="3" />
      </svg>

      <CinemaSubtitle
        line1="它记住的，是 1995 年的雨夜。"
        line2="It remembers a rainy night in 1995."
      />
    </AbsoluteFill>
  );
};

/** S18 (14.0s - 15.0s | local 0..30) — Slow-mo drop shattering at 14.6s (f=18) into #00FF88 binary rain */
const ShotS18: React.FC = () => {
  const f = useCurrentFrame(); // 0..29
  const shatterFrame = 18; // 14.6s
  const dropY = interpolate(f, [0, shatterFrame], [240, 680], {
    easing: Easing.in(Easing.quad),
    extrapolateRight: 'clamp',
  });
  const isShattered = f >= shatterFrame;
  const burstF = Math.max(0, f - shatterFrame);
  const rushZoom = interpolate(f, [25, 29], [1, 2.6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const particles = Array.from({ length: 64 }, (_, i) => {
    const angle = seededRandom(i * 17) * Math.PI * 2;
    const speed = 14 + seededRandom(i * 31) * 34;
    const px = 540 + Math.cos(angle) * speed * burstF;
    const py = 680 - Math.abs(Math.sin(angle)) * speed * burstF * 1.45 - burstF * 16;
    const bit = i % 2 === 0 ? '0' : '1';
    return { px, py, bit, size: 16 + Math.floor(seededRandom(i * 53) * 18) };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#040507', transform: `scale(${rushZoom})` }}>
      {!isShattered ? (
        <svg width="1080" height="1080" viewBox="0 0 1080 1080">
          <g transform={`translate(540, ${dropY})`}>
            <path
              d="M 0 -36 C 18 -8, 32 16, 32 36 C 32 56, 18 70, 0 70 C -18 70, -32 56, -32 36 C -32 16, -18 -8, 0 -36 Z"
              fill="#CBD5E1"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
        </svg>
      ) : (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {/* Emerald shatter glow */}
          <div
            style={{
              position: 'absolute',
              left: 540 - 220,
              top: 680 - 220,
              width: 440,
              height: 440,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(0,255,136,0.45), transparent 70%)',
            }}
          />
          {particles.map((p, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: p.px,
                top: p.py,
                fontFamily: FONT_MONO,
                fontSize: p.size,
                fontWeight: 800,
                color: '#00FF88',
                textShadow: '0 0 12px #00FF88',
              }}
            >
              {p.bit}
            </div>
          ))}
        </AbsoluteFill>
      )}

      <CinemaSubtitle
        line1="記憶、再生中。"
        line2="MEMORY REBOOTING..."
        opacity={interpolate(f, [18, 28], [0.85, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })}
      />
    </AbsoluteFill>
  );
};

export const Section06Breakdown: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: '#050608' }}>
      <Sequence from={0} durationInFrames={30}>
        <ShotS15 />
      </Sequence>
      <Sequence from={30} durationInFrames={30}>
        <ShotS16 />
      </Sequence>
      <Sequence from={60} durationInFrames={30}>
        <ShotS17 />
      </Sequence>
      <Sequence from={90} durationInFrames={30}>
        <ShotS18 />
      </Sequence>
      {/* 2.39:1 Anamorphic Cinema Framing & 35mm Grain */}
      <Letterbox barHeight={160} />
      <FilmGrain opacity={0.09} seed={f} />
    </AbsoluteFill>
  );
};

import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { FONT_DISPLAY } from '../utils/timing';

interface CautionTapeProps {
  localFrame: number;
  /** Progress 0..1 when tapes whip out of frame at the end of S14 */
  exitProgress?: number;
}

const TAPE_TEXT =
  'CAUTION // SECTION 9 OPTICS // NEURAL LINK ACTIVE // DO NOT REMOVE SHELL // ';

const SingleBand: React.FC<{
  angle: number;
  offsetY: number;
  scrollX: number;
  exitSlide: number;
}> = ({ angle, offsetY, scrollX, exitSlide }) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: 1900,
        height: 90,
        transform: `translate(-50%, -50%) translateY(${offsetY}px) rotate(${angle}deg) translateX(${exitSlide}px)`,
        backgroundColor: '#FFD600',
        borderTop: '5px solid #000000',
        borderBottom: '5px solid #000000',
        boxShadow: '0 10px 30px rgba(0,0,0,0.65)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Top hazard stripes */}
      <div
        style={{
          height: 14,
          width: '100%',
          backgroundImage:
            'repeating-linear-gradient(-45deg, #000000 0px, #000000 18px, #FFD600 18px, #FFD600 36px)',
        }}
      />
      {/* Scrolling marquee text */}
      <div
        style={{
          whiteSpace: 'nowrap',
          fontFamily: FONT_DISPLAY,
          fontSize: 34,
          fontWeight: 900,
          color: '#000000',
          letterSpacing: 3,
          lineHeight: '52px',
          transform: `translateX(${scrollX}px)`,
        }}
      >
        {TAPE_TEXT.repeat(4)}
      </div>
      {/* Bottom hazard stripes */}
      <div
        style={{
          height: 14,
          width: '100%',
          backgroundImage:
            'repeating-linear-gradient(-45deg, #000000 0px, #000000 18px, #FFD600 18px, #FFD600 36px)',
        }}
      />
    </div>
  );
};

export const CautionTape: React.FC<CautionTapeProps> = ({
  localFrame,
  exitProgress = 0,
}) => {
  const scrollA = -(localFrame * 32) % 900;
  const scrollB = ((localFrame * 32) % 900) - 900;
  const slideOut = interpolate(exitProgress, [0, 1], [0, 1400], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 42, overflow: 'hidden' }}>
      <SingleBand angle={-28} offsetY={-120} scrollX={scrollA} exitSlide={-slideOut} />
      <SingleBand angle={28} offsetY={120} scrollX={scrollB} exitSlide={slideOut} />
    </AbsoluteFill>
  );
};

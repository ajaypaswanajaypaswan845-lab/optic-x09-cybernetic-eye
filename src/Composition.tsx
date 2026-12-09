import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import storyboardRaw from './storyboard.json';
import { StoryboardData } from './types';
import { Section01Hook } from './scenes/Section01Hook';
import { Section02Transform } from './scenes/Section02Transform';
import { Section03Drop1Exploded } from './scenes/Section03Drop1Exploded';
import { Section04MontageAndSplit } from './scenes/Section04MontageAndSplit';
import { Section05Rebuild } from './scenes/Section05Rebuild';
import { Section06Breakdown } from './scenes/Section06Breakdown';
import { Section07Riser } from './scenes/Section07Riser';
import { Section08DreamscapeTurntableLoop } from './scenes/Section08DreamscapeTurntableLoop';
import { FONT_MONO, FPS } from './utils/timing';

const storyboard = storyboardRaw as StoryboardData;

export interface OpticX09PromoProps {
  /** Toggle director's shot-ID / audio-cue debug bar while editing in Remotion Studio */
  showDirectorHud?: boolean;
}

/**
 * Master 33.0s (990 frames @ 30fps, 120 BPM) composition for:
 * SECTION 9 // OPTIC-X09 CYBERNETIC EYE PROMO
 */
export const OpticX09Promo: React.FC<OpticX09PromoProps> = ({
  showDirectorHud = false,
}) => {
  const frame = useCurrentFrame();
  const currentSec = frame / FPS;
  const activeShot = storyboard.storyboard.find(
    (s) => currentSec >= s.start_sec && currentSec < s.end_sec
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {/* Audio track public/audio/bgm_120bpm.wav is muxed cleanly via FFmpeg after render */}

      {/* 01_Hook: S01 (0.0s - 2.0s | 60f) */}
      <Sequence from={0} durationInFrames={60} name="01_Hook">
        <Section01Hook />
      </Sequence>

      {/* 02_Transform: S02 - S05 (2.0s - 4.0s | 60f) */}
      <Sequence from={60} durationInFrames={60} name="02_Transform">
        <Section02Transform />
      </Sequence>

      {/* 03_Drop1_Exploded: S06 - S07 (4.0s - 6.5s | 75f) */}
      <Sequence from={120} durationInFrames={75} name="03_Drop1_Exploded">
        <Section03Drop1Exploded />
      </Sequence>

      {/* 04_Montage_And_Split: S08 - S13 (6.5s - 10.0s | 105f) */}
      <Sequence from={195} durationInFrames={105} name="04_Montage_And_Split">
        <Section04MontageAndSplit />
      </Sequence>

      {/* 05_Rebuild: S14 (10.0s - 11.0s | 30f) */}
      <Sequence from={300} durationInFrames={30} name="05_Rebuild">
        <Section05Rebuild />
      </Sequence>

      {/* 06_Breakdown: S15 - S18 (11.0s - 15.0s | 120f) */}
      <Sequence from={330} durationInFrames={120} name="06_Breakdown">
        <Section06Breakdown />
      </Sequence>

      {/* 07_Riser: S19 - S30 (15.0s - 22.0s | 210f) */}
      <Sequence from={450} durationInFrames={210} name="07_Riser">
        <Section07Riser />
      </Sequence>

      {/* 08_Drop2_Dreamscape + Turntable + CTA Loop: S31 - S36 (22.0s - 33.0s | 330f) */}
      <Sequence from={660} durationInFrames={330} name="08_Dreamscape_Turntable_Loop">
        <Section08DreamscapeTurntableLoop />
      </Sequence>

      {/* Optional Studio Director HUD driven directly by storyboard.json */}
      {showDirectorHud && activeShot ? (
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            zIndex: 99,
            backgroundColor: 'rgba(0,0,0,0.78)',
            color: '#00F0FF',
            border: '1px solid #00F0FF',
            padding: '8px 14px',
            fontFamily: FONT_MONO,
            fontSize: 13,
            maxWidth: 680,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 800 }}>
            {activeShot.id} ({activeShot.start_sec.toFixed(2)}s - {activeShot.end_sec.toFixed(2)}s) | F:{frame}
          </div>
          <div style={{ color: '#E2E8F0', marginTop: 4 }}>AUDIO: {activeShot.audio_cue}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

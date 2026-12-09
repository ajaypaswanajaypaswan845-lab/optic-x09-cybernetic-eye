import React from 'react';
import { Composition, Folder } from 'remotion';
import { OpticX09Promo } from './Composition';
import { ClaySculptReview } from './scenes/ClaySculptReview';
import { Section01Hook } from './scenes/Section01Hook';
import { Section02Transform } from './scenes/Section02Transform';
import { Section03Drop1Exploded } from './scenes/Section03Drop1Exploded';
import { Section04MontageAndSplit } from './scenes/Section04MontageAndSplit';
import { Section05Rebuild } from './scenes/Section05Rebuild';
import { Section06Breakdown } from './scenes/Section06Breakdown';
import { Section07Riser } from './scenes/Section07Riser';
import { Section08DreamscapeTurntableLoop } from './scenes/Section08DreamscapeTurntableLoop';
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from './utils/timing';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="OpticX09Promo"
        component={OpticX09Promo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{
          showDirectorHud: false,
        }}
      />

      <Composition
        id="OpticClayReview"
        component={ClaySculptReview}
        durationInFrames={1}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />

      <Folder name="Section-Previews">
        <Composition
          id="01-Hook"
          component={Section01Hook}
          durationInFrames={60}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="02-Transform"
          component={Section02Transform}
          durationInFrames={60}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="03-Drop1-Exploded"
          component={Section03Drop1Exploded}
          durationInFrames={75}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="04-Montage-And-Split"
          component={Section04MontageAndSplit}
          durationInFrames={105}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="05-Rebuild"
          component={Section05Rebuild}
          durationInFrames={30}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="06-Breakdown"
          component={Section06Breakdown}
          durationInFrames={120}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="07-Riser"
          component={Section07Riser}
          durationInFrames={210}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="08-Dreamscape-Turntable-Loop"
          component={Section08DreamscapeTurntableLoop}
          durationInFrames={330}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
      </Folder>
    </>
  );
};

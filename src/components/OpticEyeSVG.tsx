import React, { useLayoutEffect, useRef } from 'react';
import { Img } from 'remotion';
import { EyeVariant } from '../types';
import { getPureWebGL2Raymarcher } from '../utils/webgl2Raymarcher';

interface OpticEyeSVGProps {
  variant?: EyeVariant;
  size?: number;
  /** Pupil dilation factor (0.35 = pinpoint, 1.0 = normal, 1.45 = wide) */
  pupilScale?: number;
  /** Aperture mechanical glint intensity 0..1 */
  apertureGlint?: number;
  /** Eye gaze offset [-1..1] */
  gazeX?: number;
  gazeY?: number;
  /** Rotation in degrees for mechanical rings / compass / turntable yaw */
  rotationDeg?: number;
  /** 0 = open, 1 = closed metallic eyelid blink */
  blinkAmount?: number;
  /** Optional 3D/AI rendered PNG/WebP replacement plate */
  assetSrc?: string;
}

/**
 * Pure WebGL2 + GLSL SDF Raymarched PBR Cybernetic Eye Renderer (zero Three.js).
 * Renders the approved asymmetric ceramic-titanium sculpture with anodized black optical cavity,
 * violet-green AR-coated curved glass dome, and restrained deep pupil sensor micro-glow.
 */
export const OpticEyeSVG: React.FC<OpticEyeSVGProps> = ({
  variant = 'standard',
  size = 540,
  pupilScale = 1,
  apertureGlint = 0,
  gazeX = 0,
  gazeY = 0,
  rotationDeg = 0,
  blinkAmount = 0,
  assetSrc,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    if (assetSrc) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = getPureWebGL2Raymarcher();
    if (!engine) return;
    engine.renderEyeToCanvas(canvas, {
      variant,
      pupilScale,
      apertureGlint,
      gazeX,
      gazeY,
      rotationDeg,
      blinkAmount,
    });
  }, [assetSrc, variant, pupilScale, apertureGlint, gazeX, gazeY, rotationDeg, blinkAmount]);

  if (assetSrc) {
    return (
      <div
        style={{
          width: size,
          height: size,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={assetSrc}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
      </div>
    );
  }

  const renderPx = Math.min(360, Math.max(160, Math.round(size * 0.65)));

  return (
    <canvas
      ref={canvasRef}
      width={renderPx}
      height={renderPx}
      style={{
        width: size,
        height: size,
        display: 'block',
        filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.42))',
      }}
    />
  );
};

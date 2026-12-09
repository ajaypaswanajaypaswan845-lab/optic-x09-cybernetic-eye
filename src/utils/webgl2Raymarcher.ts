import { OPTIC_SCULPT_FRAG, OPTIC_SCULPT_VERT } from '../shaders/opticSculpt.glsl';
import { EyeVariant } from '../types';

export interface RaymarchCameraConfig {
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  pupilOpen?: number;
  explode?: number;
  blink?: number;
  irisRot?: number;
  glowBoost?: number;
  time?: number;
  renderMode?: number; // 0 = Clay, 1 = Final PBR
  variant?: number;
  transparentBg?: boolean;
  samples?: number; // 1 = fast video, 2 = 2x2 SSAA
}

export interface EyeRenderParams {
  variant: EyeVariant;
  pupilScale: number;
  apertureGlint: number;
  gazeX: number;
  gazeY: number;
  rotationDeg: number;
  blinkAmount: number;
  timeSec?: number;
}

function mapVariantToShaderIndex(v: EyeVariant): { variantIdx: number; explode: number; glow: number } {
  switch (v) {
    case 'split_shell':
      return { variantIdx: 0, explode: 0.42, glow: 0.25 };
    case 'tactical_barrel':
    case 'outfit_tactical':
      return { variantIdx: 1, explode: 0.08, glow: 0.15 };
    case 'neural_pins':
      return { variantIdx: 0, explode: 0.22, glow: 0.35 };
    case 'overcharge':
      return { variantIdx: 2, explode: 0.10, glow: 0.85 };
    case 'thermal':
      return { variantIdx: 3, explode: 0.0, glow: 0.4 };
    case 'wireframe':
      return { variantIdx: 4, explode: 0.05, glow: 0.0 };
    case 'nvg':
      return { variantIdx: 5, explode: 0.0, glow: 0.3 };
    case 'outfit_kintsugi':
      return { variantIdx: 6, explode: 0.0, glow: 0.2 };
    case 'outfit_tamagotchi':
      return { variantIdx: 7, explode: 0.0, glow: 0.2 };
    case 'outfit_amber':
      return { variantIdx: 8, explode: 0.0, glow: 0.35 };
    case 'standard':
    default:
      return { variantIdx: 0, explode: 0.0, glow: 0.15 };
  }
}

class PureWebGL2Raymarcher {
  private gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private uniforms: {
    uResolution: WebGLUniformLocation | null;
    uCamPos: WebGLUniformLocation | null;
    uCamTarget: WebGLUniformLocation | null;
    uFov: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uPupilOpen: WebGLUniformLocation | null;
    uExplode: WebGLUniformLocation | null;
    uBlink: WebGLUniformLocation | null;
    uIrisRot: WebGLUniformLocation | null;
    uGlowBoost: WebGLUniformLocation | null;
    uRenderMode: WebGLUniformLocation | null;
    uVariant: WebGLUniformLocation | null;
    uTransparentBg: WebGLUniformLocation | null;
    uSamples: WebGLUniformLocation | null;
  };

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 540;
    this.canvas.height = 540;
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL2 context unavailable.');
    }
    this.gl = gl;

    const vs = this.compile(gl.VERTEX_SHADER, OPTIC_SCULPT_VERT);
    const fs = this.compile(gl.FRAGMENT_SHADER, OPTIC_SCULPT_FRAG);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('GLSL Link Error: ' + gl.getProgramInfoLog(prog));
    }
    this.program = prog;
    this.vao = gl.createVertexArray()!;

    this.uniforms = {
      uResolution: gl.getUniformLocation(prog, 'uResolution'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uCamTarget: gl.getUniformLocation(prog, 'uCamTarget'),
      uFov: gl.getUniformLocation(prog, 'uFov'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uPupilOpen: gl.getUniformLocation(prog, 'uPupilOpen'),
      uExplode: gl.getUniformLocation(prog, 'uExplode'),
      uBlink: gl.getUniformLocation(prog, 'uBlink'),
      uIrisRot: gl.getUniformLocation(prog, 'uIrisRot'),
      uGlowBoost: gl.getUniformLocation(prog, 'uGlowBoost'),
      uRenderMode: gl.getUniformLocation(prog, 'uRenderMode'),
      uVariant: gl.getUniformLocation(prog, 'uVariant'),
      uTransparentBg: gl.getUniformLocation(prog, 'uTransparentBg'),
      uSamples: gl.getUniformLocation(prog, 'uSamples'),
    };
  }

  private compile(type: number, source: string): WebGLShader {
    const gl = this.gl;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error('GLSL Compile Error: ' + gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  public renderToCanvas(target: HTMLCanvasElement, cfg: RaymarchCameraConfig) {
    const gl = this.gl;
    const w = target.width;
    const h = target.height;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform3f(this.uniforms.uCamPos, cfg.camPos[0], cfg.camPos[1], cfg.camPos[2]);
    gl.uniform3f(this.uniforms.uCamTarget, cfg.camTarget[0], cfg.camTarget[1], cfg.camTarget[2]);
    gl.uniform1f(this.uniforms.uFov, cfg.fov);
    gl.uniform1f(this.uniforms.uTime, cfg.time ?? 0.0);
    gl.uniform1f(this.uniforms.uPupilOpen, cfg.pupilOpen ?? 0.42);
    gl.uniform1f(this.uniforms.uExplode, cfg.explode ?? 0.0);
    gl.uniform1f(this.uniforms.uBlink, cfg.blink ?? 0.0);
    gl.uniform1f(this.uniforms.uIrisRot, cfg.irisRot ?? 0.0);
    gl.uniform1f(this.uniforms.uGlowBoost, cfg.glowBoost ?? 0.15);
    gl.uniform1i(this.uniforms.uRenderMode, cfg.renderMode ?? 1);
    gl.uniform1i(this.uniforms.uVariant, cfg.variant ?? 0);
    gl.uniform1i(this.uniforms.uTransparentBg, cfg.transparentBg ? 1 : 0);
    gl.uniform1i(this.uniforms.uSamples, cfg.samples ?? 1);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();

    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(this.canvas, 0, 0, w, h);
    }
  }

  public renderEyeToCanvas(target: HTMLCanvasElement, params: EyeRenderParams) {
    const mapped = mapVariantToShaderIndex(params.variant);
    // Orbit yaw from rotationDeg + subtle gaze offset
    const yawRad = (params.rotationDeg * Math.PI) / 180 + params.gazeX * 0.28;
    const pitchRad = params.gazeY * 0.22 + 0.06;
    const dist = 4.15 + mapped.explode * 0.65;
    const camX = Math.sin(yawRad) * Math.cos(pitchRad) * dist;
    const camY = Math.sin(pitchRad) * dist;
    const camZ = Math.cos(yawRad) * Math.cos(pitchRad) * dist;

    // Normalize pupilScale (0.35..1.45) to uPupilOpen (0.05..0.95)
    const pupilOpen = Math.max(0.05, Math.min(0.95, (params.pupilScale - 0.35) / 1.1));

    this.renderToCanvas(target, {
      camPos: [camX, camY, camZ],
      camTarget: [0.02, -0.02, -0.06],
      fov: 36,
      pupilOpen,
      explode: mapped.explode,
      blink: params.blinkAmount,
      irisRot: (params.rotationDeg * Math.PI) / 360,
      glowBoost: Math.min(1.0, mapped.glow + params.apertureGlint * 0.45),
      time: params.timeSec ?? params.rotationDeg * 0.02,
      renderMode: 1,
      variant: mapped.variantIdx,
      transparentBg: true,
      samples: 1,
    });
  }

  public renderExplodedToCanvas(
    target: HTMLCanvasElement,
    explodeFactor: number,
    orbitDeg: number,
    timeSec: number,
  ) {
    const yawRad = ((orbitDeg + 28) * Math.PI) / 180;
    const pitchRad = 0.22;
    const dist = 4.35 + explodeFactor * 0.85;
    const camX = Math.sin(yawRad) * Math.cos(pitchRad) * dist;
    const camY = Math.sin(pitchRad) * dist;
    const camZ = Math.cos(yawRad) * Math.cos(pitchRad) * dist;

    this.renderToCanvas(target, {
      camPos: [camX, camY, camZ],
      camTarget: [0.0, -0.04, 0.05],
      fov: 38,
      pupilOpen: 0.45 + 0.15 * Math.sin(timeSec * 3.0),
      explode: Math.max(0.0, Math.min(1.0, explodeFactor)),
      blink: 0.0,
      irisRot: timeSec * 0.9,
      glowBoost: 0.25 + 0.2 * explodeFactor,
      time: timeSec,
      renderMode: 1,
      variant: 0,
      transparentBg: true,
      samples: 1,
    });
  }
}

let instance: PureWebGL2Raymarcher | null = null;

export function getPureWebGL2Raymarcher(): PureWebGL2Raymarcher | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (!instance) {
    instance = new PureWebGL2Raymarcher();
  }
  return instance;
}

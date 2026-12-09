export const OPTIC_SCULPT_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

export const OPTIC_SCULPT_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform vec3 uCamPos;
uniform vec3 uCamTarget;
uniform float uFov;
uniform float uTime;
uniform float uPupilOpen;      // 0.0 (tight) .. 1.0 (wide)
uniform float uExplode;        // 0.0 (fused sculpture) .. 1.0 (exploded mechanical assembly)
uniform float uBlink;          // 0.0 (open) .. 1.0 (closed shutter)
uniform float uIrisRot;        // radians
uniform float uGlowBoost;      // 0.0 .. 1.0 subtle deep pupil sensor glint boost
uniform int uRenderMode;       // 1 = Final PBR
uniform int uVariant;          // 0=standard, 1=tactical, 2=overcharge, 3=thermal, 4=wireframe, 5=nvg, 6=kintsugi, 7=tamagotchi, 8=amber
uniform int uTransparentBg;    // 0 = studio gradient bg, 1 = transparent alpha bg for compositing
uniform int uSamples;          // unused (kept for API compatibility)

#define PI 3.14159265359
#define TAU 6.28318530718

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float kk = max(k, 0.001);
  float h = clamp(0.5 + 0.5 * (b - a) / kk, 0.0, 1.0);
  return mix(b, a, h) - kk * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdTaperedCapsule(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(r1, r2, h);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xy) - t.x, p.z);
  return length(q) - t.y;
}

float sdCappedCylinderZ(vec3 p, float h, float r) {
  vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec2 opU(vec2 a, vec2 b) {
  return (a.x < b.x) ? a : b;
}

// =============================================================================
// OPTIC-X09 ASYMMETRIC CYBERNETIC EYE SCULPTURE SDF (EXPLODABLE + PBR MAT IDs)
//   0.0 = Matte White Ceramic / Micro-Bead-Blasted Titanium Outer Shell
//   1.0 = Anodized Black Optical Cavity, Bayonet Ring & 9-Blade Iris
//   2.0 = Gunmetal Titanium Optic Nerve Spine
//   3.0 = Deep Recessed Optical Sensor Bead (restrained pupil micro-glow)
//   4.0 = Brushed Dark Carbon-Steel Vernier Rotor & Helical Tendon Cables
// =============================================================================

vec2 mapSculpt(vec3 p) {
  float e = clamp(uExplode, 0.0, 1.0);
  float weld = 1.0 - smoothstep(0.0, 0.28, e);

  vec3 q = p;
  q.y -= 0.025 * sin(q.x * 2.1 + 0.35);

  // 1. MAIN BIOMECHANICAL CRANIAL BODY
  vec3 bodyP = q;
  bodyP.x *= 1.0 + 0.11 * smoothstep(0.05, -0.95, bodyP.y);
  float dBody = sdEllipsoid(bodyP, vec3(0.95, 0.89, 1.02));
  dBody = smin(dBody, sdEllipsoid(q - vec3(-0.08, -0.05, -0.46), vec3(0.75, 0.71, 0.82)), 0.18);

  // Left-side CNC chamfer + vernier socket + micro-fasteners
  vec3 leftPlaneP = q - vec3(-0.83, -0.02, 0.05);
  leftPlaneP.xz = rot2(0.22) * leftPlaneP.xz;
  dBody = smax(dBody, -leftPlaneP.x - 0.02, 0.045);

  vec3 dialP = q - vec3(-0.81, 0.04, 0.02);
  dialP.xz = rot2(0.22) * dialP.xz;
  dBody = smax(dBody, -sdCappedCylinderZ(dialP.zyx, 0.14, 0.24), 0.015);
  float dPins = min(
    sdCappedCylinderZ((dialP - vec3(0.0, 0.33, -0.14)).zyx, 0.12, 0.036),
    sdCappedCylinderZ((dialP - vec3(0.0, -0.31, -0.10)).zyx, 0.12, 0.036)
  );
  dBody = smax(dBody, -dPins, 0.008);

  // Deep multi-step optical cavity carved into main cranial body
  vec3 cavP = q - vec3(0.0, -0.02, 0.0);
  float rFront = length(cavP.xy);
  float dOuterCav = max(rFront - (0.64 + 0.14 * max(0.0, cavP.z - 0.52)), -(cavP.z - 0.56));
  dBody = smax(dBody, -dOuterCav, 0.035);
  dBody = smax(dBody, -max(rFront - 0.52, -(cavP.z - 0.40)), 0.02);
  dBody = smax(dBody, -max(rFront - 0.38, -(cavP.z - 0.22)), 0.018);

  // Precision panel seams & dorsal crest ridge
  float seam1 = abs(q.y * 0.92 - q.x * 0.34 - 0.18 * sin(q.z * 2.2) - 0.12);
  float groove1 = smoothstep(0.016, 0.002, seam1) * 0.011 * smoothstep(0.45, 0.20, q.z) * smoothstep(-0.85, -0.45, q.z);
  float seam2 = abs(q.z - 0.16 + 0.08 * sin(atan(q.y, q.x) * 2.0 + 0.6));
  float groove2 = smoothstep(0.016, 0.002, seam2) * 0.012 * smoothstep(0.45, 0.65, rFront);
  float dorsalRidge = smoothstep(0.09, 0.01, abs(q.x - 0.04)) * 0.018 * smoothstep(0.25, 0.75, q.y) * smoothstep(0.35, -0.75, q.z);
  dBody += groove1 + groove2 - dorsalRidge;

  // 2. ASYMMETRIC OVERHANGING BROW COWL (detaches +Y/+Z when exploded)
  vec3 qBrow = q - vec3(0.03 * e, 0.40 * e, 0.16 * e);
  vec3 browP = qBrow - vec3(0.04, 0.45, 0.22);
  browP.xy = rot2(-0.19) * browP.xy;
  browP.yz = rot2(0.26 - 0.12 * e) * browP.yz;
  browP.y *= 1.0 + 0.18 * smoothstep(0.25, 0.85, abs(browP.x));
  float dBrow = smax(
    sdRoundBox(browP, vec3(0.84, 0.20, 0.74), 0.085),
    -sdEllipsoid(qBrow - vec3(0.0, -0.04, 0.48), vec3(0.78, 0.65, 0.88)),
    0.045
  );
  dBrow = smax(dBrow, sdSphere(qBrow - vec3(0.02, 0.14, 0.06), 1.07), 0.055);
  vec3 browVentP = browP - vec3(0.36, 0.04, 0.44);
  browVentP.xz = rot2(-0.35) * browVentP.xz;
  dBrow = smax(dBrow, -sdRoundBox(browVentP, vec3(0.15, 0.014, 0.08), 0.006), 0.008);

  // 3. LOWER ZYGOMATIC CRADLE LIP (detaches -Y/+Z when exploded)
  vec3 qJaw = q - vec3(-0.04 * e, -0.36 * e, 0.12 * e);
  vec3 jawP = qJaw - vec3(-0.08, -0.58, 0.28);
  jawP.xy = rot2(0.12) * jawP.xy;
  jawP.yz = rot2(-0.22 + 0.10 * e) * jawP.yz;
  float dJaw = smax(
    sdRoundBox(jawP, vec3(0.68, 0.135, 0.56), 0.065),
    -sdSphere(qJaw - vec3(0.0, 0.04, 0.55), 0.72),
    0.04
  );
  dJaw = smax(dJaw, sdSphere(qJaw - vec3(-0.04, -0.10, 0.04), 1.04), 0.05);

  // 4. RIGHT-SIDE TELEMETRY / LASER RANGEFINDER POD (detaches +X/+Z when exploded)
  vec3 podP = (q - vec3(0.46 * e, -0.06 * e, 0.10 * e)) - vec3(0.77, -0.14, 0.12);
  podP.xz = rot2(-0.26) * podP.xz;
  podP.xy = rot2(-0.14) * podP.xy;
  float dPod = smax(sdEllipsoid(podP, vec3(0.31, 0.35, 0.61)), podP.z - 0.50, 0.04);
  vec3 rfP = podP - vec3(0.04, 0.05, 0.48);
  dPod = smax(dPod, -sdCappedCylinderZ(rfP, 0.16, 0.11), 0.015);
  // 2 crisp cooling louvers
  float dLuv1 = sdRoundBox(podP - vec3(0.05, -0.12, 0.36), vec3(0.14, 0.012, 0.14), 0.005);
  float dLuv2 = sdRoundBox(podP - vec3(0.05, -0.19, 0.33), vec3(0.14, 0.012, 0.14), 0.005);
  dPod = smax(dPod, -min(dLuv1, dLuv2), 0.006);
  float dRfLens = sdSphere(rfP - vec3(0.0, 0.0, -0.09), 0.085);

  // Fuse outer ceramic/titanium shell organically when weld=1, cleanly detach when exploded
  float dShell = smin(dBody, dBrow, 0.085 * weld);
  dShell = smin(dShell, dJaw, 0.075 * weld);
  dShell = smin(dShell, dPod, 0.13 * weld);

  float shellMat = (rFront < 0.63 && cavP.z > 0.14 && cavP.z < 0.60 && dBody < dBrow && dBody < dJaw) ? 1.0 : 0.0;
  vec2 res = vec2(dShell, shellMat);
  res = opU(res, vec2(dRfLens, 1.0));

  // Left-side Vernier Calibration Rotor (detaches -X and spins when exploded)
  vec3 rotorP = dialP - vec3(0.02 - 0.42 * e, 0.0, 0.0);
  float dDialHub = sdCappedCylinderZ(rotorP.zyx, 0.06, 0.18);
  float dialAngle = atan(rotorP.y, rotorP.z) + uTime * 0.8 + e * 2.5;
  dDialHub += 0.0045 * sin(dialAngle * 24.0) * smoothstep(0.11, 0.17, length(rotorP.yz));
  dDialHub = smax(dDialHub, -sdCappedCylinderZ((rotorP - vec3(-0.04, 0.0, 0.0)).zyx, 0.06, 0.055), 0.008);
  res = opU(res, vec2(dDialHub, 4.0));

  // 5. ANODIZED BLACK BAYONET MOUNT RING & RETAINING RING (floats +Z when exploded)
  vec3 ringP = cavP - vec3(0.0, 0.0, 0.64 + 0.56 * e);
  float dMountRing = sdTorus(ringP, vec2(0.62, 0.055));
  float ringAng = atan(ringP.y, ringP.x) + e * 0.65;
  float dNotch = min(abs(ringAng - 0.45) - 0.14, min(abs(ringAng + 1.85) - 0.18, abs(ringAng - 2.35) - 0.12));
  dMountRing = smax(dMountRing, -max(-dNotch, -(ringP.z + 0.02)) * 0.25, 0.012);
  dMountRing += 0.0022 * sin(ringAng * 64.0) * smoothstep(0.58, 0.65, length(ringP.xy));
  res = opU(res, vec2(dMountRing, 1.0));
  res = opU(res, vec2(sdTorus(cavP - vec3(0.0, 0.0, 0.49 + 0.36 * e), vec2(0.49, 0.038)), 1.0));

  // 6. ANODIZED BLACK 9-BLADE OVERLAPPING MECHANICAL IRIS (floats +Z when exploded)
  vec3 irisP = cavP - vec3(0.0, 0.0, 0.38 + 0.24 * e);
  float irisR = length(irisP.xy);
  float irisAng = atan(irisP.y, irisP.x) + uIrisRot + e * 0.45;
  float openR = mix(0.13, 0.29, uPupilOpen);

  float polyOpenR = openR * (1.0 + 0.028 * cos(irisAng * 9.0));
  float spiralPhase = irisAng * 9.0 + (irisR - openR) * 8.2;
  float bladeStep = 0.0075 * (sin(spiralPhase) + 0.32 * sin(2.0 * spiralPhase));
  float bladeGroove = 0.0095 * pow(0.5 + 0.5 * cos(spiralPhase), 12.0);
  float dBlades = max(abs(irisP.z - bladeStep) - 0.014, max(polyOpenR - irisR, irisR - 0.47))
                + bladeGroove * smoothstep(polyOpenR, polyOpenR + 0.04, irisR);
  res = opU(res, vec2(dBlades, 1.0));

  // Deep recessed bionic iris substrate + central pupil well + optical sensor bead
  vec3 subP = cavP - vec3(0.0, 0.0, 0.25 + 0.06 * e);
  float dIrisDisc = max(abs(subP.z) - 0.03, rFront - 0.40)
                  + 0.003 * sin(irisAng * 36.0) * smoothstep(0.11, 0.34, rFront)
                  + 0.0025 * sin(rFront * 68.0);
  dIrisDisc = smax(dIrisDisc, -max(rFront - (openR * 0.80), -(cavP.z - (0.16 + 0.06 * e))), 0.012);
  res = opU(res, vec2(dIrisDisc, 1.0));
  res = opU(res, vec2(sdSphere(cavP - vec3(0.0, 0.0, 0.125 + 0.04 * e), openR * 0.54), 3.0));

  // Mechanical blink shutter lids
  if (uBlink > 0.02) {
    float shutterGap = mix(0.62, -0.02, clamp(uBlink, 0.0, 1.0));
    vec3 shP = cavP - vec3(0.0, 0.0, 0.56);
    float dShSphere = abs(sdSphere(cavP - vec3(0.0, 0.0, 0.02), 0.72)) - 0.025;
    float dLids = min(
      max(dShSphere, max(shutterGap - shP.y, length(shP.xy) - 0.62)),
      max(dShSphere, max(shP.y + shutterGap, length(shP.xy) - 0.62))
    );
    res = opU(res, vec2(dLids, 1.0));
  }

  // 7. BIOMECHANICAL OPTIC NERVE STALK & 5 HELICAL TENDON CABLES (slides -Z when exploded)
  vec3 qStalk = q - vec3(0.0, 0.0, -0.45 * e);
  float dStalk = smin(
    sdTaperedCapsule(qStalk, vec3(-0.14, -0.10, -0.78), vec3(-0.28, -0.18, -1.26), 0.34, 0.25),
    smin(
      sdTaperedCapsule(qStalk, vec3(-0.28, -0.18, -1.26), vec3(-0.22, -0.30, -1.80), 0.25, 0.21),
      sdTaperedCapsule(qStalk, vec3(-0.22, -0.30, -1.80), vec3(-0.08, -0.36, -2.26), 0.21, 0.165),
      0.12
    ),
    0.12
  );
  vec3 collarP = qStalk - vec3(-0.14, -0.10, -0.86);
  collarP.xz = rot2(-0.18) * collarP.xz;
  collarP.yz = rot2(0.14) * collarP.yz;
  dStalk = smin(dStalk, sdTorus(collarP, vec2(0.39, 0.052)), 0.06);
  float segMask = step(-2.24, qStalk.z) * step(qStalk.z, -0.82);
  dStalk -= 0.028 * smoothstep(0.10, 0.85, sin(qStalk.z * 25.0 + qStalk.y * 4.5)) * segMask;

  float dFusedStalk = smin(res.x, dStalk, 0.15 * weld);
  float stalkMat = (dStalk < res.x + 0.04 && qStalk.z < -0.88) ? 2.0 : res.y;
  res = vec2(dFusedStalk, stalkMat);

  // 5 Helical Tendon Cables
  float dCables = 1e5;
  for (int i = 0; i < 5; i++) {
    float baseA = float(i) * (TAU / 5.0) + 0.4;
    vec3 cA = vec3(-0.11 + cos(baseA) * 0.50, -0.08 + sin(baseA) * 0.48, -0.74);
    vec3 cB = vec3(-0.27 + cos(baseA + 0.72) * 0.32, -0.18 + sin(baseA + 0.72) * 0.32, -1.34);
    vec3 cC = vec3(-0.18 + cos(baseA + 1.48) * 0.24, -0.32 + sin(baseA + 1.48) * 0.24, -2.02);
    dCables = min(dCables, smin(sdCapsule(qStalk, cA, cB, 0.044), sdCapsule(qStalk, cB, cC, 0.036), 0.08));
  }
  res = opU(res, vec2(dCables, 4.0));

  return res;
}

// =============================================================================
// ANALYTICAL CURVED OPTICAL GLASS LENS WITH VIOLET-GREEN AR COATING
// =============================================================================

struct LensHit {
  bool hit;
  float t;
  vec3 pos;
  vec3 nor;
};

LensHit intersectCurvedLens(vec3 ro, vec3 rd, float explode) {
  LensHit lh;
  lh.hit = false;
  lh.t = 1e9;
  lh.pos = vec3(0.0);
  lh.nor = vec3(0.0, 0.0, 1.0);

  float zOff = 0.84 * explode;
  vec3 center = vec3(0.0, -0.02, 0.02 + zOff);
  float radius = 0.72;
  vec3 oc = ro - center;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - radius * radius;
  float disc = b * b - c;
  if (disc < 0.0) return lh;

  float sq = sqrt(disc);
  float t0 = -b - sq;
  float t1 = -b + sq;
  float t = (t0 > 0.01) ? t0 : t1;
  if (t <= 0.01) return lh;

  vec3 hp = ro + rd * t;
  if (hp.z >= (0.48 + zOff) && length(hp.xy - center.xy) <= 0.55) {
    lh.hit = true;
    lh.t = t;
    lh.pos = hp;
    lh.nor = normalize(hp - center);
    if (dot(lh.nor, rd) > 0.0) lh.nor = -lh.nor;
  }
  return lh;
}

bool intersectBounds(vec3 ro, vec3 rd, float r) {
  vec3 oc = ro - vec3(0.0, -0.05, -0.35);
  float b = dot(oc, rd);
  float c = dot(oc, oc) - r * r;
  return (b * b - c) >= 0.0;
}

vec3 calcNormal(vec3 p) {
  const float e = 0.0008;
  const vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * mapSculpt(p + k.xyy * e).x +
    k.yyx * mapSculpt(p + k.yyx * e).x +
    k.yxy * mapSculpt(p + k.yxy * e).x +
    k.xxx * mapSculpt(p + k.xxx * e).x
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.015 + 0.085 * float(i) / 4.0;
    occ += (h - mapSculpt(pos + h * nor).x) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.35 * occ, 0.0, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 24; i++) {
    float h = mapSculpt(ro + rd * t).x;
    if (h < 0.0005) return 0.0;
    res = min(res, k * h / t);
    t += clamp(h, 0.018, 0.25);
    if (t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

vec3 studioEnv(vec3 r) {
  float y = r.y * 0.5 + 0.5;
  vec3 env = mix(vec3(0.06, 0.07, 0.09), vec3(0.28, 0.30, 0.34), smoothstep(0.15, 0.95, y));
  float box1 = smoothstep(0.72, 0.92, dot(r, normalize(vec3(0.45, 0.75, 0.52))));
  float box2 = smoothstep(0.80, 0.96, dot(r, normalize(vec3(-0.65, 0.45, -0.60))));
  return env + vec3(1.45, 1.42, 1.38) * box1 + vec3(0.55, 0.68, 0.88) * box2;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
  vec3 cw = normalize(uCamTarget - uCamPos);
  vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
  vec3 cv = cross(cu, cw);
  float fl = 1.0 / tan(radians(uFov) * 0.5);
  vec3 rd = normalize(cu * uv.x + cv * uv.y + cw * fl);

  float bgV = clamp(uv.y * 0.5 + 0.5, 0.0, 1.0);
  float vig = 1.0 - 0.26 * dot(uv, uv);
  vec3 bgCol = mix(vec3(0.09, 0.095, 0.11), vec3(0.17, 0.18, 0.205), bgV) * vig;

  if (!intersectBounds(uCamPos, rd, 2.75 + uExplode * 0.95)) {
    fragColor = (uTransparentBg == 1) ? vec4(0.0) : vec4(pow(clamp(bgCol, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
    return;
  }

  // Raymarch solid SDF sculpture
  float t = 0.0;
  float matId = -1.0;
  for (int i = 0; i < 104; i++) {
    vec2 h = mapSculpt(uCamPos + rd * t);
    if (h.x < 0.0006) {
      matId = h.y;
      break;
    }
    t += h.x * 0.78;
    if (t > 14.0) break;
  }

  LensHit lens = intersectCurvedLens(uCamPos, rd, uExplode);
  if (uVariant == 4) lens.hit = false;

  bool hitSolid = (matId >= 0.0);
  bool hitLensInFront = lens.hit && (!hitSolid || lens.t < t);

  if (!hitSolid && !hitLensInFront) {
    fragColor = (uTransparentBg == 1) ? vec4(0.0) : vec4(pow(clamp(bgCol, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
    return;
  }

  vec3 col = bgCol;
  float alpha = hitSolid ? 1.0 : 0.0;

  if (hitSolid) {
    vec3 pos = uCamPos + rd * t;
    vec3 nor = calcNormal(pos);
    float ao = calcAO(pos, nor);
    float grain = hash31(floor(pos * 120.0)) - 0.5;

    vec3 keyDir = normalize(vec3(0.55, 0.78, 0.62));
    float keyDif = max(dot(nor, keyDir), 0.0);
    float keySh = calcSoftShadow(pos + nor * 0.004, keyDir, 0.02, 5.0, 12.0);
    vec3 fillDir = normalize(vec3(-0.75, -0.25, 0.45));
    float fillDif = max(dot(nor, fillDir), 0.0);
    vec3 rimDir = normalize(vec3(-0.35, 0.55, -0.85));
    float ndv = max(dot(nor, -rd), 0.0);
    float fresnel = pow(1.0 - ndv, 3.8);
    float rimDif = max(dot(nor, rimDir), 0.0) * 0.5 + 0.5;

    // PBR Materials
    vec3 albedo = vec3(0.84, 0.835, 0.815) * (1.0 + 0.018 * grain);
    float metallic = 0.14;
    float rough = 0.42;
    vec3 emissive = vec3(0.0);

    if (matId < 0.5) {
      // Matte White Ceramic / Micro-Bead-Blasted Titanium Outer Shell
      if (uVariant == 1) {
        albedo = vec3(0.30, 0.33, 0.28); metallic = 0.25; rough = 0.48;
      } else if (uVariant == 6) {
        float goldSeam = clamp((1.0 - ao) * 1.8, 0.0, 1.0);
        albedo = mix(vec3(0.90, 0.89, 0.86), vec3(0.92, 0.72, 0.28), smoothstep(0.45, 0.85, goldSeam));
        metallic = mix(0.08, 0.85, smoothstep(0.45, 0.85, goldSeam));
      } else if (uVariant == 7) {
        albedo = vec3(0.92, 0.89, 0.84); metallic = 0.06; rough = 0.22;
      } else if (uVariant == 8) {
        albedo = vec3(0.76, 0.46, 0.14); metallic = 0.18; rough = 0.24;
      }
    } else if (matId < 1.5) {
      // Anodized Black Inner Optical Cavity, Bayonet Ring & 9-Blade Iris
      albedo = vec3(0.048, 0.052, 0.060);
      metallic = 0.72;
      rough = 0.28;
    } else if (matId < 2.5) {
      // Bead-Blasted Gunmetal Titanium Rear Optic Nerve Spine
      albedo = vec3(0.32, 0.335, 0.36);
      metallic = 0.62;
      rough = 0.36;
    } else if (matId < 3.5) {
      // Deep Pupil Optical Sensor Bead: Obsidian + Subtle Restrained Sensor Glint
      albedo = vec3(0.015, 0.018, 0.024);
      metallic = 0.10;
      rough = 0.08;
      vec3 glintCol = (uVariant == 2) ? vec3(1.0, 0.24, 0.12) : vec3(0.30, 0.70, 0.96);
      emissive = glintCol * (0.34 + 0.50 * uGlowBoost) * pow(ndv, 5.0);
    } else {
      // Vernier Rotor & Helical Tendon Cables (dark satin carbon-steel)
      albedo = vec3(0.11, 0.12, 0.135);
      metallic = 0.45;
      rough = 0.38;
    }

    vec3 F0 = mix(vec3(0.04), albedo, metallic);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - ndv, 5.0);
    vec3 kD = (1.0 - F) * (1.0 - metallic);

    vec3 keyH = normalize(keyDir - rd);
    float specPow = mix(96.0, 12.0, rough * rough);
    float keySpec = pow(max(dot(nor, keyH), 0.0), specPow) * (0.28 + 0.72 * (1.0 - rough)) * keySh;
    vec3 envSpec = studioEnv(reflect(rd, nor)) * F * (1.0 - rough * 0.65) * ao;

    vec3 diffuseLight = vec3(1.16, 1.13, 1.09) * keyDif * keySh
                      + vec3(0.28, 0.32, 0.40) * fillDif * ao
                      + vec3(0.22, 0.24, 0.28) * (0.5 + 0.5 * nor.y) * ao;
    vec3 rimLight = vec3(0.62, 0.70, 0.82) * fresnel * rimDif * ao * (0.45 + 0.35 * metallic);

    col = kD * albedo * diffuseLight + mix(vec3(1.0), albedo, metallic) * keySpec * 0.85 + envSpec + rimLight + emissive;
    col *= mix(0.26, 1.0, pow(ao, 0.85));

    if (uVariant == 3) {
      float heat = clamp(0.18 + 0.55 * (1.0 - ao) + (matId > 2.5 && matId < 3.5 ? 0.55 : 0.0) + 0.2 * keyDif, 0.0, 1.0);
      col = mix(vec3(0.04, 0.04, 0.26), vec3(0.85, 0.14, 0.24), smoothstep(0.0, 0.55, heat));
      col = mix(col, vec3(1.0, 0.92, 0.32), smoothstep(0.55, 1.0, heat));
    } else if (uVariant == 4) {
      float wire = smoothstep(0.25, 0.75, 1.0 - ao) + pow(1.0 - ndv, 3.0) * 0.65;
      col = vec3(0.02, 0.06, 0.09) + vec3(0.18, 0.85, 0.95) * wire;
    } else if (uVariant == 5) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = vec3(0.12, 0.95, 0.34) * (lum * 1.35 + 0.04);
    }
  }

  // CURVED OPTICAL GLASS DOME WITH SUBTLE VIOLET-GREEN AR COATING
  if (hitLensInFront) {
    vec3 lNor = lens.nor;
    float lNdv = max(dot(lNor, -rd), 0.0);
    float lFres = 0.043 + 0.957 * pow(1.0 - lNdv, 4.5);

    float arShift = clamp(1.0 - lNdv * 1.15 + 0.18 * sin(lens.pos.x * 3.5 + lens.pos.y * 2.5), 0.0, 1.0);
    vec3 arTint = mix(vec3(0.48, 0.24, 0.90), vec3(0.16, 0.84, 0.56), smoothstep(0.22, 0.82, arShift));

    vec3 lEnv = studioEnv(reflect(rd, lNor));
    float lSpec = pow(max(dot(lNor, normalize(normalize(vec3(0.55, 0.78, 0.62)) - rd)), 0.0), 180.0) * 1.35;
    float lSpec2 = pow(max(dot(lNor, normalize(normalize(vec3(-0.65, -0.20, 0.55)) - rd)), 0.0), 90.0) * 0.28;
    float rimEdge = smoothstep(0.49, 0.55, length(lens.pos.xy - vec2(0.0, -0.02)));

    vec3 glassReflect = lEnv * mix(vec3(1.0), arTint * 1.25, 0.55) * (0.055 + 0.38 * lFres)
                      + arTint * (0.014 + 0.11 * lFres + 0.09 * rimEdge)
                      + vec3(0.96, 0.98, 1.0) * lSpec * 0.95
                      + arTint * lSpec2 * 0.75;

    if (hitSolid) {
      col = col * (0.94 - 0.18 * lFres) + glassReflect;
    } else {
      col = (uTransparentBg == 1) ? glassReflect * 1.25 : mix(bgCol, bgCol * 0.85 + glassReflect, 0.85);
      alpha = clamp(0.24 + 0.65 * lFres + 0.45 * rimEdge + lSpec * 0.5, 0.0, 0.95);
    }
  }

  // ACES Filmic Tone Mapping + sRGB Gamma
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  fragColor = vec4(col, (uTransparentBg == 1) ? alpha : 1.0);
}
`;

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
uniform float uExplode;        // 0.0 (sealed orbital globe) .. 1.0 (exploded assembly)
uniform float uBlink;          // 0.0 (open) .. 1.0 (closed)
uniform float uIrisRot;        // radians
uniform float uGlowBoost;      // 0.0 .. 1.0
uniform int uRenderMode;       // 0 = Studio White Clay Model, 1 = Final PBR
uniform int uVariant;          // 0 = standard
uniform int uTransparentBg;    // 0 = studio gradient bg, 1 = transparent alpha
uniform int uSamples;          // 1 = standard, 2 = 2x2 SSAA

#define PI 3.14159265359
#define TAU 6.28318530718

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float kk = max(k, 0.0008);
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

// Sharp hexagonal prism along Z for 24mm-scale recessed titanium hex micro-screws
float sdHexPrismZ(vec3 p, vec2 h) {
  const vec3 k = vec3(-0.8660254, 0.5, 0.57735);
  p = abs(p);
  p.xy -= 2.0 * min(dot(k.xy, p.xy), 0.0) * k.xy;
  vec2 d = vec2(
    length(p.xy - vec2(clamp(p.x, -k.z * h.x, k.z * h.x), h.x)) * sign(p.y - h.x),
    p.z - h.y
  );
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

// Flush recessed titanium hex micro-fastener pocket on the spherical surface
// Normal points along local +Z of lp
float carveMicroScrew(float dShell, vec3 lp) {
  // Countersunk circular bore (radius ~0.48mm on 24mm eye -> 0.040)
  float dBore = sdCappedCylinderZ(lp, 0.055, 0.042);
  // Subtle chamfer ring around screw head
  float dChamf = sdCappedCylinderZ(lp - vec3(0.0, 0.0, 0.025), 0.035, 0.048);
  float dCut = min(dBore, dChamf);
  // Recessed screw head sitting flush inside bore
  float dHead = sdCappedCylinderZ(lp - vec3(0.0, 0.0, -0.015), 0.024, 0.036);
  // Crisp internal hex drive socket
  float dHex = sdHexPrismZ(lp - vec3(0.0, 0.0, 0.004), vec2(0.017, 0.024));
  dHead = max(dHead, -dHex);
  return min(smax(dShell, -dCut, 0.004), dHead);
}

// Flush anatomical extraocular rectus muscle anchor lug / recessed titanium suture eyelet
// Lies strictly inside the 24mm spherical envelope (zero tissue-abrading protrusions!)
// Local frame: +Z points radially outward from eyeball center, +Y points anteriorly (+Z world)
float addMuscleAnchor(float dShell, vec3 lp) {
  // Recessed smooth stadium trough carved into sclera
  float dTrough = sdRoundBox(lp - vec3(0.0, 0.0, 0.015), vec3(0.115, 0.062, 0.055), 0.024);
  float d = smax(dShell, -dTrough, 0.010);
  // Flush curved titanium anchor bar bridging across the trough (tendon suture loop passes cleanly under it)
  float dBar = sdRoundBox(lp - vec3(0.0, 0.0, -0.012), vec3(0.125, 0.022, 0.014), 0.007);
  // Smooth low-friction bevelled guide lip at posterior entry of trough
  float dGuide = sdRoundBox(lp - vec3(0.0, -0.052, -0.018), vec3(0.095, 0.014, 0.018), 0.006);
  d = min(d, min(dBar, dGuide));
  return d;
}

vec2 opU(vec2 a, vec2 b) {
  return (a.x < b.x) ? a : b;
}

// =============================================================================
// OPTIC-X09 v3 — ANATOMICAL 24.0MM CYBERNETIC EYE SCULPTURE SDF
// Scale: 1.0 unit = 12.0 mm (Globe diameter = 24.0 mm, Limbus diameter = 11.8 mm)
//   - Strictly spherical orbital rotation envelope (no camera hood / no side pod)
//   - Crisp sintered zirconia ceramic + CNC titanium chamfers & parting lines
//   - Flush countersunk hex micro-screws & laser-etched indexing marks for scale
//   - Sealed closed-orbit engineering (zero exposed gears/teeth; 4 rectus muscle anchors)
//   - Nasal-inferior anatomical optic nerve exit with sealed bellows strain relief
//
// Material IDs:
//   0.0 = Anterior Sintered Ceramic Shell (24mm sclera)
//   1.0 = Anodized Black Inner Optical Cavity & 9-Blade Mechanical Iris
//   2.0 = Posterior Micro-Bead-Blasted Titanium Hemisphere & Optic Nerve Sheath
//   3.0 = Deep Recessed Optical Sensor Bead
//   4.0 = Precision CNC Titanium Hardware (limbal bezel, muscle anchors, spanner port)
// =============================================================================

vec2 mapSculpt(vec3 p) {
  float e = clamp(uExplode, 0.0, 1.0);
  float rXY = length(p.xy);
  float angXY = atan(p.y, p.x);

  // ---------------------------------------------------------------------------
  // 1. TRUE 24.0MM ANATOMICAL OCULAR GLOBE (Strict Spherical Rotation Envelope)
  // ---------------------------------------------------------------------------
  // Slight physiological axial elongation (24.4mm AP x 24.0mm transverse)
  float dGlobe = sdEllipsoid(p, vec3(1.00, 0.995, 1.018));

  // Subtle physiological corneal dome transition on anterior face (r ~ 11.8mm limbus)
  // Gently raises the anterior optical pole within natural anatomical lid clearance
  float dCorneaEnvelope = sdSphere(p - vec3(0.0, 0.0, 0.44), 0.64);
  dGlobe = smin(dGlobe, dCorneaEnvelope, 0.032);

  // ---------------------------------------------------------------------------
  // 2. CRISP INTERLOCKING PARTING LINES (Sintered Ceramic <-> Titanium Seam)
  // ---------------------------------------------------------------------------
  // Stepped asymmetric equatorial parting line (separates anterior ceramic & posterior titanium)
  float eqStep = 0.055 * smoothstep(-0.15, 0.15, sin(angXY * 2.0 + 0.55));
  float eqZ = -0.07 + eqStep;
  float eqDist = abs(p.z - eqZ);
  // Razor-crisp 0.18mm recessed V-groove parting line (NOT soft rounded)
  float dEqSeam = smoothstep(0.011, 0.001, eqDist) * 0.012;

  // 3 asymmetric radial ceramic plate parting seams on anterior hemisphere (from limbus to equator)
  float sA1 = abs(sin((angXY - 0.42) * 0.5));
  float sA2 = abs(sin((angXY - 2.38) * 0.5));
  float sA3 = abs(sin((angXY + 1.48) * 0.5));
  float minRadSeam = min(sA1, min(sA2, sA3));
  float antMask = smoothstep(eqZ - 0.02, eqZ + 0.05, p.z) * smoothstep(0.56, 0.61, rXY);
  float dRadSeam = smoothstep(0.008, 0.001, minRadSeam) * 0.0095 * antMask;

  // Secondary micro-chamfer circumferential datum groove just behind limbus
  float limbalGroove = smoothstep(0.009, 0.001, abs(rXY - 0.635)) * 0.008 * step(0.55, p.z);

  // Fine laser-etched micro-scale datum ticks on temporal-superior ceramic plate (locks 24mm scale)
  float tickZone = step(0.18, p.z) * step(p.z, 0.48) * step(0.35, angXY) * step(angXY, 0.92);
  float tickPattern = smoothstep(0.0045, 0.001, abs(fract((p.z - 0.18) * 28.0) - 0.5) * 0.035);
  float dLaserTicks = tickPattern * 0.003 * tickZone;

  float dShell = dGlobe + dEqSeam + dRadSeam + limbalGroove + dLaserTicks;

  // ---------------------------------------------------------------------------
  // 3. SEALED FLUSH ASYMMETRIC MICRO-FEATURES (Zero Protruding Pods or Gears)
  // ---------------------------------------------------------------------------
  // A) Flush temporal-inferior micro-LiDAR / bio-telemetry optical window (+X, -Y)
  // Strictly tangent & flush inside the 24mm sphere so eyelids glide over seamlessly
  vec3 winP = p;
  winP.xz = rot2(-0.82) * winP.xz;
  winP.yz = rot2(0.32) * winP.yz;
  vec3 winLoc = winP - vec3(0.0, 0.0, 0.985);
  // Crisp CNC-chamfered stadium recess
  float dWinRecess = sdRoundBox(winLoc, vec3(0.105, 0.058, 0.055), 0.022);
  dShell = smax(dShell, -dWinRecess, 0.005);
  // Flush dark optical sensor prism seated inside window recess
  float dWinSensor = sdRoundBox(winLoc - vec3(0.0, 0.0, -0.028), vec3(0.088, 0.042, 0.024), 0.014);

  // B) Sealed flush lateral spanner-cap maintenance port (-X, slightly posterior)
  // Replaces exposed gear with a surgical/horological flush sealed titanium cap
  vec3 portP = p;
  portP.xz = rot2(1.42) * portP.xz;
  portP.yz = rot2(-0.10) * portP.yz;
  vec3 portLoc = portP - vec3(0.0, 0.0, 0.992);
  float dPortRing = abs(length(portLoc.xy) - 0.135);
  float portGroove = smoothstep(0.008, 0.001, dPortRing) * 0.010 * step(-0.08, portLoc.z);
  dShell += portGroove;
  // Two tiny recessed surgical spanner-wrench pinholes (flush, sealed)
  float dPin1 = sdCappedCylinderZ(portLoc - vec3(0.068, 0.0, 0.0), 0.05, 0.020);
  float dPin2 = sdCappedCylinderZ(portLoc - vec3(-0.068, 0.0, 0.0), 0.05, 0.020);
  dShell = smax(dShell, -min(dPin1, dPin2), 0.004);

  // C) 4 Flush Countersunk Hex Micro-Fasteners along posterior titanium clamping band
  // Anchors unmistakable 24mm watchmaking/implant physical scale!
  for (int i = 0; i < 4; i++) {
    float a = float(i) * (PI * 0.5) + 0.785; // 45, 135, 225, 315 deg (between rectus muscles)
    vec3 sp = p;
    sp.xy = rot2(-a) * sp.xy;
    // Rotate +X normal at z=-0.22 to local +Z
    vec3 lp = vec3(sp.y, sp.z + 0.22, sp.x - 0.975);
    dShell = carveMicroScrew(dShell, lp);
  }

  // ---------------------------------------------------------------------------
  // 4. 4 ANATOMICAL EXTRAOCULAR RECTUS MUSCLE ANCHORS (Spiral of Tillaux)
  // Superior (+Y), Inferior (-Y), Lateral (+X), Medial (-X)
  // Flush recessed titanium tendon eyelets — closed-orbit biomechanical realism
  // ---------------------------------------------------------------------------
  // Superior Rectus (+Y, z = 0.10)
  {
    vec3 lp = vec3(p.x, p.z - 0.10, p.y - 0.985);
    dShell = addMuscleAnchor(dShell, lp);
  }
  // Inferior Rectus (-Y, z = 0.14)
  {
    vec3 lp = vec3(p.x, p.z - 0.14, -p.y - 0.982);
    dShell = addMuscleAnchor(dShell, lp);
  }
  // Lateral Rectus (+X, z = 0.08)
  {
    vec3 lp = vec3(p.y, p.z - 0.08, p.x - 0.990);
    dShell = addMuscleAnchor(dShell, lp);
  }
  // Medial Rectus (-X, z = 0.18 — anatomically closest to limbus!)
  {
    vec3 lp = vec3(p.y, p.z - 0.18, -p.x - 0.980);
    dShell = addMuscleAnchor(dShell, lp);
  }

  // ---------------------------------------------------------------------------
  // 5. DEEP MULTI-STEP CNC OPTICAL CAVITY & FLUSH LIMBAL BEZEL (+Z ANTERIOR)
  // Smooth sealed chamfer — ZERO exposed jagged teeth!
  // ---------------------------------------------------------------------------
  // Outer conical corneal seat (11.6mm diameter -> r = 0.54)
  float dCavOuter = max(rXY - (0.53 + 0.10 * max(0.0, p.z - 0.80)), -(p.z - 0.78));
  dShell = smax(dShell, -dCavOuter, 0.014);

  // Mid stepped anodized titanium optical barrel
  float dCavMid = max(rXY - 0.46, -(p.z - 0.62));
  dShell = smax(dShell, -dCavMid, 0.008);

  // Deep dark-chamber sensor well
  float dCavDeep = max(rXY - 0.35, -(p.z - 0.44));
  dShell = smax(dShell, -dCavDeep, 0.008);

  // Flush precision CNC-chamfered titanium limbal retaining ring (100% smooth low-friction closed-orbit bevel)
  vec3 limP = p - vec3(0.0, 0.0, 0.855 + 0.42 * e);
  float rLim = length(limP.xy);
  float dLimbalRing = max(abs(rLim - 0.535) - 0.034, abs(limP.z) - 0.022);
  // Crisp 45-degree CNC bevel on outer & inner rim
  dLimbalRing = smax(dLimbalRing, (abs(rLim - 0.535) + limP.z * 0.72) - 0.046, 0.003);
  // 4 ultra-fine surgical cardinal hairline datum grooves (zero exposed teeth!)
  float hairline = smoothstep(0.012, 0.002, abs(sin(angXY * 2.0 + 0.25)));
  dLimbalRing += hairline * 0.0045 * step(0.505, rLim) * step(rLim, 0.568) * step(0.0, limP.z);

  // Secondary inner stepped aperture baffle ring
  float dInnerRing = sdTorus(p - vec3(0.0, 0.0, 0.72 + 0.25 * e), vec2(0.455, 0.022));

  // Assign anterior ceramic (0.0) vs posterior titanium (2.0) vs anodized inner cavity (1.0)
  float shellMat = (p.z < eqZ) ? 2.0 : 0.0;
  if (rXY < 0.53 && p.z > 0.38 && p.z < 0.84) shellMat = 1.0;

  vec2 res = vec2(dShell, shellMat);
  res = opU(res, vec2(dWinSensor, 1.0));
  res = opU(res, vec2(dLimbalRing, 4.0));
  res = opU(res, vec2(dInnerRing, 1.0));

  // ---------------------------------------------------------------------------
  // 6. C-INFINITY CONTINUOUS 9-BLADE OVERLAPPING MECHANICAL IRIS (RECESSED)
  // ---------------------------------------------------------------------------
  vec3 irisP = p - vec3(0.0, 0.0, 0.62 + 0.16 * e);
  float irisR = length(irisP.xy);
  float irisAng = atan(irisP.y, irisP.x) + uIrisRot;
  float openR = mix(0.11, 0.25, uPupilOpen);

  float polyOpenR = openR * (1.0 + 0.024 * cos(irisAng * 9.0));
  float spiralPhase = irisAng * 9.0 + (irisR - openR) * 9.5;
  float bladeStep = 0.006 * (sin(spiralPhase) + 0.30 * sin(2.0 * spiralPhase));
  float bladeGroove = 0.008 * pow(0.5 + 0.5 * cos(spiralPhase), 14.0);
  float dBlades = max(abs(irisP.z - bladeStep) - 0.011, max(polyOpenR - irisR, irisR - 0.44))
                + bladeGroove * smoothstep(polyOpenR, polyOpenR + 0.035, irisR);
  res = opU(res, vec2(dBlades, 1.0));

  // Deep recessed micro-machined iris substrate + central pupil sensor well
  vec3 subP = p - vec3(0.0, 0.0, 0.50 + 0.04 * e);
  float dIrisDisc = max(abs(subP.z) - 0.025, rXY - 0.38)
                  + 0.0022 * sin(irisAng * 36.0) * smoothstep(0.10, 0.32, rXY)
                  + 0.0020 * sin(rXY * 82.0);
  dIrisDisc = smax(dIrisDisc, -max(rXY - (openR * 0.78), -(p.z - (0.41 + 0.04 * e))), 0.008);
  res = opU(res, vec2(dIrisDisc, 1.0));

  // Deep recessed optical sensor bead at very bottom of pupil well
  float dSensorBead = sdSphere(p - vec3(0.0, 0.0, 0.37 + 0.02 * e), openR * 0.52);
  res = opU(res, vec2(dSensorBead, 3.0));

  // ---------------------------------------------------------------------------
  // 7. ANATOMICAL NASAL-INFERIOR OPTIC NERVE SHEATH & SEALED DURA FLANGE
  // Offset 3.5mm nasally (-X) and 1.0mm inferiorly (-Y); sealed articulated bellows
  // (ZERO stuck-on external data wires!)
  // ---------------------------------------------------------------------------
  vec3 qN = p - vec3(0.0, 0.0, -0.35 * e);

  // Flanged titanium dura-mater sealing collar seated cleanly on posterior pole
  vec3 flP = qN - vec3(-0.22, -0.06, -0.95);
  flP.xz = rot2(0.22) * flP.xz;
  flP.yz = rot2(-0.08) * flP.yz;
  float dFlange = sdCappedCylinderZ(flP, 0.045, 0.285);
  // Crisp bevel on flange rim
  dFlange = smax(dFlange, length(flP.xy) + flP.z * 0.45 - 0.295, 0.008);
  // 4 micro-fastener dimples on sealing flange
  float flAng = atan(flP.y, flP.x);
  float flRep = mod(flAng + PI * 0.25, PI * 0.5) - PI * 0.25;
  vec2 flBoltXY = vec2(cos(flRep), sin(flRep)) * length(flP.xy) - vec2(0.235, 0.0);
  float dFlBolts = max(length(flBoltXY) - 0.018, abs(flP.z + 0.03) - 0.03);
  dFlange = smax(dFlange, -dFlBolts, 0.004);

  // Smooth S-curved biomechanical optic nerve sheath (anatomical ~4.5mm diameter -> r ~ 0.185)
  vec3 n0 = vec3(-0.22, -0.06, -0.96);
  vec3 n1 = vec3(-0.34, -0.10, -1.42);
  vec3 n2 = vec3(-0.26, -0.16, -1.94);
  vec3 n3 = vec3(-0.14, -0.18, -2.35);

  float dSheath = smin(
    sdTaperedCapsule(qN, n0, n1, 0.215, 0.185),
    smin(
      sdTaperedCapsule(qN, n1, n2, 0.185, 0.172),
      sdTaperedCapsule(qN, n2, n3, 0.172, 0.155),
      0.10
    ),
    0.10
  );

  // Sealed flexible strain-relief bellows ribs (surgical-grade articulated rings, no loose wires)
  float bellowsMask = smoothstep(-0.98, -1.06, qN.z) * smoothstep(-2.28, -2.16, qN.z);
  float bellowsWave = sin(qN.z * 42.0 + qN.x * 6.0);
  dSheath -= 0.014 * smoothstep(-0.2, 0.85, bellowsWave) * bellowsMask;

  // Longitudinal recessed suture-channel alignment ridge along dorsal sheath
  float dorsalGroove = smoothstep(0.025, 0.004, abs(qN.x + 0.28 + 0.06 * sin(qN.z * 2.5))) * 0.008 * step(-0.06, qN.y) * bellowsMask;
  dSheath += dorsalGroove;

  // Combine flange & sheath cleanly with tight machined fillet
  float dNerve = smin(dFlange, dSheath, 0.022);
  res = opU(res, vec2(dNerve, 2.0));

  return res;
}

bool intersectBounds(vec3 ro, vec3 rd, float r) {
  vec3 oc = ro - vec3(-0.08, -0.02, -0.35);
  float b = dot(oc, rd);
  float c = dot(oc, oc) - r * r;
  return (b * b - c) >= 0.0;
}

vec3 calcNormal(vec3 p) {
  const float e = 0.00055;
  const vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * mapSculpt(p + k.xyy * e).x +
    k.yyx * mapSculpt(p + k.yyx * e).x +
    k.yxy * mapSculpt(p + k.yxy * e).x +
    k.xxx * mapSculpt(p + k.xxx * e).x
  );
}

// 6-Tap Multi-Scale Ambient Occlusion (brings out crisp 0.15mm parting lines & hex micro-screws)
float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 6; i++) {
    float h = 0.008 + 0.075 * float(i) / 5.0;
    occ += (h - mapSculpt(pos + h * nor).x) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.65 * occ, 0.0, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 32; i++) {
    float h = mapSculpt(ro + rd * t).x;
    if (h < 0.0004) return 0.0;
    res = min(res, k * h / t);
    t += clamp(h, 0.012, 0.22);
    if (t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

vec4 renderRay(vec2 uv) {
  vec3 cw = normalize(uCamTarget - uCamPos);
  vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
  vec3 cv = cross(cu, cw);
  float fl = 1.0 / tan(radians(uFov) * 0.5);
  vec3 rd = normalize(cu * uv.x + cv * uv.y + cw * fl);

  float bgV = clamp(uv.y * 0.5 + 0.5, 0.0, 1.0);
  float vig = 1.0 - 0.26 * dot(uv, uv);
  vec3 bgCol = mix(vec3(0.10, 0.105, 0.118), vec3(0.19, 0.20, 0.22), bgV) * vig;

  if (!intersectBounds(uCamPos, rd, 2.85 + uExplode * 0.7)) {
    return (uTransparentBg == 1) ? vec4(0.0) : vec4(pow(clamp(bgCol, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
  }

  float t = 0.0;
  float matId = -1.0;
  for (int i = 0; i < 128; i++) {
    vec2 h = mapSculpt(uCamPos + rd * t);
    if (h.x < 0.0004) {
      matId = h.y;
      break;
    }
    t += h.x * 0.72;
    if (t > 14.0) break;
  }

  if (matId < 0.0) {
    return (uTransparentBg == 1) ? vec4(0.0) : vec4(pow(clamp(bgCol, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
  }

  vec3 pos = uCamPos + rd * t;
  vec3 nor = calcNormal(pos);
  float ao = calcAO(pos, nor);

  // Studio 3-Point Sculpture Clay Lighting (high-contrast industrial design inspection)
  vec3 keyDir = normalize(vec3(0.55, 0.78, 0.62));
  float keyDif = max(dot(nor, keyDir), 0.0);
  float keySh = calcSoftShadow(pos + nor * 0.003, keyDir, 0.015, 5.0, 14.0);
  vec3 keyH = normalize(keyDir - rd);
  float keySpec = pow(max(dot(nor, keyH), 0.0), 32.0) * 0.18 * keySh;

  vec3 fillDir = normalize(vec3(-0.75, -0.25, 0.45));
  float fillDif = max(dot(nor, fillDir), 0.0);

  vec3 rimDir = normalize(vec3(-0.35, 0.55, -0.85));
  float ndv = max(dot(nor, -rd), 0.0);
  float fresnel = pow(1.0 - ndv, 3.6);
  float rimDif = max(dot(nor, rimDir), 0.0) * 0.5 + 0.5;

  // Subtle clay value grouping (keeps pure white-clay aesthetic while clarifying ceramic vs titanium vs cavity)
  vec3 clayBase = vec3(0.78, 0.768, 0.742); // Anterior sintered ceramic shell
  if (matId > 0.5 && matId < 1.5) clayBase = vec3(0.60, 0.595, 0.588); // Recessed optical cavity & iris
  else if (matId > 1.5 && matId < 2.5) clayBase = vec3(0.70, 0.695, 0.682); // Posterior titanium hemisphere & sheath
  else if (matId > 2.5 && matId < 3.5) clayBase = vec3(0.52, 0.52, 0.53); // Deep pupil sensor bead
  else if (matId > 3.5) clayBase = vec3(0.67, 0.665, 0.655); // Precision CNC limbal bezel

  vec3 lin = vec3(1.22, 1.18, 1.12) * keyDif * keySh
           + vec3(0.30, 0.34, 0.42) * fillDif * ao
           + vec3(0.22, 0.24, 0.28) * (0.5 + 0.5 * nor.y) * ao
           + vec3(0.72, 0.78, 0.88) * fresnel * rimDif * ao * 0.85;

  vec3 col = clayBase * lin + vec3(1.0, 0.98, 0.95) * keySpec;
  // Crisp AO darkening inside parting lines, hex micro-screws, and muscle anchor troughs
  col *= mix(0.24, 1.0, pow(ao, 0.9));

  // ACES Filmic Tone Mapping + sRGB Gamma
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  return vec4(col, 1.0);
}

void main() {
  if (uSamples <= 1) {
    vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
    fragColor = renderRay(uv);
    return;
  }

  // 2x2 Rotated-Grid Super-Sampling Anti-Aliasing for crisp 0.15mm parting lines & micro-screws
  vec4 tot = vec4(0.0);
  const vec2 OFF[4] = vec2[4](
    vec2(-0.25, -0.25),
    vec2( 0.25, -0.25),
    vec2(-0.25,  0.25),
    vec2( 0.25,  0.25)
  );
  for (int i = 0; i < 4; i++) {
    vec2 uv = ((gl_FragCoord.xy + OFF[i]) * 2.0 - uResolution) / min(uResolution.x, uResolution.y);
    tot += renderRay(uv);
  }
  fragColor = tot * 0.25;
}
`;

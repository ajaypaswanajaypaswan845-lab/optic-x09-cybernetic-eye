# OPTIC-X09 Cybernetic Eye — Design Critique & v3 Iteration Roadmap

## Current Milestone (v2 — Pure WebGL2 + GLSL SDF Raymarching)
- Replaced Three.js primitive assembly with pure WebGL2 + GLSL ES 3.00 SDF raymarching (`src/shaders/opticSculpt.glsl.ts`, `src/utils/webgl2Raymarcher.ts`).
- Implemented separable/explodable components (`uExplode`), matte ceramic-titanium outer shell, anodized black optical cavity & 9-blade iris, curved violet-green AR-coated optical glass, and subtle deep pupil sensor micro-glow.

## v3 Industrial & Anatomical Redesign Requirements (Pending)

### 1. Anatomical Constraint: Human Orbital Cavity & Spherical Rotation
- **Problem in v2**: Drifted into a "camera / drone gimbal" trope — heavy overhanging brow cowl, protruding side pod, and flat rear profile cannot fit or rotate smoothly inside a ~24mm human eye socket, and lack visual tension at the mechanical–organic interface.
- **v3 Direction**: Anchor outer envelope strictly to a true **24mm ocular sphere + subtle corneal bulge + recessed equatorial scleral bearing track** so the entire globe rotates smoothly in-socket without protruding pods or camera hoods. Build asymmetry through internal layered optical mechanics, off-axis micro-sensor ports, and flush orbital muscle attachment pads rather than bulky external add-ons.

### 2. Surface Tension & Manufacturing Scale (24mm Ocular Precision)
- **Problem in v2**: Uniformly soft fillets read like over-sanded 3D-printed resin or ABS plastic rather than sintered ceramic + CNC-machined titanium; missing scale cues make it ambiguous whether the object is 2 cm or 20 cm wide.
- **v3 Direction**:
  - Combine **high-tension sintered zirconia ceramic** (crisp specular transition, tight 0.3–0.6mm edge radii) with **sharp CNC-chamfered titanium inserts**.
  - Add true **micro-scale engineering cues**: razor-thin parting lines (`0.15mm` recessed tolerance seams), flush micro-fasteners (recessed Torx/hex titanium micro-screws), and laser-etched micro-markings (`OPTIC-X09 // 24.0MM // LOT 09`) to lock real-world physical scale.

### 3. Closed-Orbit Engineering Logic (Zero Decorative Exposed Gears)
- **Problem in v2**: Exposed knurled/toothed front bezel ring and external side gear would jam or abrade wet orbital tissue; rear tendon cables sit stiffly on the stalk surface like generic data wires without guides, tensioners, or biological anchors.
- **v3 Direction**:
  - Replace all exposed teeth/gears with **sealed, low-friction smooth equatorial shells** and recessed flush service ports (sealed under flush titanium caps or sub-surface magnetic couplings).
  - Redesign the rear biomechanical interface with **4–6 anatomically placed extraocular muscle attachment lugs / recessed titanium suture eyelets & sealed micro-pulley tensioners** that transition organically into the posterior optic nerve sheath.

### 4. PBR Material Contrast & Micro-Surface Hierarchy
- **Problem in v2**: Roughness and metallic contrast between sintered ceramic, bead-blasted titanium, and anodized aluminum is too narrow, leaving midtones slightly flat/gray and plastic-like.
- **v3 Direction**:
  - **Sintered White Zirconia Ceramic**: High-clarity clearcoat/Fresnel glaze (`roughness ~0.14–0.20`, low metallic `0.02`, crisp high-contrast studio reflections) contrasted against **matte micro-bead-blasted titanium** (`roughness ~0.48–0.56`, `metallic ~0.85`, fine isotropic sparkle).
  - **Anodized Satin-Black Internal Cavity**: Deep low-albedo metallic black (`roughness ~0.24`, sharp machined chamfer highlights).
  - **Curved Optical Glass**: Ultra-clear crown/sapphire dome with restrained violet-emerald thin-film AR sheen and a deep, recessed dark-chamber sensor glint.

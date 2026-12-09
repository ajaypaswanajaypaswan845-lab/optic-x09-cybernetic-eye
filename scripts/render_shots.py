#!/usr/bin/env python3
"""
SECTION 9 // OPTIC-X09 CYBERNETIC EYE PROMO — Blender Python Production Script
==============================================================================
Procedural 3D asset builder, 36-shot 120 BPM timeline animator, shader/VFX
compositor pipeline, and batch renderer for Blender 3.6 LTS / 4.0–4.4+.

Specs:
  - Resolution : 1080 x 1080 (1:1 square)
  - Frame Rate : 30 fps
  - Duration   : 33.0 s (990 frames, 66 beats @ 120 BPM, 15 frames/beat)
  - Loop       : Frame 990 aligns seamlessly with Frame 1

Usage:
  # 1. Build master .blend file only (default when run in Blender UI)
  blender -b -P render_shots.py -- --mode build --save-blend ./optic_x09_master.blend

  # 2. Fast art-direction preview (renders 1 keyframe per shot as PNG)
  blender -b -P render_shots.py -- --mode preview --output ./renders_preview --res 1080

  # 3. Render specific shots (full animation frames)
  blender -b -P render_shots.py -- --mode render --shots S01_HOOK,S06_DROP1_BLAST,S31_DREAMSCAPE_01 --output ./renders_full

  # 4. Render all 36 shots (990 frames) with Cycles or EEVEE
  blender -b -P render_shots.py -- --mode render --shots all --engine EEVEE --samples 32 --output ./renders_full
"""

import argparse
import math
import os
import random
import sys
from typing import Dict, List, Optional, Tuple

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector


# =============================================================================
# 1. PROJECT METADATA & 36-SHOT STORYBOARD SPECIFICATION
# =============================================================================

PROJECT_META = {
    "title": "SECTION 9 // OPTIC-X09 CYBERNETIC EYE PROMO",
    "concept": "攻壳特攻队人造义眼高密度潮流视觉宣传片（波普波点 × 赛博工业 × 梦核超现实）",
    "resolution": (1080, 1080),
    "fps": 30,
    "duration_sec": 33.0,
    "total_frames": 990,
    "bpm": 120,
    "beat_sec": 0.5,
    "frames_per_beat": 15,
    "total_beats": 66,
}

# Exact 36-shot table (start_frame, end_frame are 1-indexed inclusive, covering 1..990)
STORYBOARD: List[Dict] = [
    {
        "id": "S01_HOOK", "section": "01_Hook", "start_sec": 0.0, "end_sec": 2.0,
        "bg_mode": "HALFTONE", "bg_col": "#FF2A00", "dot_col": "#B80028",
        "z1_text": "GHOST\nOPTIC", "z1_style": "WHITE",
        "hud_mode": "STAMP_ONLY", "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.004, "glare": 0.6, "zoom_punch": True},
    },
    {
        "id": "S02_TRANS_01", "section": "02_Transform", "start_sec": 2.0, "end_sec": 2.5,
        "bg_mode": "HALFTONE", "bg_col": "#CCFF00", "dot_col": "#0D0D0D",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "VIEWFINDER", "hud_info": ("● REC  RAW 12-BIT", "ISO 3200 / F1.4 / 100mm", "00:00:02:00"),
        "lens": 100.0, "outfit": "TITANIUM", "dutch_deg": 15.0,
        "vfx": {"ca": 0.045, "glare": 1.1, "strobe": True},
    },
    {
        "id": "S03_TRANS_02", "section": "02_Transform", "start_sec": 2.5, "end_sec": 3.0,
        "bg_mode": "HALFTONE", "bg_col": "#0038FF", "dot_col": "#00F0FF",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "VIEWFINDER", "hud_info": ("[AF-C LOCKED]", "ISO 6400 / F0.95 / 35mm", "00:00:02:15"),
        "lens": 35.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.065, "glare": 0.9, "shake": True},
    },
    {
        "id": "S04_TRANS_03", "section": "02_Transform", "start_sec": 3.0, "end_sec": 3.5,
        "bg_mode": "HALFTONE", "bg_col": "#FF006E", "dot_col": "#FFE600",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "VIEWFINDER", "hud_info": ("WARNING: SYNAPSE OVERDRIVE", "ISO 12800 / 1/4000s / 50mm", "00:00:03:00"),
        "lens": 50.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.055, "glare": 1.0, "shake": True},
    },
    {
        "id": "S05_TRANS_04", "section": "02_Transform", "start_sec": 3.5, "end_sec": 4.0,
        "bg_mode": "VOID", "bg_col": "#050505", "dot_col": "#FFFFFF",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "VIEWFINDER", "hud_info": ("ISO MAX / OVERFLOW", "CRITICAL SYNC", "00:00:03:29"),
        "lens": 24.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.08, "glare": 2.2, "zoom_blur": True},
    },
    {
        "id": "S06_DROP1_BLAST", "section": "03_Drop1_Exploded", "start_sec": 4.0, "end_sec": 5.0,
        "bg_mode": "GRID", "bg_col": "#FFD600", "dot_col": "#0A1931",
        "z1_text": "X-09", "z1_style": "GHOST_DARK",
        "hud_mode": "EXPLODE_AXIS", "lens": 70.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.03, "glare": 0.7},
    },
    {
        "id": "S07_DROP1_TWIST_CALLOUT", "section": "03_Drop1_Exploded", "start_sec": 5.0, "end_sec": 6.5,
        "bg_mode": "GRID", "bg_col": "#FFD600", "dot_col": "#0A1931",
        "z1_text": "X-09", "z1_style": "GHOST_DARK",
        "hud_mode": "CALLOUTS", "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.01, "glare": 0.85},
    },
    {
        "id": "S08_MONTAGE_01", "section": "04_Montage_And_Split", "start_sec": 6.5, "end_sec": 7.0,
        "bg_mode": "HALFTONE", "bg_col": "#00F0FF", "dot_col": "#FF007A",
        "z1_text": "F", "z1_style": "WHITE",
        "hud_mode": "MACRO_TAG", "hud_info": ("MACRO_01 // APERTURE", "", ""),
        "lens": 180.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.02, "glare": 0.7, "whip": True},
    },
    {
        "id": "S09_MONTAGE_02", "section": "04_Montage_And_Split", "start_sec": 7.0, "end_sec": 7.5,
        "bg_mode": "HALFTONE", "bg_col": "#7B00FF", "dot_col": "#CCFF00",
        "z1_text": "L", "z1_style": "WHITE",
        "hud_mode": "MACRO_TAG", "hud_info": ("MACRO_02 // OIS_BIO", "", ""),
        "lens": 150.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.025, "glare": 1.1, "whip": True},
    },
    {
        "id": "S10_MONTAGE_03", "section": "04_Montage_And_Split", "start_sec": 7.5, "end_sec": 8.0,
        "bg_mode": "HALFTONE", "bg_col": "#FF5500", "dot_col": "#0022CC",
        "z1_text": "U", "z1_style": "WHITE",
        "hud_mode": "MACRO_TAG", "hud_info": ("MACRO_03 // TITANIUM", "", ""),
        "lens": 120.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.015, "glare": 0.7, "whip": True},
    },
    {
        "id": "S11_MONTAGE_04", "section": "04_Montage_And_Split", "start_sec": 8.0, "end_sec": 8.5,
        "bg_mode": "HALFTONE", "bg_col": "#00FF66", "dot_col": "#0A0A0A",
        "z1_text": "I", "z1_style": "WHITE",
        "hud_mode": "MACRO_TAG", "hud_info": ("MACRO_04 // MEMORY_REEL", "", ""),
        "lens": 100.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.015, "glare": 0.75, "whip": True},
    },
    {
        "id": "S12_MONTAGE_05", "section": "04_Montage_And_Split", "start_sec": 8.5, "end_sec": 9.0,
        "bg_mode": "HALFTONE", "bg_col": "#FF0055", "dot_col": "#FFFFFF",
        "z1_text": "D", "z1_style": "WHITE",
        "hud_mode": "MACRO_TAG", "hud_info": ("SYNCING...", "", ""),
        "lens": 135.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.03, "glare": 1.3, "whip": True},
    },
    {
        "id": "S13_SPLIT_QUAD", "section": "04_Montage_And_Split", "start_sec": 9.0, "end_sec": 10.0,
        "bg_mode": "VOID", "bg_col": "#08080A", "dot_col": "#222222",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "QUAD_COUNTER", "lens": 50.0, "outfit": "QUAD",
        "vfx": {"ca": 0.02, "glare": 0.8},
    },
    {
        "id": "S14_REBUILD", "section": "05_Rebuild", "start_sec": 10.0, "end_sec": 11.0,
        "bg_mode": "GRID", "bg_col": "#0B0B0B", "dot_col": "#2A2A2E",
        "z1_text": "REASSEMBLED", "z1_style": "GREY_SERIF",
        "hud_mode": "CAUTION_X", "lens": 65.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.04, "glare": 1.2, "shake": True},
    },
    {
        "id": "S15_BREAKDOWN_01", "section": "06_Breakdown", "start_sec": 11.0, "end_sec": 12.0,
        "bg_mode": "VOID", "bg_col": "#050608", "dot_col": "#050608",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "SUBTITLE", "hud_info": ("Do prosthetic eyes dream of rain?", "义眼也会做梦吗？", ""),
        "lens": 135.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.0, "glare": 0.35},
    },
    {
        "id": "S16_BREAKDOWN_02", "section": "06_Breakdown", "start_sec": 12.0, "end_sec": 13.0,
        "bg_mode": "VOID", "bg_col": "#07090C", "dot_col": "#07090C",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "SUBTITLE", "hud_info": ("In the gap between zero and one.", "在零与一的缝隙里。", ""),
        "lens": 200.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.002, "glare": 0.55},
    },
    {
        "id": "S17_BREAKDOWN_03", "section": "06_Breakdown", "start_sec": 13.0, "end_sec": 14.0,
        "bg_mode": "VOID", "bg_col": "#060A12", "dot_col": "#060A12",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "SUBTITLE", "hud_info": ("It remembers a rainy night in 1995.", "它记住的，是 1995 年的雨夜。", ""),
        "lens": 160.0, "outfit": "TEAR_DIORAMA",
        "vfx": {"ca": 0.005, "glare": 0.7},
    },
    {
        "id": "S18_BREAKDOWN_04", "section": "06_Breakdown", "start_sec": 14.0, "end_sec": 15.0,
        "bg_mode": "VOID", "bg_col": "#040507", "dot_col": "#040507",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "SUBTITLE", "hud_info": ("MEMORY REBOOTING...", "記憶、再生中。", ""),
        "lens": 100.0, "outfit": "TEAR_SHATTER",
        "vfx": {"ca": 0.01, "glare": 1.3},
    },
    {
        "id": "S19_RISER_BURST_01", "section": "07_Riser_Burst", "start_sec": 15.0, "end_sec": 15.3333,
        "bg_mode": "HALFTONE", "bg_col": "#FFE600", "dot_col": "#0D0D0D",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "BURST", "hud_info": ("01/06", "SHUTTER_BURST", ""),
        "lens": 100.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.02, "glare": 1.2, "strobe": True},
    },
    {
        "id": "S20_RISER_BURST_02", "section": "07_Riser_Burst", "start_sec": 15.3333, "end_sec": 15.6667,
        "bg_mode": "HALFTONE", "bg_col": "#FF0055", "dot_col": "#0038FF",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "BURST", "hud_info": ("02/06", "SHUTTER_BURST", ""),
        "lens": 120.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.025, "glare": 0.9},
    },
    {
        "id": "S21_RISER_BURST_03", "section": "07_Riser_Burst", "start_sec": 15.6667, "end_sec": 16.0,
        "bg_mode": "HALFTONE", "bg_col": "#0044FF", "dot_col": "#FFFFFF",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "BURST", "hud_info": ("03/06", "SHUTTER_BURST", ""),
        "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.03, "glare": 0.9},
    },
    {
        "id": "S22_RISER_BURST_04", "section": "07_Riser_Burst", "start_sec": 16.0, "end_sec": 16.3333,
        "bg_mode": "HALFTONE", "bg_col": "#00FF44", "dot_col": "#0D0D0D",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "BURST", "hud_info": ("04/06", "SHUTTER_BURST", ""),
        "lens": 150.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.035, "glare": 1.4},
    },
    {
        "id": "S23_RISER_BURST_05", "section": "07_Riser_Burst", "start_sec": 16.3333, "end_sec": 16.6667,
        "bg_mode": "HALFTONE", "bg_col": "#FF3300", "dot_col": "#FFE600",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "BURST", "hud_info": ("05/06", "SHUTTER_BURST", ""),
        "lens": 180.0, "outfit": "TITANIUM", "dutch_deg": 10.0,
        "vfx": {"ca": 0.035, "glare": 1.3},
    },
    {
        "id": "S24_RISER_BURST_06", "section": "07_Riser_Burst", "start_sec": 16.6667, "end_sec": 17.0,
        "bg_mode": "HALFTONE", "bg_col": "#FFFFFF", "dot_col": "#FF2A00",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "BURST", "hud_info": ("06/06", "MATCH_ANCHOR", ""),
        "lens": 50.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.02, "glare": 1.0},
    },
    {
        "id": "S25_OUTFIT_01", "section": "07_Riser_Outfit", "start_sec": 17.0, "end_sec": 17.75,
        "bg_mode": "HALFTONE", "bg_col": "#FF4D00", "dot_col": "#141414",
        "z1_text": "TACTICAL", "z1_style": "WHITE",
        "hud_mode": "OUTFIT", "hud_info": ("OUTFIT 01/04 // BATOU-SPEC", "WEIGHT: 48g | ZOOM: 120X", ""),
        "lens": 50.0, "outfit": "TACTICAL",
        "vfx": {"ca": 0.015, "glare": 0.7},
    },
    {
        "id": "S26_OUTFIT_02", "section": "07_Riser_Outfit", "start_sec": 17.75, "end_sec": 18.5,
        "bg_mode": "HALFTONE", "bg_col": "#E60012", "dot_col": "#FFD700",
        "z1_text": "KINTSUGI", "z1_style": "GOLD",
        "hud_mode": "OUTFIT", "hud_info": ("OUTFIT 02/04 // KINTSUGI-EDITION", "GLAZE: SONG-CELADON | CORE: BRASS", ""),
        "lens": 50.0, "outfit": "KINTSUGI",
        "vfx": {"ca": 0.01, "glare": 0.9},
    },
    {
        "id": "S27_OUTFIT_03", "section": "07_Riser_Outfit", "start_sec": 18.5, "end_sec": 19.25,
        "bg_mode": "HALFTONE", "bg_col": "#FF33CC", "dot_col": "#00FFFF",
        "z1_text": "Y2K-PET", "z1_style": "WHITE",
        "hud_mode": "OUTFIT", "hud_info": ("OUTFIT 03/04 // GUMMY-LCD", "OS: 8-BIT HEARTBEAT | SUGAR: 0%", ""),
        "lens": 50.0, "outfit": "GUMMY",
        "vfx": {"ca": 0.02, "glare": 1.0},
    },
    {
        "id": "S28_OUTFIT_04", "section": "07_Riser_Outfit", "start_sec": 19.25, "end_sec": 20.0,
        "bg_mode": "HALFTONE", "bg_col": "#004D26", "dot_col": "#B8FF00",
        "z1_text": "ORGANIC", "z1_style": "WHITE",
        "hud_mode": "OUTFIT", "hud_info": ("OUTFIT 04/04 // AMBER-SPORE", "LINK: MYCELIUM NET | BIO-SYNC 100%", ""),
        "lens": 50.0, "outfit": "AMBER",
        "vfx": {"ca": 0.02, "glare": 1.1},
    },
    {
        "id": "S29_GLITCH_VHS", "section": "07_Riser_Glitch", "start_sec": 20.0, "end_sec": 21.5,
        "bg_mode": "VHS", "bg_col": "#120420", "dot_col": "#00FF88",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "VHS", "hud_info": ("PLAY > SP 00:20:00", "SIGNAL_LOST // ENTERING_THE_NET", ""),
        "lens": 24.0, "outfit": "GLITCH_CYCLE",
        "vfx": {"ca": 0.12, "glare": 1.6, "shake": True},
    },
    {
        "id": "S30_PRE_DROP_VOID", "section": "07_Riser_PreDrop_Breath", "start_sec": 21.5, "end_sec": 22.0,
        "bg_mode": "VOID", "bg_col": "#000000", "dot_col": "#000000",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "PRE_DROP", "hud_info": ("OPEN YOUR EYES", "", ""),
        "lens": 50.0, "outfit": "PINPOINT",
        "vfx": {"ca": 0.0, "glare": 2.5},
    },
    {
        "id": "S31_DREAMSCAPE_01", "section": "08_Drop2_Dreamscape", "start_sec": 22.0, "end_sec": 24.5,
        "bg_mode": "DREAMSCAPE", "bg_col": "#E8F7F7", "dot_col": "#FFD6EC",
        "z1_text": "THE NET IS VAST", "z1_style": "SILVER_3D",
        "hud_mode": "DREAM_TAG", "hud_info": ("DREAMCORE // INF", "", ""),
        "lens": 12.0, "outfit": "DREAMSCAPE",
        "vfx": {"ca": 0.015, "glare": 0.9},
    },
    {
        "id": "S32_DREAMSCAPE_02", "section": "08_Drop2_Dreamscape", "start_sec": 24.5, "end_sec": 27.0,
        "bg_mode": "DREAMSCAPE", "bg_col": "#E8F7F7", "dot_col": "#FFD6EC",
        "z1_text": "AND INFINITE", "z1_style": "SILVER_3D",
        "hud_mode": "DREAM_LOCK", "hud_info": ("DREAMCORE // LOCK", "", ""),
        "lens": 12.0, "outfit": "DREAMSCAPE_STARE",
        "vfx": {"ca": 0.035, "glare": 1.25},
    },
    {
        "id": "S33_TURNTABLE_01", "section": "08_Turntable", "start_sec": 27.0, "end_sec": 28.0,
        "bg_mode": "STUDIO", "bg_col": "#EAECEF", "dot_col": "#C5CCD6",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "TURNTABLE_1", "hud_info": ("[01] MK-IX THERMAL-X", "", ""),
        "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.005, "glare": 0.55},
    },
    {
        "id": "S34_TURNTABLE_02", "section": "08_Turntable", "start_sec": 28.0, "end_sec": 29.0,
        "bg_mode": "STUDIO", "bg_col": "#EAECEF", "dot_col": "#C5CCD6",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "TURNTABLE_2", "hud_info": ("[02] 0.01ms GHOST-LINK", "", ""),
        "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.005, "glare": 0.6},
    },
    {
        "id": "S35_TURNTABLE_03", "section": "08_Turntable", "start_sec": 29.0, "end_sec": 30.0,
        "bg_mode": "STUDIO_TO_HOOK", "bg_col": "#EAECEF", "dot_col": "#FF2A00",
        "z1_text": "", "z1_style": "NONE",
        "hud_mode": "TURNTABLE_3", "hud_info": ("[03] DREAM-FILTER", "", ""),
        "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.006, "glare": 0.65},
    },
    {
        "id": "S36_CTA_LOOP", "section": "08_CTA_Loop_Closure", "start_sec": 30.0, "end_sec": 33.0,
        "bg_mode": "HALFTONE", "bg_col": "#FF2A00", "dot_col": "#B80028",
        "z1_text": "OPTIC-X09", "z1_style": "CHROME",
        "hud_mode": "CTA_LOOP", "hud_info": ("PRE-ORDER // 2029.09", "", ""),
        "lens": 85.0, "outfit": "TITANIUM",
        "vfx": {"ca": 0.004, "glare": 0.65},
    },
]


def compute_shot_frames(storyboard: List[Dict], fps: int = 30) -> None:
    """Assign exact gapless 1-indexed [start_frame, end_frame] to every shot."""
    for idx, shot in enumerate(storyboard):
        sf = int(round(shot["start_sec"] * fps)) + 1
        ef = int(round(shot["end_sec"] * fps))
        if idx > 0:
            sf = storyboard[idx - 1]["end_frame"] + 1
        if idx == len(storyboard) - 1:
            ef = PROJECT_META["total_frames"]
        shot["start_frame"] = sf
        shot["end_frame"] = max(sf, ef)


# =============================================================================
# 2. BLENDER VERSION COMPATIBILITY & MATH UTILITIES
# =============================================================================

BLENDER_VERSION = bpy.app.version


def hex_to_linear_rgba(hex_str: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    """Convert #RRGGBB sRGB hex color to linear RGBA for Blender shader nodes."""
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))

    def srgb_to_lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b), alpha)


def set_bsdf_input(bsdf, names: Tuple[str, ...], value) -> None:
    """Version-safe Principled BSDF socket setter (Blender 3.6 vs 4.x)."""
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return


def get_bsdf_input(bsdf, names: Tuple[str, ...]):
    for name in names:
        if name in bsdf.inputs:
            return bsdf.inputs[name]
    return None


def set_material_blend(mat, transparent: bool = False) -> None:
    """Configure alpha transparency cleanly across EEVEE & EEVEE Next."""
    if not transparent:
        return
    if hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    if hasattr(mat, "shadow_method"):
        mat.shadow_method = "NONE"
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"


def ensure_collection(name: str, parent=None):
    if name in bpy.data.collections:
        col = bpy.data.collections[name]
    else:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def link_to_collection(obj, col) -> None:
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def set_smooth(obj) -> None:
    if obj.type != "MESH" or not obj.data.polygons:
        return
    vals = [True] * len(obj.data.polygons)
    obj.data.polygons.foreach_set("use_smooth", vals)


def key_hide(obj, frame: int, hidden: bool) -> None:
    """Keyframe both viewport and render visibility with CONSTANT interpolation."""
    obj.hide_viewport = hidden
    obj.hide_render = hidden
    obj.keyframe_insert(data_path="hide_viewport", frame=frame)
    obj.keyframe_insert(data_path="hide_render", frame=frame)


def set_interpolation_constant(obj, data_paths: Tuple[str, ...]) -> None:
    if not obj.animation_data or not obj.animation_data.action:
        return
    for fc in obj.animation_data.action.fcurves:
        if fc.data_path in data_paths:
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"


def set_interpolation_bezier(obj, data_paths: Optional[Tuple[str, ...]] = None) -> None:
    if not obj.animation_data or not obj.animation_data.action:
        return
    for fc in obj.animation_data.action.fcurves:
        if data_paths is None or fc.data_path in data_paths:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"


def reset_scene() -> None:
    """Clear default objects, meshes, materials, and orphaned data blocks."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


# =============================================================================
# 3. PROCEDURAL MATERIAL LIBRARY
# =============================================================================

class MaterialLibrary:
    """Creates and stores all PBR, translucent, emissive, and surreal shaders."""

    def __init__(self):
        self.mats: Dict[str, bpy.types.Material] = {}

    def build_all(self) -> Dict[str, bpy.types.Material]:
        self.mats["sapphire"] = self._make_sapphire()
        self.mats["titanium"] = self._make_titanium()
        self.mats["tungsten"] = self._make_metal("Mat_Tungsten", "#3A3F47", 0.95, 0.28)
        self.mats["carbon"] = self._make_carbon()
        self.mats["gold_24k"] = self._make_metal("Mat_Gold24K", "#F5C242", 1.0, 0.14)
        self.mats["chrome"] = self._make_metal("Mat_Chrome", "#E8EEF5", 1.0, 0.05)
        self.mats["sclera"] = self._make_sclera()
        self.mats["iris_amber"] = self._make_iris_amber()
        self.mats["ar_lens"] = self._make_ar_lens()
        self.mats["aperture_blade"] = self._make_metal("Mat_ApertureBlade", "#16181D", 0.92, 0.24)
        self.mats["led_ring"] = self._make_emissive("Mat_LED_Ring", "#FF1A1A", 0.2)
        self.mats["ois_glass"] = self._make_glass("Mat_OIS_Glass", "#D8FAFF", 1.48, 0.02)
        self.mats["jellyfish"] = self._make_jellyfish()
        self.mats["film_amber"] = self._make_film_amber()
        self.mats["bio_silicone"] = self._make_glass("Mat_BioSilicone", "#FFD6EB", 1.41, 0.22)
        self.mats["arc_blue"] = self._make_emissive("Mat_ArcBlue", "#00F0FF", 18.0)

        # Surreal Twist #2: Breakdown Teardrop + 1995 Laundromat + Binary Dust
        self.mats["mercury_tear"] = self._make_mercury_tear()
        self.mats["laundromat_glow"] = self._make_emissive("Mat_LaundromatGlow", "#FFB347", 6.5)
        self.mats["laundromat_wall"] = self._make_metal("Mat_LaundromatWall", "#2B3A42", 0.1, 0.6)
        self.mats["cat_silhouette"] = self._make_metal("Mat_CatSilhouette", "#D97A36", 0.0, 0.75)
        self.mats["binary_green"] = self._make_emissive("Mat_BinaryGreen", "#00FF88", 12.0)

        # Surreal Twist #3: Outfits 01–04
        self.mats["tactical_olive"] = self._make_metal("Mat_TacticalOlive", "#3F4A36", 0.35, 0.55)
        self.mats["tactical_rubber"] = self._make_metal("Mat_TacticalRubber", "#181A1C", 0.05, 0.72)
        self.mats["kintsugi_porcelain"] = self._make_kintsugi()
        self.mats["antique_brass"] = self._make_metal("Mat_AntiqueBrass", "#B88A38", 0.96, 0.26)
        self.mats["gummy_lime"] = self._make_gummy("Mat_GummyLime", "#88FF22")
        self.mats["gummy_pink"] = self._make_gummy("Mat_GummyPink", "#FF55CC")
        self.mats["tamagotchi_lcd"] = self._make_tamagotchi_lcd()
        self.mats["amber_resin"] = self._make_amber_resin()
        self.mats["mycelium_glow"] = self._make_emissive("Mat_MyceliumGlow", "#C8FF33", 8.0)
        self.mats["moth_iridescent"] = self._make_moth_iridescent()

        # Quad Split Shaders (S13)
        self.mats["quad_thermal"] = self._make_thermal_shader()
        self.mats["quad_xray"] = self._make_xray_shader()
        self.mats["quad_nvg"] = self._make_nvg_shader()

        # Surreal Twist #4: Dreamscape Poolrooms
        self.mats["pool_tile"] = self._make_pool_tile()
        self.mats["pool_water"] = self._make_pool_water()
        self.mats["ceramic_plate"] = self._make_metal("Mat_CeramicPlate", "#F5F7FA", 0.0, 0.12)
        self.mats["stare_pupil"] = self._make_emissive("Mat_StarePupil", "#00F0FF", 10.0)

        # Typography & HUD Materials
        self.mats["hud_white"] = self._make_emissive("Mat_HUD_White", "#FFFFFF", 1.8)
        self.mats["hud_black"] = self._make_emissive("Mat_HUD_Black", "#08080A", 0.0)
        self.mats["hud_cyan"] = self._make_emissive("Mat_HUD_Cyan", "#00F0FF", 2.4)
        self.mats["hud_red"] = self._make_emissive("Mat_HUD_Red", "#FF1E38", 2.8)
        self.mats["hud_yellow"] = self._make_emissive("Mat_HUD_Yellow", "#FFD600", 2.0)
        self.mats["hud_orange"] = self._make_emissive("Mat_HUD_Orange", "#FF4D00", 2.2)
        self.mats["hud_green"] = self._make_emissive("Mat_HUD_Green", "#00FF66", 2.4)
        self.mats["hud_gold"] = self._make_metal("Mat_HUD_Gold", "#FFD700", 1.0, 0.12)
        self.mats["hud_grey"] = self._make_emissive("Mat_HUD_Grey", "#6A6E78", 0.6)
        self.mats["hud_chrome"] = self._make_metal("Mat_HUD_Chrome", "#DCE4F0", 1.0, 0.06)
        self.mats["caution_tape"] = self._make_caution_tape()
        self.mats["backdrop"] = self._make_backdrop_shader()
        return self.mats

    def _new_mat(self, name: str):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (400, 0)
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (0, 0)
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        return mat, nt, bsdf, out

    def _make_metal(self, name: str, hex_col: str, metallic: float, rough: float):
        mat, nt, bsdf, _ = self._new_mat(name)
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba(hex_col))
        set_bsdf_input(bsdf, ("Metallic",), metallic)
        set_bsdf_input(bsdf, ("Roughness",), rough)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.25)
        return mat

    def _make_emissive(self, name: str, hex_col: str, strength: float):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = hex_to_linear_rgba(hex_col)
        em.inputs["Strength"].default_value = strength
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        return mat

    def _make_glass(self, name: str, hex_col: str, ior: float, rough: float):
        mat, nt, bsdf, _ = self._new_mat(name)
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba(hex_col))
        set_bsdf_input(bsdf, ("Roughness",), rough)
        set_bsdf_input(bsdf, ("IOR",), ior)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.92)
        set_bsdf_input(bsdf, ("Alpha",), 0.35)
        set_material_blend(mat, transparent=True)
        return mat

    def _make_sapphire(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_SapphireCornea")
        set_bsdf_input(bsdf, ("Base Color",), (0.94, 0.98, 1.0, 1.0))
        set_bsdf_input(bsdf, ("IOR",), 1.77)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.96)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
        set_bsdf_input(bsdf, ("Alpha",), 0.22)
        # Subtle fingerprint micro-oil roughness map
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 18.0
        noise.inputs["Detail"].default_value = 6.0
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.35
        ramp.color_ramp.elements[0].color = (0.01, 0.01, 0.01, 1.0)
        ramp.color_ramp.elements[1].position = 0.75
        ramp.color_ramp.elements[1].color = (0.09, 0.09, 0.09, 1.0)
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
        set_material_blend(mat, transparent=True)
        return mat

    def _make_titanium(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_BrushedTitanium")
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba("#9BA4B0"))
        set_bsdf_input(bsdf, ("Metallic",), 0.98)
        set_bsdf_input(bsdf, ("Anisotropic",), 0.65)
        # Anisotropic brushed lines via stretched Noise
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (4.0, 60.0, 4.0)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 12.0
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (0.14, 0.14, 0.14, 1.0)
        ramp.color_ramp.elements[1].color = (0.28, 0.28, 0.28, 1.0)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
        return mat

    def _make_carbon(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_CarbonFiber")
        checker = nt.nodes.new("ShaderNodeTexChecker")
        checker.inputs["Scale"].default_value = 48.0
        checker.inputs["Color1"].default_value = hex_to_linear_rgba("#0E1014")
        checker.inputs["Color2"].default_value = hex_to_linear_rgba("#22262E")
        nt.links.new(checker.outputs["Color"], bsdf.inputs["Base Color"])
        set_bsdf_input(bsdf, ("Metallic",), 0.25)
        set_bsdf_input(bsdf, ("Roughness",), 0.32)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.8)
        return mat

    def _make_sclera(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_BionicSclera")
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba("#E4E9EE"))
        set_bsdf_input(bsdf, ("Roughness",), 0.08)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
        set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.18)
        return mat

    def _make_iris_amber(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_IrisAmber")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        grad = nt.nodes.new("ShaderNodeTexGradient")
        grad.gradient_type = "RADIAL"
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = "RINGS"
        wave.inputs["Scale"].default_value = 14.0
        wave.inputs["Distortion"].default_value = 5.5
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.15
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#3B1B05")
        e1 = ramp.color_ramp.elements.new(0.55)
        e1.color = hex_to_linear_rgba("#D97A18")
        ramp.color_ramp.elements[2].position = 0.9
        ramp.color_ramp.elements[2].color = hex_to_linear_rgba("#FFCC55")
        nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
        nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(ramp.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 0.65)
        set_bsdf_input(bsdf, ("Roughness",), 0.15)
        return mat

    def _make_ar_lens(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_AR_Coating")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.4
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#00FFAA")
        ramp.color_ramp.elements[1].color = hex_to_linear_rgba("#9933FF")
        nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        set_bsdf_input(bsdf, ("Roughness",), 0.03)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.85)
        set_bsdf_input(bsdf, ("Alpha",), 0.4)
        set_material_blend(mat, transparent=True)
        return mat

    def _make_jellyfish(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_GhostJellyfish")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.35
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#00F0FF")
        ramp.color_ramp.elements[1].color = hex_to_linear_rgba("#B026FF")
        nt.links.new(lw.outputs["Fresnel"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(ramp.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 6.5)
        set_bsdf_input(bsdf, ("Roughness",), 0.1)
        set_bsdf_input(bsdf, ("Alpha",), 0.65)
        set_material_blend(mat, transparent=True)
        return mat

    def _make_film_amber(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_35mmFilm")
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba("#8A4510"))
        set_bsdf_input(bsdf, ("Roughness",), 0.12)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.6)
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            em_col.default_value = hex_to_linear_rgba("#FF9A33")
        set_bsdf_input(bsdf, ("Emission Strength",), 0.45)
        return mat

    def _make_mercury_tear(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_MercuryTear")
        set_bsdf_input(bsdf, ("Base Color",), (0.92, 0.96, 1.0, 1.0))
        set_bsdf_input(bsdf, ("Metallic",), 0.45)
        set_bsdf_input(bsdf, ("Roughness",), 0.01)
        set_bsdf_input(bsdf, ("IOR",), 1.38)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.88)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
        return mat

    def _make_kintsugi(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_KintsugiPorcelain")
        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.feature = "DISTANCE_TO_EDGE"
        vor.inputs["Scale"].default_value = 9.0
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)  # Gold crack
        ramp.color_ramp.elements[1].position = 0.055
        ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)  # Celadon porcelain
        nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])

        mix_col = nt.nodes.new("ShaderNodeMix")
        mix_col.data_type = "RGBA"
        mix_col.inputs["A"].default_value = hex_to_linear_rgba("#9EC4BE")  # Song Celadon
        mix_col.inputs["B"].default_value = hex_to_linear_rgba("#FFD700")  # 24K Gold
        nt.links.new(ramp.outputs["Color"], mix_col.inputs["Factor"])
        nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Metallic"])

        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            em_col.default_value = hex_to_linear_rgba("#FFCC33")
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Strength"])
        set_bsdf_input(bsdf, ("Roughness",), 0.08)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
        return mat

    def _make_gummy(self, name: str, hex_col: str):
        mat, nt, bsdf, _ = self._new_mat(name)
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba(hex_col))
        set_bsdf_input(bsdf, ("Roughness",), 0.16)
        set_bsdf_input(bsdf, ("IOR",), 1.44)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.72)
        set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), 0.5)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.9)
        set_bsdf_input(bsdf, ("Alpha",), 0.75)
        set_material_blend(mat, transparent=True)
        return mat

    def _make_tamagotchi_lcd(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_TamagotchiLCD")
        checker = nt.nodes.new("ShaderNodeTexChecker")
        checker.inputs["Scale"].default_value = 18.0
        checker.inputs["Color1"].default_value = hex_to_linear_rgba("#8FA374")
        checker.inputs["Color2"].default_value = hex_to_linear_rgba("#1E2618")
        nt.links.new(checker.outputs["Color"], bsdf.inputs["Base Color"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(checker.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 1.4)
        set_bsdf_input(bsdf, ("Roughness",), 0.12)
        return mat

    def _make_amber_resin(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_AmberResin")
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba("#E07A00"))
        set_bsdf_input(bsdf, ("Roughness",), 0.06)
        set_bsdf_input(bsdf, ("IOR",), 1.54)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.82)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 1.0)
        set_bsdf_input(bsdf, ("Alpha",), 0.7)
        set_material_blend(mat, transparent=True)
        return mat

    def _make_moth_iridescent(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_MothIridescent")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.5
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#0088AA")
        e1 = ramp.color_ramp.elements.new(0.5)
        e1.color = hex_to_linear_rgba("#7722CC")
        ramp.color_ramp.elements[2].color = hex_to_linear_rgba("#D4AF37")
        nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        set_bsdf_input(bsdf, ("Metallic",), 0.85)
        set_bsdf_input(bsdf, ("Roughness",), 0.25)
        return mat

    def _make_thermal_shader(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_QuadThermal")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.45
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#12004A")
        e1 = ramp.color_ramp.elements.new(0.4)
        e1.color = hex_to_linear_rgba("#D6006B")
        e2 = ramp.color_ramp.elements.new(0.75)
        e2.color = hex_to_linear_rgba("#FF8800")
        ramp.color_ramp.elements[3].color = hex_to_linear_rgba("#FFF588")
        nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(ramp.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 2.5)
        return mat

    def _make_xray_shader(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_QuadXRay")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.3
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#030B1A")
        ramp.color_ramp.elements[1].color = hex_to_linear_rgba("#00F0FF")
        nt.links.new(lw.outputs["Fresnel"], ramp.inputs["Fac"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(ramp.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 3.0)
        set_bsdf_input(bsdf, ("Alpha",), 0.6)
        set_material_blend(mat, transparent=True)
        return mat

    def _make_nvg_shader(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_QuadNVG")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#021A08")
        ramp.color_ramp.elements[1].color = hex_to_linear_rgba("#33FF66")
        nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(ramp.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 2.2)
        return mat

    def _make_pool_tile(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_PoolTile")
        brick = nt.nodes.new("ShaderNodeTexBrick")
        brick.offset = 0.0
        brick.inputs["Scale"].default_value = 18.0
        brick.inputs["Mortar Size"].default_value = 0.04
        brick.inputs["Brick Width"].default_value = 0.5
        brick.inputs["Row Height"].default_value = 0.5
        brick.inputs["Color1"].default_value = hex_to_linear_rgba("#F2FAFA")
        brick.inputs["Color2"].default_value = hex_to_linear_rgba("#E4F4F5")
        brick.inputs["Mortar"].default_value = hex_to_linear_rgba("#8AC2C8")
        nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
        set_bsdf_input(bsdf, ("Roughness",), 0.14)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), 0.85)
        return mat

    def _make_pool_water(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_PoolWater")
        set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba("#7EE8F2"))
        set_bsdf_input(bsdf, ("Roughness",), 0.04)
        set_bsdf_input(bsdf, ("IOR",), 1.333)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), 0.85)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 6.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.08
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        return mat

    def _make_caution_tape(self):
        mat, nt, bsdf, _ = self._new_mat("Mat_CautionTape")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(45.0))
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.inputs["Scale"].default_value = 6.0
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = hex_to_linear_rgba("#050505")
        ramp.color_ramp.elements[1].position = 0.5
        ramp.color_ramp.elements[1].color = hex_to_linear_rgba("#FFD600")
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])
        nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
        em_col = get_bsdf_input(bsdf, ("Emission Color", "Emission"))
        if em_col:
            nt.links.new(ramp.outputs["Color"], em_col)
        set_bsdf_input(bsdf, ("Emission Strength",), 1.6)
        return mat

    def _make_backdrop_shader(self):
        """
        Master procedural backdrop shader supporting:
        - 45° rotated Halftone Dot Matrix with 120 BPM beat-pulse radius
        - Drafting Grid (for Drop 1 Exploded & Rebuild)
        - Solid / Studio Gradient / Void
        Controlled via named Value / RGB nodes keyframed per shot.
        """
        mat = bpy.data.materials.new(name="Mat_PopBackdrop")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()

        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (800, 0)
        em = nt.nodes.new("ShaderNodeEmission")
        em.location = (580, 0)
        em.inputs["Strength"].default_value = 1.0

        tc = nt.nodes.new("ShaderNodeTexCoord")
        tc.location = (-800, 0)

        # 45-degree rotated coordinates for halftone dot matrix
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.location = (-600, 120)
        mp.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(45.0))
        mp.inputs["Scale"].default_value = (1.0, 1.0, 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.name = "HalftoneVoronoi"
        vor.location = (-360, 140)
        vor.inputs["Scale"].default_value = 26.0
        vor.inputs["Randomness"].default_value = 0.0  # Perfect regular dot grid
        nt.links.new(mp.outputs["Vector"], vor.inputs["Vector"])

        # Beat-pulsed dot radius threshold (keyframed every beat!)
        radius_val = nt.nodes.new("ShaderNodeValue")
        radius_val.name = "DotRadius"
        radius_val.location = (-360, -40)
        radius_val.outputs[0].default_value = 0.24

        dot_cmp = nt.nodes.new("ShaderNodeMath")
        dot_cmp.operation = "LESS_THAN"
        dot_cmp.location = (-140, 120)
        nt.links.new(vor.outputs["Distance"], dot_cmp.inputs[0])
        nt.links.new(radius_val.outputs[0], dot_cmp.inputs[1])

        # Drafting grid pattern (mode = 1.0)
        brick = nt.nodes.new("ShaderNodeTexBrick")
        brick.location = (-360, -240)
        brick.offset = 0.0
        brick.inputs["Scale"].default_value = 24.0
        brick.inputs["Mortar Size"].default_value = 0.035
        brick.inputs["Brick Width"].default_value = 0.5
        brick.inputs["Row Height"].default_value = 0.5
        brick.inputs["Color1"].default_value = (0.0, 0.0, 0.0, 1.0)
        brick.inputs["Color2"].default_value = (0.0, 0.0, 0.0, 1.0)
        brick.inputs["Mortar"].default_value = (1.0, 1.0, 1.0, 1.0)
        nt.links.new(tc.outputs["UV"], brick.inputs["Vector"])

        # Pattern selector: 0 = halftone, 1 = grid
        pattern_mode = nt.nodes.new("ShaderNodeValue")
        pattern_mode.name = "PatternMode"
        pattern_mode.location = (-140, -140)
        pattern_mode.outputs[0].default_value = 0.0

        # Pattern opacity (0 = solid void, 1 = full halftone/grid, 0.1 = studio subtle)
        pattern_mix_val = nt.nodes.new("ShaderNodeValue")
        pattern_mix_val.name = "PatternOpacity"
        pattern_mix_val.location = (80, -220)
        pattern_mix_val.outputs[0].default_value = 1.0

        pat_select = nt.nodes.new("ShaderNodeMix")
        pat_select.data_type = "FLOAT"
        pat_select.location = (80, 40)
        nt.links.new(pattern_mode.outputs[0], pat_select.inputs["Factor"])
        nt.links.new(dot_cmp.outputs["Value"], pat_select.inputs["A"])
        nt.links.new(brick.outputs["Fac"], pat_select.inputs["B"])

        pat_mul = nt.nodes.new("ShaderNodeMath")
        pat_mul.operation = "MULTIPLY"
        pat_mul.location = (240, 20)
        nt.links.new(pat_select.outputs["Result"], pat_mul.inputs[0])
        nt.links.new(pattern_mix_val.outputs[0], pat_mul.inputs[1])

        bg_rgb = nt.nodes.new("ShaderNodeRGB")
        bg_rgb.name = "BgColor"
        bg_rgb.location = (120, 260)
        bg_rgb.outputs[0].default_value = hex_to_linear_rgba("#FF2A00")

        dot_rgb = nt.nodes.new("ShaderNodeRGB")
        dot_rgb.name = "DotColor"
        dot_rgb.location = (120, -400)
        dot_rgb.outputs[0].default_value = hex_to_linear_rgba("#B80028")

        col_mix = nt.nodes.new("ShaderNodeMix")
        col_mix.data_type = "RGBA"
        col_mix.location = (400, 60)
        nt.links.new(pat_mul.outputs["Value"], col_mix.inputs["Factor"])
        nt.links.new(bg_rgb.outputs[0], col_mix.inputs["A"])
        nt.links.new(dot_rgb.outputs[0], col_mix.inputs["B"])

        nt.links.new(col_mix.outputs["Result"], em.inputs["Color"])
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        return mat


# =============================================================================
# 4. PROCEDURAL 3D GEOMETRY BUILDERS
# =============================================================================

def create_mesh_object(name: str, bm: bmesh.types.BMesh, col, mat=None, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_to_collection(obj, col)
    set_smooth(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def make_uv_sphere(name: str, radius: float, segs: int, rings: int, col, mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    return create_mesh_object(name, bm, col, mat, parent)


def make_cylinder(name: str, radius: float, depth: float, segs: int, col, mat=None, parent=None, rot_x: float = math.pi / 2):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=radius, radius2=radius, depth=depth,
        matrix=Matrix.Rotation(rot_x, 4, "X"),
    )
    return create_mesh_object(name, bm, col, mat, parent)


def make_torus_ring(name: str, major_r: float, minor_r: float, segs: int, col, mat=None, parent=None):
    """Build a torus ring aligned facing -Y (optical axis = Y)."""
    bm = bmesh.new()
    minor_segs = 18
    rings = []
    for i in range(segs):
        theta = 2.0 * math.pi * i / segs
        cx = math.cos(theta) * major_r
        cz = math.sin(theta) * major_r
        ring_verts = []
        for j in range(minor_segs):
            phi = 2.0 * math.pi * j / minor_segs
            r_local = major_r + math.cos(phi) * minor_r
            vx = math.cos(theta) * r_local
            vz = math.sin(theta) * r_local
            vy = math.sin(phi) * minor_r
            ring_verts.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring_verts)
    for i in range(segs):
        r1 = rings[i]
        r2 = rings[(i + 1) % segs]
        for j in range(minor_segs):
            j2 = (j + 1) % minor_segs
            bm.faces.new((r1[j], r2[j], r2[j2], r1[j2]))
    return create_mesh_object(name, bm, col, mat, parent)


def make_box(name: str, size: Tuple[float, float, float], col, mat=None, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size[0], size[1], size[2], 1.0)))
    return create_mesh_object(name, bm, col, mat, parent)


def make_text_3d(name: str, body: str, size: float, col, mat, parent=None, align_x="CENTER", align_y="CENTER", extrude: float = 0.02):
    curve = bpy.data.curves.new(name + "_FontCurve", type="FONT")
    curve.body = body
    curve.size = size
    curve.align_x = align_x
    curve.align_y = align_y
    curve.extrude = extrude
    curve.bevel_depth = extrude * 0.15 if extrude > 0 else 0.0
    obj = bpy.data.objects.new(name, curve)
    link_to_collection(obj, col)
    obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


class OpticX09Rig:
    """
    7-Layer Explodable Cybernetic Eye Rig (OPTIC-X09).
    Optical axis: -Y faces the camera; +Y goes toward rear neural interface.
    """

    def __init__(self, mats: Dict[str, bpy.types.Material]):
        self.mats = mats
        self.col = ensure_collection("01_Hero_OPTIC_X09")
        self.root = bpy.data.objects.new("OPTIC_X09_ROOT", None)
        self.root.empty_display_type = "SPHERE"
        link_to_collection(self.root, self.col)

        self.spin = bpy.data.objects.new("OPTIC_X09_SPIN", None)
        self.spin.parent = self.root
        link_to_collection(self.spin, self.col)

        self.layers: Dict[str, bpy.types.Object] = {}
        self.petals: List[bpy.types.Object] = []
        self.blades: List[bpy.types.Object] = []
        self.pins: List[bpy.types.Object] = []
        self.eyelids: List[bpy.types.Object] = []
        self.outfits: Dict[str, List[bpy.types.Object]] = {}
        self.jelly_parts: List[bpy.types.Object] = []
        self.film_spools: List[bpy.types.Object] = []
        self.teardrop: Optional[bpy.types.Object] = None
        self.teardrop_diorama: List[bpy.types.Object] = []
        self.binary_particles: List[bpy.types.Object] = []
        self.led_ring: Optional[bpy.types.Object] = None
        self.arc_sparks: List[bpy.types.Object] = []
        self.pinpoint_orb: Optional[bpy.types.Object] = None

    def build(self) -> None:
        self._build_layer1_cornea_and_shell()
        self._build_layer2_titanium_ring_and_gear()
        self._build_layer3_aperture_and_barrel()
        self._build_layer4_ghost_jellyfish_ois()
        self._build_layer5_35mm_memory_reel()
        self._build_layer6_rear_chassis()
        self._build_layer7_neural_microneedles()
        self._build_breakdown_teardrop_and_diorama()
        self._build_surreal_outfits()
        self._build_pinpoint_orb()

    def _make_layer_empty(self, name: str, y_rest: float) -> bpy.types.Object:
        emp = bpy.data.objects.new(name, None)
        emp.parent = self.spin
        emp.location = (0.0, y_rest, 0.0)
        link_to_collection(emp, self.col)
        self.layers[name] = emp
        return emp

    def _build_layer1_cornea_and_shell(self) -> None:
        l1 = self._make_layer_empty("L1_Cornea_Shell", -0.55)
        # Sapphire cornea dome
        cornea = make_uv_sphere("L1_Sapphire_Cornea", 0.52, 48, 28, self.col, self.mats["sapphire"], l1)
        cornea.scale = (1.0, 0.55, 1.0)
        cornea.location = (0.0, -0.32, 0.0)

        # 4 Equatorial split-shell petals (S02 crack open, S04 fold back)
        for i in range(4):
            angle = math.radians(45.0 + i * 90.0)
            pivot = bpy.data.objects.new(f"L1_PetalPivot_{i}", None)
            pivot.parent = l1
            pivot.rotation_euler = (0.0, angle, 0.0)
            link_to_collection(pivot, self.col)

            petal = make_box(f"L1_ScleraPetal_{i}", (0.62, 0.65, 0.62), self.col, self.mats["sclera"], pivot)
            petal.location = (0.38, 0.25, 0.38)
            mod_sub = petal.modifiers.new("Subsurf", "SUBSURF")
            mod_sub.levels = 2
            mod_sub.render_levels = 2
            self.petals.append(pivot)

        # Mechanical eyelids (S15 slow blink, S36 subtle blink)
        for idx, sign in enumerate((1.0, -1.0)):
            lid_piv = bpy.data.objects.new(f"L1_EyelidPivot_{idx}", None)
            lid_piv.parent = l1
            lid_piv.location = (0.0, 0.1, 0.0)
            link_to_collection(lid_piv, self.col)
            lid = make_torus_ring(f"L1_Eyelid_{idx}", 0.96, 0.14, 36, self.col, self.mats["titanium"], lid_piv)
            lid.scale = (1.15, 0.85, 0.45)
            lid.location = (0.0, -0.35, sign * 0.78)
            self.eyelids.append(lid_piv)

    def _build_layer2_titanium_ring_and_gear(self) -> None:
        l2 = self._make_layer_empty("L2_Titanium_Orbital", -0.25)
        make_torus_ring("L2_Titanium_Ring", 0.92, 0.12, 64, self.col, self.mats["titanium"], l2)
        make_torus_ring("L2_Tungsten_Gear", 0.78, 0.07, 48, self.col, self.mats["tungsten"], l2)

        # Glowing micro-LED ring around iris (S22 red flare)
        self.led_ring = make_torus_ring("L2_LED_Ring", 0.64, 0.025, 48, self.col, self.mats["led_ring"], l2)
        self.led_ring.location = (0.0, -0.10, 0.0)

        # Side micro-engraving text for S10_MONTAGE_03
        engrave = make_text_3d(
            "L2_MicroEngrave", "MEGADOZE-2029 // S9", 0.085,
            self.col, self.mats["chrome"], l2, extrude=0.004
        )
        engrave.location = (0.98, 0.08, 0.0)
        engrave.rotation_euler = (math.radians(90.0), 0.0, math.radians(90.0))

    def _build_layer3_aperture_and_barrel(self) -> None:
        l3 = self._make_layer_empty("L3_Aperture_Barrel", -0.05)
        # Telescopic Batou-style lens barrel
        barrel = make_cylinder("L3_LensBarrel", 0.54, 0.45, 48, self.col, self.mats["aperture_blade"], l3)
        barrel.location = (0.0, -0.05, 0.0)
        # Amber bionic iris disc behind aperture
        iris = make_cylinder("L3_IrisAmber", 0.50, 0.04, 48, self.col, self.mats["iris_amber"], l3)
        iris.location = (0.0, -0.14, 0.0)
        # Multi-coated AR optical glass lenses
        for idx, dy in enumerate((-0.24, -0.10, 0.06)):
            lens = make_cylinder(f"L3_AR_Lens_{idx}", 0.42 - idx * 0.03, 0.03, 36, self.col, self.mats["ar_lens"], l3)
            lens.location = (0.0, dy, 0.0)

        # 9-Blade carbon-titanium mechanical iris
        for i in range(9):
            ang = 2.0 * math.pi * i / 9.0
            piv = bpy.data.objects.new(f"L3_BladePivot_{i}", None)
            piv.parent = l3
            piv.location = (math.cos(ang) * 0.44, -0.22, math.sin(ang) * 0.44)
            piv.rotation_euler = (0.0, -ang, 0.0)
            link_to_collection(piv, self.col)

            blade = make_box(f"L3_Blade_{i}", (0.34, 0.015, 0.16), self.col, self.mats["aperture_blade"], piv)
            blade.location = (-0.15, 0.0, 0.06)
            self.blades.append(piv)

    def _build_layer4_ghost_jellyfish_ois(self) -> None:
        """Surreal Twist #1: Ghost-Fluid OIS glass sphere containing a bioluminescent robo-jellyfish."""
        l4 = self._make_layer_empty("L4_GhostFluid_OIS", 0.18)
        make_uv_sphere("L4_OIS_GlassSphere", 0.46, 36, 24, self.col, self.mats["ois_glass"], l4)

        # Translucent glowing mechanical jellyfish bell
        bell = make_uv_sphere("L4_Jelly_Bell", 0.18, 24, 16, self.col, self.mats["jellyfish"], l4)
        bell.scale = (1.0, 0.72, 1.0)
        bell.location = (0.0, -0.02, 0.06)
        self.jelly_parts.append(bell)

        # 6 undulating bioluminescent tentacles
        for i in range(6):
            ang = 2.0 * math.pi * i / 6.0
            tent = make_cylinder(f"L4_Jelly_Tentacle_{i}", 0.014, 0.28, 10, self.col, self.mats["jellyfish"], l4, rot_x=0.0)
            tent.location = (math.cos(ang) * 0.09, math.sin(ang) * 0.06, -0.10)
            tent.rotation_euler = (math.radians(12.0 * math.sin(ang)), math.radians(12.0 * math.cos(ang)), 0.0)
            self.jelly_parts.append(tent)

        # Micro-bubbles suspended in dielectric fluid
        rng = random.Random(2029)
        for i in range(14):
            bub = make_uv_sphere(f"L4_Bubble_{i}", rng.uniform(0.012, 0.032), 12, 8, self.col, self.mats["ois_glass"], l4)
            bub.location = (rng.uniform(-0.28, 0.28), rng.uniform(-0.22, 0.22), rng.uniform(-0.26, 0.26))
            self.jelly_parts.append(bub)

    def _build_layer5_35mm_memory_reel(self) -> None:
        """Surreal Twist #1b: Vintage 35mm silver-halide memory film reel."""
        l5 = self._make_layer_empty("L5_35mm_MemoryReel", 0.42)
        for idx, x_off in enumerate((-0.24, 0.24)):
            spool = make_cylinder(f"L5_FilmSpool_{idx}", 0.20, 0.26, 28, self.col, self.mats["antique_brass"], l5, rot_x=0.0)
            spool.location = (x_off, 0.0, 0.0)
            self.film_spools.append(spool)
        # Translucent amber 35mm film strip bridging spools
        strip = make_box("L5_FilmStrip", (0.50, 0.012, 0.22), self.col, self.mats["film_amber"], l5)
        strip.location = (0.0, -0.16, 0.0)

    def _build_layer6_rear_chassis(self) -> None:
        l6 = self._make_layer_empty("L6_Rear_Chassis", 0.65)
        chassis = make_uv_sphere("L6_CarbonChassis", 0.78, 36, 20, self.col, self.mats["carbon"], l6)
        chassis.scale = (1.0, 0.65, 1.0)
        # Rear anodized liquid-cooling micro-pump nozzle (S21)
        nozzle = make_cylinder("L6_CoolantNozzle", 0.14, 0.28, 24, self.col, self.mats["titanium"], l6)
        nozzle.location = (0.0, 0.36, 0.0)

    def _build_layer7_neural_microneedles(self) -> None:
        """16x 24K gold neural direct-link microneedles that fan out like sea anemone tentacles."""
        l7 = self._make_layer_empty("L7_Neural_Needles", 0.88)
        for i in range(16):
            ang = 2.0 * math.pi * i / 16.0
            piv = bpy.data.objects.new(f"L7_PinPivot_{i}", None)
            piv.parent = l7
            piv.location = (math.cos(ang) * 0.32, 0.0, math.sin(ang) * 0.32)
            piv.rotation_euler = (0.0, -ang, 0.0)
            link_to_collection(piv, self.col)

            # Bio-silicone sheath + 24K gold needle tip
            make_cylinder(f"L7_Sheath_{i}", 0.028, 0.26, 10, self.col, self.mats["bio_silicone"], piv)
            pin = make_cylinder(f"L7_GoldPin_{i}", 0.015, 0.52, 10, self.col, self.mats["gold_24k"], piv)
            pin.location = (0.0, 0.22, 0.0)

            spark = make_uv_sphere(f"L7_ArcSpark_{i}", 0.032, 10, 8, self.col, self.mats["arc_blue"], piv)
            spark.location = (0.0, 0.49, 0.0)
            self.arc_sparks.append(spark)
            self.pins.append(piv)

    def _build_breakdown_teardrop_and_diorama(self) -> None:
        """Surreal Twist #2: Mercury-glass teardrop, 1995 rainy laundromat diorama, binary shatter dust."""
        col_bd = ensure_collection("02_Breakdown_1995")
        self.teardrop = make_uv_sphere("BD_MercuryTeardrop", 0.14, 32, 24, col_bd, self.mats["mercury_tear"], self.root)
        self.teardrop.scale = (0.82, 0.82, 1.25)
        self.teardrop.location = (0.0, -0.95, -0.58)

        # Miniature 1995 Showa Rainy-Night Laundromat reflected inside/behind teardrop (S17)
        dio_root = bpy.data.objects.new("BD_Laundromat_1995_Root", None)
        dio_root.location = (0.0, -0.82, -0.58)
        link_to_collection(dio_root, col_bd)
        self.teardrop_diorama.append(dio_root)

        room = make_box("BD_RoomBox", (0.52, 0.35, 0.32), col_bd, self.mats["laundromat_wall"], dio_root)
        room.location = (0.0, 0.16, 0.0)
        lamp = make_box("BD_WarmFluorescent", (0.36, 0.02, 0.025), col_bd, self.mats["laundromat_glow"], dio_root)
        lamp.location = (0.0, 0.06, 0.11)
        drum = make_torus_ring("BD_WasherDrum", 0.075, 0.015, 24, col_bd, self.mats["chrome"], dio_root)
        drum.location = (-0.11, 0.05, -0.04)
        # Stylized ginger-white stray cat silhouette on the rainy window sill
        cat_body = make_uv_sphere("BD_StrayCat_Body", 0.042, 16, 12, col_bd, self.mats["cat_silhouette"], dio_root)
        cat_body.scale = (1.3, 0.7, 0.85)
        cat_body.location = (0.10, 0.02, -0.07)
        cat_head = make_uv_sphere("BD_StrayCat_Head", 0.026, 14, 10, col_bd, self.mats["cat_silhouette"], dio_root)
        cat_head.location = (0.14, 0.01, -0.03)
        self.teardrop_diorama.extend([room, lamp, drum, cat_body, cat_head])

        # Shattered glowing green binary particles (S18)
        rng = random.Random(1995)
        for i in range(42):
            p = make_box(f"BD_BinParticle_{i}", (0.028, 0.028, 0.055), col_bd, self.mats["binary_green"])
            p.location = (rng.uniform(-0.7, 0.7), rng.uniform(-1.1, -0.6), rng.uniform(-1.2, -0.9))
            self.binary_particles.append(p)

    def _build_surreal_outfits(self) -> None:
        """Surreal Twist #3: 4 Cross-Dimensional Outfits anchored at exact origin (0,0,0)."""
        col_out = ensure_collection("03_Surreal_Outfits")

        # OUTFIT 01: Neo-Tokyo Tactical (Batou Heavy Binocular)
        o1_root = bpy.data.objects.new("OUTFIT_01_TACTICAL", None)
        o1_root.parent = self.spin
        link_to_collection(o1_root, col_out)
        o1_objs = [o1_root]
        o1_objs.append(make_uv_sphere("O1_OliveChassis", 0.92, 36, 24, col_out, self.mats["tactical_olive"], o1_root))
        for side in (-0.30, 0.30):
            tube = make_cylinder(f"O1_BatouTube_{side:+.1f}", 0.28, 0.95, 32, col_out, self.mats["titanium"], o1_root)
            tube.location = (side, -0.62, 0.0)
            o1_objs.append(tube)
            rim = make_torus_ring(f"O1_TubeRim_{side:+.1f}", 0.28, 0.035, 28, col_out, self.mats["tactical_rubber"], o1_root)
            rim.location = (side, -1.08, 0.0)
            o1_objs.append(rim)
        laser = make_box("O1_LaserPod", (0.22, 0.45, 0.22), col_out, self.mats["tactical_rubber"], o1_root)
        laser.location = (0.98, -0.25, 0.15)
        laser_dot = make_uv_sphere("O1_LaserEmitter", 0.05, 14, 10, col_out, self.mats["hud_red"], o1_root)
        laser_dot.location = (0.98, -0.49, 0.15)
        o1_objs.extend([laser, laser_dot])
        self.outfits["TACTICAL"] = o1_objs

        # OUTFIT 02: Song Kintsugi Porcelain + Antique Brass Compass Iris
        o2_root = bpy.data.objects.new("OUTFIT_02_KINTSUGI", None)
        o2_root.parent = self.spin
        link_to_collection(o2_root, col_out)
        o2_objs = [o2_root]
        o2_objs.append(make_uv_sphere("O2_CeladonBall", 0.95, 48, 32, col_out, self.mats["kintsugi_porcelain"], o2_root))
        brass_bezel = make_torus_ring("O2_CompassBezel", 0.56, 0.055, 48, col_out, self.mats["antique_brass"], o2_root)
        brass_bezel.location = (0.0, -0.82, 0.0)
        needle = make_box("O2_CompassNeedle", (0.06, 0.025, 0.88), col_out, self.mats["gold_24k"], o2_root)
        needle.location = (0.0, -0.88, 0.0)
        o2_objs.extend([brass_bezel, needle])
        self.outfits["KINTSUGI"] = o2_objs

        # OUTFIT 03: Y2K Translucent Gummy Tamagotchi + Monochrome Pixel LCD
        o3_root = bpy.data.objects.new("OUTFIT_03_GUMMY", None)
        o3_root.parent = self.spin
        link_to_collection(o3_root, col_out)
        o3_objs = [o3_root]
        shell_l = make_uv_sphere("O3_GummyShellLime", 0.96, 36, 24, col_out, self.mats["gummy_lime"], o3_root)
        shell_l.scale = (1.05, 0.92, 1.05)
        ring_p = make_torus_ring("O3_GummyRingPink", 0.72, 0.14, 36, col_out, self.mats["gummy_pink"], o3_root)
        ring_p.location = (0.0, -0.68, 0.0)
        lcd = make_box("O3_TamagotchiLCD", (0.82, 0.05, 0.72), col_out, self.mats["tamagotchi_lcd"], o3_root)
        lcd.location = (0.0, -0.88, 0.0)
        o3_objs.extend([shell_l, ring_p, lcd])
        self.outfits["GUMMY"] = o3_objs

        # OUTFIT 04: Amber Mycelium + Iridescent Moth-Scale Iris
        o4_root = bpy.data.objects.new("OUTFIT_04_AMBER", None)
        o4_root.parent = self.spin
        link_to_collection(o4_root, col_out)
        o4_objs = [o4_root]
        o4_objs.append(make_uv_sphere("O4_AmberSphere", 0.96, 40, 28, col_out, self.mats["amber_resin"], o4_root))
        moth_ring = make_torus_ring("O4_MothIris", 0.56, 0.11, 48, col_out, self.mats["moth_iridescent"], o4_root)
        moth_ring.location = (0.0, -0.78, 0.0)
        o4_objs.append(moth_ring)
        rng = random.Random(404)
        for i in range(18):
            strand = make_cylinder(f"O4_Mycelium_{i}", 0.016, 1.35, 8, col_out, self.mats["mycelium_glow"], o4_root)
            strand.rotation_euler = (rng.uniform(0, 3.14), rng.uniform(0, 3.14), rng.uniform(0, 3.14))
            o4_objs.append(strand)
        self.outfits["AMBER"] = o4_objs

    def _build_pinpoint_orb(self) -> None:
        """S30 Pre-Drop 0.5s Golden Breath: tiny glowing ice-blue pupil dot at exact center."""
        col_p = ensure_collection("04_PreDrop_Pinpoint")
        self.pinpoint_orb = make_uv_sphere("S30_PinpointPupil", 0.045, 24, 16, col_p, self.mats["arc_blue"])
        self.pinpoint_orb.location = (0.0, 0.0, 0.0)


# =============================================================================
# 5. QUAD SPLIT (S13) & DREAMSCAPE POOLROOMS CONVEYOR (S31–S32)
# =============================================================================

class SpecialEnvironments:
    def __init__(self, mats: Dict[str, bpy.types.Material]):
        self.mats = mats
        self.quad_objs: List[bpy.types.Object] = []
        self.dream_objs: List[bpy.types.Object] = []
        self.conveyor_eyes: List[bpy.types.Object] = []
        self.conveyor_plates: List[bpy.types.Object] = []

    def build_quad_split(self) -> None:
        """S13_SPLIT_QUAD: 4 eyes in a 15° diagonal quad grid with Thermal/XRay/NVG/PBR shaders."""
        col = ensure_collection("05_Quad_Split_S13")
        quad_root = bpy.data.objects.new("QUAD_SPLIT_ROOT", None)
        quad_root.rotation_euler = (0.0, math.radians(-15.0), 0.0)
        link_to_collection(quad_root, col)
        self.quad_objs.append(quad_root)

        configs = [
            ("Thermal", (-0.95, 0.0, 0.95), self.mats["quad_thermal"]),
            ("XRay", (0.95, 0.0, 0.95), self.mats["quad_xray"]),
            ("NVG", (-0.95, 0.0, -0.95), self.mats["quad_nvg"]),
            ("PBR", (0.95, 0.0, -0.95), self.mats["titanium"]),
        ]
        for label, pos, mat in configs:
            orb = make_uv_sphere(f"Quad_Eye_{label}", 0.58, 32, 20, col, mat, quad_root)
            orb.location = pos
            ring = make_torus_ring(f"Quad_Ring_{label}", 0.36, 0.05, 32, col, mat, orb)
            ring.location = (0.0, -0.52, 0.0)
            self.quad_objs.extend([orb, ring])

        # Black 15° diagonal divider bars
        bar_v = make_box("Quad_Divider_V", (0.06, 0.05, 5.5), col, self.mats["hud_black"], quad_root)
        bar_h = make_box("Quad_Divider_H", (5.5, 0.05, 0.06), col, self.mats["hud_black"], quad_root)
        bar_v.location = (0.0, -0.85, 0.0)
        bar_h.location = (0.0, -0.85, 0.0)
        self.quad_objs.extend([bar_v, bar_h])

    def build_dreamscape_poolrooms(self) -> None:
        """
        Surreal Twist #4 (S31–S32): Infinite Liminal Poolrooms + Escher Chrome Sushi Conveyor
        carrying bone-china saucers with diverse OPTIC-X09 variants that snap-stare at camera at 24.5s.
        """
        col = ensure_collection("06_Dreamscape_Poolrooms")
        root = bpy.data.objects.new("DREAMSCAPE_ROOT", None)
        link_to_collection(root, col)
        self.dream_objs.append(root)

        # Shallow reflective pool water plane
        water = make_box("Pool_WaterPlane", (46.0, 80.0, 0.05), col, self.mats["pool_water"], root)
        water.location = (0.0, 22.0, -1.6)
        self.dream_objs.append(water)

        # Tiled pool floor beneath water
        floor = make_box("Pool_TileFloor", (46.0, 80.0, 0.1), col, self.mats["pool_tile"], root)
        floor.location = (0.0, 22.0, -2.0)
        self.dream_objs.append(floor)

        # Repeating tiled poolroom arches receding into pastel fog
        for i in range(10):
            y_pos = -4.0 + i * 6.5
            for x_side in (-6.5, 6.5):
                pillar = make_box(f"Pool_Pillar_{i}_{x_side:+.0f}", (1.4, 1.4, 9.0), col, self.mats["pool_tile"], root)
                pillar.location = (x_side, y_pos, 2.5)
                self.dream_objs.append(pillar)
            beam = make_box(f"Pool_Beam_{i}", (14.4, 1.4, 1.4), col, self.mats["pool_tile"], root)
            beam.location = (0.0, y_pos, 7.2)
            self.dream_objs.append(beam)

        # Escher-style chrome revolving sushi conveyor track (oval loop)
        track = make_torus_ring("Sushi_ConveyorTrack", 5.2, 0.42, 72, col, self.mats["chrome"], root)
        track.rotation_euler = (math.radians(90.0), 0.0, 0.0)
        track.scale = (1.0, 1.85, 0.18)
        track.location = (0.0, 5.2, -0.75)
        self.dream_objs.append(track)

        # 24 Ceramic saucers + OPTIC-X09 variants riding the conveyor belt
        variant_mats = [
            self.mats["titanium"],
            self.mats["kintsugi_porcelain"],
            self.mats["gummy_lime"],
            self.mats["amber_resin"],
        ]
        for i in range(24):
            plate = make_cylinder(f"Sushi_Plate_{i}", 0.62, 0.07, 24, col, self.mats["ceramic_plate"], root, rot_x=0.0)
            eye_piv = bpy.data.objects.new(f"Sushi_EyePivot_{i}", None)
            eye_piv.parent = plate
            eye_piv.location = (0.0, 0.0, 0.42)
            link_to_collection(eye_piv, col)

            v_mat = variant_mats[i % len(variant_mats)]
            ball = make_uv_sphere(f"Sushi_EyeBall_{i}", 0.36, 20, 14, col, v_mat, eye_piv)
            pupil = make_uv_sphere(f"Sushi_Pupil_{i}", 0.15, 14, 10, col, self.mats["stare_pupil"], ball)
            pupil.location = (0.0, -0.32, 0.0)

            self.conveyor_plates.append(plate)
            self.conveyor_eyes.append(eye_piv)
            self.dream_objs.extend([plate, eye_piv, ball, pupil])


# =============================================================================
# 6. CAMERA, LIGHTING, BACKDROP, Z-LAYER 1 TYPOGRAPHY & Z-LAYER 3 HUD
# =============================================================================

class StageAndHUD:
    def __init__(self, mats: Dict[str, bpy.types.Material]):
        self.mats = mats
        self.col_stage = ensure_collection("07_Stage_Camera_Lights")
        self.col_hud = ensure_collection("08_Typography_And_HUD")

        self.cam_obj: Optional[bpy.types.Object] = None
        self.cam_data: Optional[bpy.types.Camera] = None
        self.backdrop: Optional[bpy.types.Object] = None
        self.lights: Dict[str, bpy.types.Object] = {}
        self.z1_texts: Dict[str, bpy.types.Object] = {}
        self.hud_groups: Dict[str, List[bpy.types.Object]] = {}
        self.stamp_pivot: Optional[bpy.types.Object] = None
        self.quad_counter_obj: Optional[bpy.types.Object] = None
        self.caution_tapes: List[bpy.types.Object] = []

    def build(self) -> None:
        self._build_camera()
        self._build_lights()
        self._build_backdrop()
        self._build_z1_typography()
        self._build_z3_hud()

    def _build_camera(self) -> None:
        self.cam_data = bpy.data.cameras.new("MainCamera")
        self.cam_data.lens = 85.0
        self.cam_data.sensor_width = 36.0
        self.cam_data.clip_start = 0.05
        self.cam_data.clip_end = 250.0
        self.cam_obj = bpy.data.objects.new("MainCamera", self.cam_data)
        self.cam_obj.location = (0.0, -5.8, 0.0)
        self.cam_obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
        link_to_collection(self.cam_obj, self.col_stage)
        bpy.context.scene.camera = self.cam_obj

    def _add_area_light(self, name: str, loc, rot_deg, energy: float, size: float, hex_col: str):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = hex_to_linear_rgba(hex_col)[:3]
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        link_to_collection(lobj, self.col_stage)
        self.lights[name] = lobj
        return lobj

    def _build_lights(self) -> None:
        self._add_area_light("Key_RingFront", (0.0, -4.2, 0.8), (80, 0, 0), 380.0, 3.2, "#FFFFFF")
        self._add_area_light("Rim_CyanLeft", (-3.8, -1.2, 0.6), (85, 0, -75), 520.0, 1.8, "#00F0FF")
        self._add_area_light("Rim_MagentaRight", (3.6, 1.4, -0.4), (95, 0, 110), 260.0, 2.0, "#FF007A")
        self._add_area_light("Top_StudioSoft", (0.0, -0.5, 4.5), (0, 0, 0), 320.0, 4.5, "#F2F7FF")
        self._add_area_light("Breakdown_WarmAmber", (1.8, -1.8, -0.4), (80, 0, 45), 0.0, 0.8, "#FFB347")

        # Subtle neutral World environment
        world = bpy.data.worlds.new("OpticWorld")
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs["Color"].default_value = (0.03, 0.035, 0.045, 1.0)
            bg.inputs["Strength"].default_value = 0.35
        bpy.context.scene.world = world

    def _build_backdrop(self) -> None:
        """Camera-aligned procedural Pop Halftone / Drafting Grid backdrop behind Z-Layer 1."""
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=24.0)
        uv_layer = bm.loops.layers.uv.new("UVMap")
        for f in bm.faces:
            for loop in f.loops:
                u = (loop.vert.co.x / 48.0) + 0.5
                v = (loop.vert.co.y / 48.0) + 0.5
                loop[uv_layer].uv = (u, v)
        self.backdrop = create_mesh_object("Backdrop_Plane", bm, self.col_stage, self.mats["backdrop"])
        self.backdrop.location = (0.0, 8.5, 0.0)
        self.backdrop.rotation_euler = (math.radians(90.0), 0.0, 0.0)

    def _build_z1_typography(self) -> None:
        """Z-Layer 1 giant background typography occluded in 3D by the hero OPTIC-X09 eye."""
        specs = [
            ("GHOST\nOPTIC", "WHITE", 1.85, (0.0, 2.6, 0.0)),
            ("X-09", "GHOST_DARK", 2.8, (0.0, 3.0, 0.0)),
            ("F", "WHITE", 3.6, (0.0, 2.4, 0.0)),
            ("L", "WHITE", 3.6, (0.0, 2.4, 0.0)),
            ("U", "WHITE", 3.6, (0.0, 2.4, 0.0)),
            ("I", "WHITE", 3.6, (0.0, 2.4, 0.0)),
            ("D", "WHITE", 3.6, (0.0, 2.4, 0.0)),
            ("REASSEMBLED", "GREY_SERIF", 0.95, (0.0, 2.8, 0.0)),
            ("TACTICAL", "WHITE", 1.15, (0.0, 2.5, 0.0)),
            ("KINTSUGI", "GOLD", 1.15, (0.0, 2.5, 0.0)),
            ("Y2K-PET", "WHITE", 1.25, (0.0, 2.5, 0.0)),
            ("ORGANIC", "WHITE", 1.25, (0.0, 2.5, 0.0)),
            ("THE NET IS VAST", "SILVER_3D", 2.2, (0.0, 14.0, 2.2)),
            ("AND INFINITE", "SILVER_3D", 2.4, (0.0, 14.0, 2.2)),
            ("OPTIC-X09", "CHROME", 1.25, (0.0, 2.4, 0.0)),
        ]
        style_map = {
            "WHITE": self.mats["hud_white"],
            "GHOST_DARK": self.mats["hud_black"],
            "GREY_SERIF": self.mats["hud_grey"],
            "GOLD": self.mats["hud_gold"],
            "SILVER_3D": self.mats["hud_chrome"],
            "CHROME": self.mats["hud_chrome"],
        }
        for txt, style, size, pos in specs:
            obj = make_text_3d(f"Z1_Text_{txt.replace(chr(10), '_')}", txt, size, self.col_hud, style_map[style], extrude=0.05)
            obj.location = pos
            obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            self.z1_texts[txt] = obj

    def _make_hud_text(self, name: str, body: str, pos: Tuple[float, float, float], size: float, mat, align_x="CENTER"):
        obj = make_text_3d(name, body, size, self.col_hud, mat, parent=self.cam_obj, align_x=align_x, extrude=0.002)
        obj.location = pos
        obj.rotation_euler = (0.0, 0.0, 0.0)
        return obj

    def _build_z3_hud(self) -> None:
        """Z-Layer 3 foreground HUD elements parented directly to MainCamera at z = -1.5."""
        z_hud = -1.5

        # 1. Rotating Circular Stamp (Top-Right, phase-locked for S01 & S36 loop)
        self.stamp_pivot = bpy.data.objects.new("HUD_Stamp_Pivot", None)
        self.stamp_pivot.parent = self.cam_obj
        self.stamp_pivot.location = (0.21, 0.21, z_hud)
        link_to_collection(self.stamp_pivot, self.col_hud)
        stamp_ring = make_torus_ring("HUD_StampRing", 0.048, 0.0025, 36, self.col_hud, self.mats["hud_white"], self.stamp_pivot)
        stamp_ring.rotation_euler = (math.radians(90.0), 0.0, 0.0)
        cross_h = make_box("HUD_StampCrossH", (0.032, 0.002, 0.002), self.col_hud, self.mats["hud_white"], self.stamp_pivot)
        cross_v = make_box("HUD_StampCrossV", (0.002, 0.032, 0.002), self.col_hud, self.mats["hud_white"], self.stamp_pivot)
        stamp_txt = make_text_3d("HUD_StampLabel", "S9 // 2029", 0.012, self.col_hud, self.mats["hud_white"], self.stamp_pivot, extrude=0.001)
        stamp_txt.location = (0.0, -0.062, 0.0)
        self.hud_groups["STAMP_ONLY"] = [self.stamp_pivot, stamp_ring, cross_h, cross_v, stamp_txt]

        # 2. Pro Camera Viewfinder HUD (S02–S05)
        vf_objs = []
        vf_top_l = self._make_hud_text("HUD_VF_TopL", "● REC  RAW 12-BIT", (-0.24, 0.23, z_hud), 0.016, self.mats["hud_red"], "LEFT")
        vf_top_r = self._make_hud_text("HUD_VF_TopR", "ISO 3200 / F1.4", (0.24, 0.23, z_hud), 0.014, self.mats["hud_white"], "RIGHT")
        vf_bot = self._make_hud_text("HUD_VF_Bot", "00:00:02:00", (0.0, -0.23, z_hud), 0.018, self.mats["hud_white"], "CENTER")
        vf_objs.extend([vf_top_l, vf_top_r, vf_bot])
        self.hud_groups["VIEWFINDER"] = vf_objs

        # 3. Drop 1 Callout Capsules (S07)
        callout_labels = [
            ("[01] SAPPHIRE CORNEA", (-0.23, 0.16, z_hud)),
            ("[02] GHOST-FLUID OIS JELLY", (0.23, 0.12, z_hud)),
            ("[03] 35MM MEMORY REEL", (-0.23, -0.10, z_hud)),
            ("[04] 2029 NEURAL PINS", (0.23, -0.14, z_hud)),
            ("SEE BEYOND THE SHELL", (0.0, -0.23, z_hud)),
        ]
        c_objs = []
        for idx, (lbl, pos) in enumerate(callout_labels):
            align = "LEFT" if pos[0] < 0 else ("RIGHT" if pos[0] > 0 else "CENTER")
            c_objs.append(self._make_hud_text(f"HUD_Callout_{idx}", lbl, pos, 0.016 if idx < 4 else 0.022, self.mats["hud_black"], align))
        self.hud_groups["CALLOUTS"] = c_objs

        # 4. Macro Tag (S08–S12)
        self.hud_groups["MACRO_TAG"] = [
            self._make_hud_text("HUD_MacroTag", "MACRO_01 // APERTURE", (-0.24, -0.23, z_hud), 0.015, self.mats["hud_white"], "LEFT")
        ]

        # 5. Quad Split Giant Counter (S13)
        self.quad_counter_obj = self._make_hud_text("HUD_QuadCounter", "1,048,576", (0.0, 0.01, z_hud + 0.05), 0.068, self.mats["hud_white"], "CENTER")
        quad_sub = self._make_hud_text("HUD_QuadSub", "OPTICAL RESOLUTION // DPI", (0.0, -0.055, z_hud + 0.05), 0.016, self.mats["hud_cyan"], "CENTER")
        self.hud_groups["QUAD_COUNTER"] = [self.quad_counter_obj, quad_sub]

        # 6. Rebuild X-Shaped Caution Tapes (S14)
        tapes = []
        for idx, ang in enumerate((28.0, -28.0)):
            tape = make_box(f"HUD_CautionTape_{idx}", (0.95, 0.055, 0.002), self.col_hud, self.mats["caution_tape"], self.cam_obj)
            tape.location = (0.0, 0.0, z_hud + 0.04)
            tape.rotation_euler = (0.0, 0.0, math.radians(ang))
            tapes.append(tape)
        self.caution_tapes = tapes
        self.hud_groups["CAUTION_X"] = tapes

        # 7. Breakdown Minimalist Cinema Subtitles (S15–S18)
        sub_en = self._make_hud_text("HUD_Sub_EN", "Do prosthetic eyes dream of rain?", (0.0, -0.22, z_hud), 0.015, self.mats["hud_white"], "CENTER")
        self.hud_groups["SUBTITLE"] = [sub_en]

        # 8. Riser Burst Counter (S19–S24)
        burst_num = self._make_hud_text("HUD_BurstNum", "01/06", (0.24, 0.22, z_hud), 0.032, self.mats["hud_black"], "RIGHT")
        burst_lbl = self._make_hud_text("HUD_BurstLbl", "SHUTTER_BURST", (-0.24, -0.22, z_hud), 0.015, self.mats["hud_black"], "LEFT")
        self.hud_groups["BURST"] = [burst_num, burst_lbl]

        # 9. Outfit HUD (S25–S28)
        out_top = self._make_hud_text("HUD_OutfitTop", "OUTFIT 01/04 // BATOU-SPEC", (0.0, 0.23, z_hud), 0.017, self.mats["hud_white"], "CENTER")
        out_bot = self._make_hud_text("HUD_OutfitBot", "WEIGHT: 48g | ZOOM: 120X", (0.0, -0.23, z_hud), 0.014, self.mats["hud_white"], "CENTER")
        self.hud_groups["OUTFIT"] = [out_top, out_bot]

        # 10. VHS Glitch Overlay + Letterbox Bars (S29)
        vhs_top = make_box("HUD_LetterboxTop", (1.2, 0.14, 0.002), self.col_hud, self.mats["hud_black"], self.cam_obj)
        vhs_top.location = (0.0, 0.27, z_hud + 0.02)
        vhs_bot = make_box("HUD_LetterboxBot", (1.2, 0.14, 0.002), self.col_hud, self.mats["hud_black"], self.cam_obj)
        vhs_bot.location = (0.0, -0.27, z_hud + 0.02)
        vhs_txt = self._make_hud_text("HUD_VHS_Play", "PLAY > SP 00:20:00", (-0.24, 0.16, z_hud + 0.03), 0.018, self.mats["hud_green"], "LEFT")
        vhs_err = self._make_hud_text("HUD_VHS_Err", "SIGNAL_LOST // ENTERING_THE_NET", (0.0, 0.0, z_hud + 0.03), 0.020, self.mats["hud_red"], "CENTER")
        self.hud_groups["VHS"] = [vhs_top, vhs_bot, vhs_txt, vhs_err]

        # 11. Pre-Drop Flash Text (S30)
        self.hud_groups["PRE_DROP"] = [
            self._make_hud_text("HUD_PreDrop", "OPEN YOUR EYES", (0.0, -0.08, z_hud), 0.014, self.mats["hud_white"], "CENTER")
        ]

        # 12. Dreamscape Corner Tag (S31–S32)
        self.hud_groups["DREAM_TAG"] = [
            self._make_hud_text("HUD_DreamTag", "DREAMCORE // INF", (0.24, -0.23, z_hud), 0.014, self.mats["hud_white"], "RIGHT")
        ]

        # 13. Turntable 3 Streetwear Capsules (S33–S35)
        cap1 = self._make_hud_text("HUD_TT_Cap1", "[01] MK-IX THERMAL-X", (-0.12, 0.15, z_hud), 0.018, self.mats["hud_cyan"], "CENTER")
        cap1.rotation_euler = (0.0, 0.0, math.radians(-6.0))
        cap2 = self._make_hud_text("HUD_TT_Cap2", "[02] 0.01ms GHOST-LINK", (0.12, -0.10, z_hud), 0.018, self.mats["hud_orange"], "CENTER")
        cap2.rotation_euler = (0.0, 0.0, math.radians(5.0))
        cap3 = self._make_hud_text("HUD_TT_Cap3", "[03] DREAM-FILTER", (-0.12, -0.18, z_hud), 0.018, self.mats["hud_yellow"], "CENTER")
        cap3.rotation_euler = (0.0, 0.0, math.radians(-4.0))
        self.hud_groups["TURNTABLE_CAPS"] = [cap1, cap2, cap3]

        # 14. CTA Loop Button (S36)
        cta = self._make_hud_text("HUD_CTA", "PRE-ORDER // 2029.09", (0.0, -0.22, z_hud), 0.020, self.mats["hud_white"], "CENTER")
        self.hud_groups["CTA_LOOP"] = [cta]


# =============================================================================
# 7. COMPOSITOR VFX PIPELINE (RGB CHROMATIC ABERRATION + GLARE BLOOM)
# =============================================================================

class CompositorVFX:
    def __init__(self):
        self.lens_node = None
        self.glare_node = None

    def build(self, scene: bpy.types.Scene) -> None:
        scene.use_nodes = True
        nt = scene.node_tree
        nt.nodes.clear()

        rl = nt.nodes.new("CompositorNodeRLayers")
        rl.location = (-300, 0)

        glare = nt.nodes.new("CompositorNodeGlare")
        glare.location = (0, 0)
        glare.glare_type = "FOG_GLOW"
        glare.quality = "HIGH"
        glare.threshold = 0.85
        glare.mix = 0.0
        self.glare_node = glare

        lens = nt.nodes.new("CompositorNodeLensdist")
        lens.location = (260, 0)
        lens.use_fit = True
        lens.inputs["Dispersion"].default_value = 0.004
        self.lens_node = lens

        comp = nt.nodes.new("CompositorNodeComposite")
        comp.location = (540, 0)

        nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
        nt.links.new(glare.outputs["Image"], lens.inputs["Image"])
        nt.links.new(lens.outputs["Image"], comp.inputs["Image"])


# =============================================================================
# 8. MASTER 36-SHOT TIMELINE ANIMATOR (120 BPM BEAT-SYNCED)
# =============================================================================

class MasterTimelineAnimator:
    def __init__(self, rig: OpticX09Rig, envs: SpecialEnvironments, stage: StageAndHUD, vfx: CompositorVFX):
        self.rig = rig
        self.envs = envs
        self.stage = stage
        self.vfx = vfx
        self.scene = bpy.context.scene

    def animate_all(self) -> None:
        self.scene.frame_start = 1
        self.scene.frame_end = PROJECT_META["total_frames"]
        self.scene.render.fps = PROJECT_META["fps"]

        self._animate_beat_pulse_halftone()
        self._animate_rotating_stamp()
        self._animate_jellyfish_and_film()

        # Create timeline markers and animate every shot
        self.scene.timeline_markers.clear()
        for shot in STORYBOARD:
            sf, ef = shot["start_frame"], shot["end_frame"]
            self.scene.timeline_markers.new(name=shot["id"], frame=sf)
            self._key_backdrop_for_shot(shot)
            self._key_visibility_for_shot(shot)
            self._key_camera_and_hero_for_shot(shot)
            self._key_compositor_for_shot(shot)

        self._animate_dreamscape_conveyor_and_stare()
        self._finalize_constant_visibility_curves()

    def _animate_beat_pulse_halftone(self) -> None:
        """120 BPM (every 15 frames): 8% halftone dot radius breathing pulse."""
        nt = self.stage.mats["backdrop"].node_tree
        rad_node = nt.nodes["DotRadius"]
        fpb = PROJECT_META["frames_per_beat"]
        for beat in range(PROJECT_META["total_beats"] + 1):
            f0 = beat * fpb + 1
            if f0 > PROJECT_META["total_frames"]:
                break
            rad_node.outputs[0].default_value = 0.275  # Kick hit (+8%+)
            rad_node.outputs[0].keyframe_insert("default_value", frame=f0)
            rad_node.outputs[0].default_value = 0.235  # Rest
            rad_node.outputs[0].keyframe_insert("default_value", frame=min(f0 + 6, PROJECT_META["total_frames"]))

    def _animate_rotating_stamp(self) -> None:
        """Seamless constant rotation from Frame 1 to Frame 990 (exact integer revolutions)."""
        sp = self.stage.stamp_pivot
        sp.rotation_euler = (0.0, 0.0, 0.0)
        sp.keyframe_insert("rotation_euler", frame=1)
        sp.rotation_euler = (0.0, 0.0, -math.tau * 6.0)  # 6 exact full turns in 33s
        sp.keyframe_insert("rotation_euler", frame=PROJECT_META["total_frames"])
        if sp.animation_data and sp.animation_data.action:
            for fc in sp.animation_data.action.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"

    def _animate_jellyfish_and_film(self) -> None:
        """Continuous ambient motion for Surreal Twist #1 jellyfish & 35mm film spools."""
        for f in range(1, PROJECT_META["total_frames"] + 1, 15):
            s = 1.0 + 0.12 * math.sin(f * 0.25)
            self.rig.jelly_parts[0].scale = (s, 0.72 / s, s)
            self.rig.jelly_parts[0].keyframe_insert("scale", frame=f)
        for spool in self.rig.film_spools:
            spool.rotation_euler = (0.0, 0.0, 0.0)
            spool.keyframe_insert("rotation_euler", frame=1)
            spool.rotation_euler = (0.0, 0.0, math.tau * 22.0)
            spool.keyframe_insert("rotation_euler", frame=PROJECT_META["total_frames"])

    def _key_backdrop_for_shot(self, shot: Dict) -> None:
        sf, ef = shot["start_frame"], shot["end_frame"]
        nt = self.stage.mats["backdrop"].node_tree
        bg_rgb = nt.nodes["BgColor"].outputs[0]
        dot_rgb = nt.nodes["DotColor"].outputs[0]
        pat_mode = nt.nodes["PatternMode"].outputs[0]
        pat_op = nt.nodes["PatternOpacity"].outputs[0]

        mode = shot["bg_mode"]
        bg_rgb.default_value = hex_to_linear_rgba(shot["bg_col"])
        dot_rgb.default_value = hex_to_linear_rgba(shot["dot_col"])

        if mode == "HALFTONE":
            pat_mode.default_value, pat_op.default_value = 0.0, 1.0
        elif mode == "GRID":
            pat_mode.default_value, pat_op.default_value = 1.0, 0.85
        elif mode == "STUDIO":
            pat_mode.default_value, pat_op.default_value = 0.0, 0.12
        elif mode == "STUDIO_TO_HOOK":
            pat_mode.default_value, pat_op.default_value = 0.0, 0.15
        elif mode == "VHS":
            pat_mode.default_value, pat_op.default_value = 1.0, 0.95
        else:  # VOID / DREAMSCAPE
            pat_mode.default_value, pat_op.default_value = 0.0, 0.0

        for sock in (bg_rgb, dot_rgb, pat_mode, pat_op):
            sock.keyframe_insert("default_value", frame=sf)
            sock.keyframe_insert("default_value", frame=ef)

        # S35 iris-wipe back to opening #FF2A00 orange-red at 29.75s (frame 893)
        if mode == "STUDIO_TO_HOOK":
            bg_rgb.default_value = hex_to_linear_rgba("#FF2A00")
            dot_rgb.default_value = hex_to_linear_rgba("#B80028")
            pat_op.default_value = 1.0
            for sock in (bg_rgb, dot_rgb, pat_op):
                sock.keyframe_insert("default_value", frame=ef)

        # Hide flat backdrop during 3D Dreamscape Poolrooms so arches & sky show
        key_hide(self.stage.backdrop, sf, hidden=(mode == "DREAMSCAPE"))

    def _key_visibility_for_shot(self, shot: Dict) -> None:
        sf = shot["start_frame"]
        outfit = shot["outfit"]

        # 1. Hero Titanium Eye layers
        show_hero = outfit in ("TITANIUM", "TEAR_DIORAMA", "TEAR_SHATTER", "GLITCH_CYCLE")
        for l_obj in self.rig.layers.values():
            for child in [l_obj] + list(l_obj.children_recursive):
                key_hide(child, sf, hidden=not show_hero)

        # 2. Outfits 01–04
        for key, objs in self.rig.outfits.items():
            vis = (outfit == key)
            for o in objs:
                key_hide(o, sf, hidden=not vis)

        # 3. Breakdown Teardrop, 1995 Diorama, Binary Shatter Particles
        key_hide(self.rig.teardrop, sf, hidden=(shot["id"] not in ("S16_BREAKDOWN_02", "S17_BREAKDOWN_03", "S18_BREAKDOWN_04")))
        for o in self.rig.teardrop_diorama:
            key_hide(o, sf, hidden=(shot["id"] != "S17_BREAKDOWN_03"))
        for o in self.rig.binary_particles:
            key_hide(o, sf, hidden=(shot["id"] != "S18_BREAKDOWN_04"))

        # 4. Pre-Drop Pinpoint (S30)
        key_hide(self.rig.pinpoint_orb, sf, hidden=(outfit != "PINPOINT"))

        # 5. Quad Split (S13)
        for o in self.envs.quad_objs:
            key_hide(o, sf, hidden=(outfit != "QUAD"))

        # 6. Dreamscape Poolrooms (S31–S32)
        in_dream = outfit in ("DREAMSCAPE", "DREAMSCAPE_STARE")
        for o in self.envs.dream_objs:
            key_hide(o, sf, hidden=not in_dream)

        # 7. Z-Layer 1 Typography
        active_z1 = shot["z1_text"]
        for txt_key, obj in self.stage.z1_texts.items():
            key_hide(obj, sf, hidden=(txt_key != active_z1))

        # 8. Z-Layer 3 HUD Groups
        hm = shot["hud_mode"]
        for gname, objs in self.stage.hud_groups.items():
            if gname == "STAMP_ONLY":
                vis = hm in ("STAMP_ONLY", "CTA_LOOP")
            elif gname == "TURNTABLE_CAPS":
                vis = hm.startswith("TURNTABLE_")
            else:
                vis = (gname == hm)
            for o in objs:
                key_hide(o, sf, hidden=not vis)

        # Turntable progressive capsule reveal (S33 -> cap1, S34 -> cap1+2, S35 -> cap1+2+3)
        if hm.startswith("TURNTABLE_"):
            caps = self.stage.hud_groups["TURNTABLE_CAPS"]
            idx = int(hm.split("_")[1])
            for c_i, cap in enumerate(caps):
                key_hide(cap, sf, hidden=(c_i >= idx))

    def _set_explode_factor(self, frame: int, factor: float) -> None:
        """Explode all 7 eye layers along a 45° diagonal optical axis (0.0 = assembled, 1.0 = exploded)."""
        rest_y = {
            "L1_Cornea_Shell": -0.55,
            "L2_Titanium_Orbital": -0.25,
            "L3_Aperture_Barrel": -0.05,
            "L4_GhostFluid_OIS": 0.18,
            "L5_35mm_MemoryReel": 0.42,
            "L6_Rear_Chassis": 0.65,
            "L7_Neural_Needles": 0.88,
        }
        offsets = {
            "L1_Cornea_Shell": -2.4,
            "L2_Titanium_Orbital": -1.5,
            "L3_Aperture_Barrel": -0.7,
            "L4_GhostFluid_OIS": 0.15,
            "L5_35mm_MemoryReel": 1.05,
            "L6_Rear_Chassis": 1.9,
            "L7_Neural_Needles": 2.75,
        }
        for name, l_obj in self.rig.layers.items():
            l_obj.location = (0.0, rest_y[name] + offsets[name] * factor, 0.0)
            l_obj.keyframe_insert("location", frame=frame)

    def _set_aperture_open(self, frame: int, open_ratio: float) -> None:
        """0.0 = tightly closed (f/16), 1.0 = wide open."""
        rot_y = math.radians(15.0 + open_ratio * 38.0)
        for i, piv in enumerate(self.rig.blades):
            ang = 2.0 * math.pi * i / 9.0
            piv.rotation_euler = (0.0, -ang + rot_y, 0.0)
            piv.keyframe_insert("rotation_euler", frame=frame)

    def _set_petals_open(self, frame: int, spread: float) -> None:
        for i, piv in enumerate(self.rig.petals):
            ang = math.radians(45.0 + i * 90.0)
            piv.rotation_euler = (math.radians(spread * 28.0), ang, 0.0)
            piv.keyframe_insert("rotation_euler", frame=frame)

    def _set_neural_pins_flare(self, frame: int, flare_deg: float) -> None:
        for i, piv in enumerate(self.rig.pins):
            ang = 2.0 * math.pi * i / 16.0
            piv.rotation_euler = (math.radians(flare_deg), -ang, 0.0)
            piv.keyframe_insert("rotation_euler", frame=frame)

    def _set_eyelids_closed(self, frame: int, closed_ratio: float) -> None:
        """0.0 = fully open (out of frame), 1.0 = closed over cornea."""
        for idx, piv in enumerate(self.rig.eyelids):
            sign = 1.0 if idx == 0 else -1.0
            piv.rotation_euler = (math.radians(sign * (1.0 - closed_ratio) * 52.0), 0.0, 0.0)
            piv.keyframe_insert("rotation_euler", frame=frame)

    def _key_camera_and_hero_for_shot(self, shot: Dict) -> None:
        sf, ef = shot["start_frame"], shot["end_frame"]
        mid = (sf + ef) // 2
        sid = shot["id"]
        cam = self.stage.cam_obj
        cdata = self.stage.cam_data
        spin = self.rig.spin

        # Default lens & neutral pose
        cdata.lens = shot["lens"]
        cdata.keyframe_insert("lens", frame=sf)
        cdata.keyframe_insert("lens", frame=ef)

        dutch = math.radians(shot.get("dutch_deg", 0.0))

        # Reset baseline hero & lighting per shot unless overridden
        self._set_explode_factor(sf, 0.0)
        self._set_petals_open(sf, 0.0)
        self._set_neural_pins_flare(sf, 0.0)
        self._set_eyelids_closed(sf, 0.0)
        self._set_aperture_open(sf, 0.55)

        # Standard lighting baseline
        key_e = 380.0
        rim_c = 520.0
        warm_e = 0.0
        if shot["section"] == "06_Breakdown":
            key_e, rim_c, warm_e = 45.0, 120.0, 180.0
        elif shot["section"] == "08_Drop2_Dreamscape":
            key_e, rim_c = 600.0, 200.0
        elif sid == "S30_PRE_DROP_VOID":
            key_e, rim_c = 0.0, 0.0

        self.stage.lights["Key_RingFront"].data.energy = key_e
        self.stage.lights["Key_RingFront"].data.keyframe_insert("energy", frame=sf)
        self.stage.lights["Rim_CyanLeft"].data.energy = rim_c
        self.stage.lights["Rim_CyanLeft"].data.keyframe_insert("energy", frame=sf)
        self.stage.lights["Breakdown_WarmAmber"].data.energy = warm_e
        self.stage.lights["Breakdown_WarmAmber"].data.keyframe_insert("energy", frame=sf)

        # Shot-specific choreography
        if sid == "S01_HOOK":
            # 85mm slow dolly-in 5%; pupil micro-contraction at 1.5s (frame 46)
            cam.location = (0.0, -5.80, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, -5.50, 0.0)
            cam.keyframe_insert("location", frame=ef)

            spin.rotation_euler = (0.0, 0.0, 0.0)
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.keyframe_insert("rotation_euler", frame=ef)
            self._set_aperture_open(sf + 40, 0.55)
            self._set_aperture_open(sf + 45, 0.18)
            self._set_aperture_open(ef, 0.45)

        elif sid == "S02_TRANS_01":
            cam.location = (0.2, -5.2, 0.1)
            cam.rotation_euler = (math.radians(90.0), dutch, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            self._set_petals_open(sf + 3, 0.45)
            self._set_petals_open(ef, 0.55)

        elif sid == "S03_TRANS_02":
            cam.location = (0.0, -3.2, 0.65)
            cam.rotation_euler = (math.radians(78.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            self._set_aperture_open(sf, 0.15)
            self._set_aperture_open(ef, 1.0)
            self.rig.layers["L3_Aperture_Barrel"].location = (0.0, -0.55, 0.0)
            self.rig.layers["L3_Aperture_Barrel"].keyframe_insert("location", frame=ef)

        elif sid == "S04_TRANS_03":
            cam.location = (2.8, 2.2, 0.35)
            cam.rotation_euler = (math.radians(84.0), 0.0, math.radians(130.0))
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            self._set_petals_open(sf, 1.0)
            self._set_neural_pins_flare(sf, 5.0)
            self._set_neural_pins_flare(ef, 42.0)

        elif sid == "S05_TRANS_04":
            cam.location = (0.0, -3.6, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, -1.8, 0.0)
            cam.keyframe_insert("location", frame=ef)

        elif sid == "S06_DROP1_BLAST":
            # 45° diagonal exploded view with steep Ease-Out (first 4 frames = 85% displacement)
            cam.location = (0.0, -7.8, 0.2)
            cam.rotation_euler = (math.radians(88.5), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)

            spin.rotation_euler = (math.radians(14.0), 0.0, math.radians(45.0))
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (math.radians(16.0), 0.0, math.radians(52.0))
            spin.keyframe_insert("rotation_euler", frame=ef)

            self._set_explode_factor(sf, 0.05)
            self._set_explode_factor(sf + 4, 0.88)
            self._set_explode_factor(ef, 1.0)

        elif sid == "S07_DROP1_TWIST_CALLOUT":
            # Orbit 20° around the exploded axis showing Ghost-Fluid Jellyfish OIS + 35mm Reel
            cam.location = (-0.5, -6.9, 0.25)
            cam.rotation_euler = (math.radians(88.0), 0.0, math.radians(-4.0))
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.8, -6.5, 0.20)
            cam.rotation_euler = (math.radians(88.0), 0.0, math.radians(7.0))
            cam.keyframe_insert("location", frame=ef)
            cam.keyframe_insert("rotation_euler", frame=ef)

            spin.rotation_euler = (math.radians(16.0), 0.0, math.radians(52.0))
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (math.radians(18.0), 0.0, math.radians(72.0))
            spin.keyframe_insert("rotation_euler", frame=ef)
            self._set_explode_factor(sf, 1.0)
            self._set_explode_factor(ef, 1.04)

        elif sid in ("S08_MONTAGE_01", "S09_MONTAGE_02", "S10_MONTAGE_03", "S11_MONTAGE_04", "S12_MONTAGE_05"):
            macro_poses = {
                "S08_MONTAGE_01": ((0.0, -4.6, 0.0), (90, 0, 0), (0, 0, 0)),
                "S09_MONTAGE_02": ((0.0, -4.2, -0.35), (95, 0, 0), (0, 0, 60)),
                "S10_MONTAGE_03": ((3.4, -0.2, 0.0), (90, 0, 90), (0, 0, 0)),
                "S11_MONTAGE_04": ((0.0, -3.5, 1.2), (70, 0, 0), (0, 0, 75)),
                "S12_MONTAGE_05": ((1.8, 3.8, 0.2), (88, 0, 155), (0, 0, 0)),
            }
            loc, rot_d, srot_d = macro_poses[sid]
            cam.location = loc
            cam.rotation_euler = tuple(math.radians(a) for a in rot_d)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = tuple(math.radians(a) for a in srot_d)
            spin.keyframe_insert("rotation_euler", frame=sf)
            if sid == "S08_MONTAGE_01":
                self._set_aperture_open(sf, 0.9)
                self._set_aperture_open(ef, 0.05)
            elif sid in ("S09_MONTAGE_02", "S11_MONTAGE_04"):
                self._set_explode_factor(sf, 0.9)
                self._set_explode_factor(ef, 0.9)
            elif sid == "S12_MONTAGE_05":
                self._set_neural_pins_flare(sf, 28.0)

        elif sid == "S13_SPLIT_QUAD":
            cam.location = (0.0, -5.8, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, -5.1, 0.0)
            cam.keyframe_insert("location", frame=ef)

        elif sid == "S14_REBUILD":
            # Violent reverse magnetic snap at 10.5s (mid frame)
            cam.location = (0.0, -6.2, 0.0)
            cam.rotation_euler = (math.radians(90.0), math.radians(-180.0), 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, -5.8, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=mid)
            cam.keyframe_insert("rotation_euler", frame=mid)

            spin.rotation_euler = (math.radians(15.0), 0.0, math.radians(45.0))
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (0.0, 0.0, 0.0)
            spin.keyframe_insert("rotation_euler", frame=mid)

            self._set_explode_factor(sf, 1.0)
            self._set_explode_factor(mid, 0.0)
            self._set_explode_factor(ef, 0.0)

        elif sid == "S15_BREAKDOWN_01":
            # Slow cinema blink in deep low-key darkness
            cam.location = (-0.25, -6.2, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.25, -6.0, 0.0)
            cam.keyframe_insert("location", frame=ef)
            spin.rotation_euler = (0.0, 0.0, 0.0)
            spin.keyframe_insert("rotation_euler", frame=sf)
            self._set_eyelids_closed(sf, 0.1)
            self._set_eyelids_closed(mid, 1.0)
            self._set_eyelids_closed(ef, 0.15)

        elif sid == "S16_BREAKDOWN_02":
            # Super-macro locked on swelling mercury-glass teardrop
            cam.location = (0.0, -4.4, -0.58)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            self.rig.teardrop.location = (0.0, -0.95, -0.58)
            self.rig.teardrop.scale = (0.25, 0.25, 0.35)
            self.rig.teardrop.keyframe_insert("location", frame=sf)
            self.rig.teardrop.keyframe_insert("scale", frame=sf)
            self.rig.teardrop.scale = (0.85, 0.85, 1.25)
            self.rig.teardrop.keyframe_insert("scale", frame=ef)

        elif sid == "S17_BREAKDOWN_03":
            # Push into teardrop refracting 1995 rainy laundromat + stray cat
            cam.location = (0.0, -2.5, -0.58)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, -1.65, -0.58)
            cam.keyframe_insert("location", frame=ef)

        elif sid == "S18_BREAKDOWN_04":
            # Teardrop falls & shatters into glowing green binary particles rising upward
            cam.location = (0.0, -4.8, -0.7)
            cam.rotation_euler = (math.radians(86.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            self.rig.teardrop.location = (0.0, -0.95, -0.58)
            self.rig.teardrop.keyframe_insert("location", frame=sf)
            self.rig.teardrop.location = (0.0, -0.95, -1.45)
            self.rig.teardrop.keyframe_insert("location", frame=sf + 18)

            rng = random.Random(1995)
            for p in self.rig.binary_particles:
                p.location = (rng.uniform(-0.15, 0.15), -0.95, -1.45)
                p.keyframe_insert("location", frame=sf + 18)
                p.location = (rng.uniform(-1.4, 1.4), rng.uniform(-2.2, -0.4), rng.uniform(0.2, 1.8))
                p.keyframe_insert("location", frame=ef)

        elif sid.startswith("S19_RISER") or sid.startswith("S20_RISER") or sid.startswith("S21_RISER") or sid.startswith("S22_RISER") or sid.startswith("S23_RISER") or sid.startswith("S24_RISER"):
            burst_cam = {
                "S19_RISER_BURST_01": ((0.0, -4.5, 0.0), (90, 0, 0)),
                "S20_RISER_BURST_02": ((3.6, -0.4, 0.0), (90, 0, 90)),
                "S21_RISER_BURST_03": ((0.0, 4.2, -0.6), (98, 0, 180)),
                "S22_RISER_BURST_04": ((0.0, -4.8, 0.0), (90, 0, 0)),
                "S23_RISER_BURST_05": ((1.4, 3.8, 0.2), (88, 10, 160)),
                "S24_RISER_BURST_06": ((0.0, -3.9, 0.0), (90, 0, 0)),
            }
            loc, rot_d = burst_cam[sid]
            cam.location = loc
            cam.rotation_euler = tuple(math.radians(a) for a in rot_d)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (0.0, 0.0, 0.0)
            spin.keyframe_insert("rotation_euler", frame=sf)

        elif sid in ("S25_OUTFIT_01", "S26_OUTFIT_02", "S27_OUTFIT_03", "S28_OUTFIT_04"):
            # Pixel-exact Match-Cut anchor at 50mm centered
            cam.location = (0.0, -3.9, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (0.0, 0.0, math.radians(-25.0))
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (0.0, 0.0, math.radians(65.0))
            spin.keyframe_insert("rotation_euler", frame=ef)

        elif sid == "S29_GLITCH_VHS":
            # 24mm 720° frantic clockwise barrel roll into pupil
            cam.location = (0.0, -3.4, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, -1.2, 0.0)
            cam.rotation_euler = (math.radians(90.0), math.radians(720.0), 0.0)
            cam.keyframe_insert("location", frame=ef)
            cam.keyframe_insert("rotation_euler", frame=ef)

        elif sid == "S30_PRE_DROP_VOID":
            # Golden 0.5s breath: dead-still camera on tiny breathing cyan pupil point
            cam.location = (0.0, -3.9, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            self.rig.pinpoint_orb.scale = (1.0, 1.0, 1.0)
            self.rig.pinpoint_orb.keyframe_insert("scale", frame=sf)
            self.rig.pinpoint_orb.scale = (1.6, 1.6, 1.6)
            self.rig.pinpoint_orb.keyframe_insert("scale", frame=mid)
            self.rig.pinpoint_orb.scale = (14.0, 14.0, 14.0)
            self.rig.pinpoint_orb.keyframe_insert("scale", frame=ef)

        elif sid == "S31_DREAMSCAPE_01":
            # 12mm FPV drone low skim along chrome sushi conveyor
            cam.location = (-3.6, -2.5, 0.55)
            cam.rotation_euler = (math.radians(82.0), math.radians(-8.0), math.radians(-22.0))
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, 1.2, 1.1)
            cam.rotation_euler = (math.radians(78.0), math.radians(6.0), math.radians(0.0))
            cam.keyframe_insert("location", frame=ef)
            cam.keyframe_insert("rotation_euler", frame=ef)

        elif sid == "S32_DREAMSCAPE_02":
            # 24.5s halt + stare burst, then spiral vertical rise & dive into hero eye
            cam.location = (0.0, 1.2, 1.1)
            cam.rotation_euler = (math.radians(78.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.location = (0.0, 2.2, 4.8)
            cam.rotation_euler = (math.radians(38.0), math.radians(180.0), 0.0)
            cam.keyframe_insert("location", frame=mid)
            cam.keyframe_insert("rotation_euler", frame=mid)
            cam.location = (0.0, 0.2, 0.15)
            cam.rotation_euler = (math.radians(90.0), math.radians(360.0), 0.0)
            cam.keyframe_insert("location", frame=ef)
            cam.keyframe_insert("rotation_euler", frame=ef)

        elif sid in ("S33_TURNTABLE_01", "S34_TURNTABLE_02", "S35_TURNTABLE_03"):
            # Continuous 360° product turntable (0° -> 120° -> 240° -> 360° exact front)
            ang_map = {
                "S33_TURNTABLE_01": (0.0, 120.0),
                "S34_TURNTABLE_02": (120.0, 240.0),
                "S35_TURNTABLE_03": (240.0, 360.0),
            }
            a0, a1 = ang_map[sid]
            cam.location = (0.0, -5.65 if sid != "S35_TURNTABLE_03" else -5.80, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (0.0, 0.0, math.radians(a0))
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.rotation_euler = (0.0, 0.0, math.radians(a1))
            spin.keyframe_insert("rotation_euler", frame=ef)

        elif sid == "S36_CTA_LOOP":
            # Exact 100% match to S01 Frame 1 pose for 0-error seamless loop closure
            cam.location = (0.0, -5.80, 0.0)
            cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)
            cam.keyframe_insert("location", frame=sf)
            cam.keyframe_insert("rotation_euler", frame=sf)
            cam.keyframe_insert("location", frame=ef)
            cam.keyframe_insert("rotation_euler", frame=ef)

            spin.rotation_euler = (0.0, 0.0, 0.0)
            spin.keyframe_insert("rotation_euler", frame=sf)
            spin.keyframe_insert("rotation_euler", frame=ef)
            # Gentle life-like aperture blink at 31.5s (mid)
            self._set_aperture_open(mid - 5, 0.55)
            self._set_aperture_open(mid, 0.15)
            self._set_aperture_open(mid + 6, 0.55)

    def _animate_dreamscape_conveyor_and_stare(self) -> None:
        """Move 24 saucers along the oval conveyor in S31, then SNAP all eyes to stare at camera in S32."""
        s31 = next(s for s in STORYBOARD if s["id"] == "S31_DREAMSCAPE_01")
        s32 = next(s for s in STORYBOARD if s["id"] == "S32_DREAMSCAPE_02")
        f_start, f_halt = s31["start_frame"], s32["start_frame"]

        for i, (plate, eye_piv) in enumerate(zip(self.envs.conveyor_plates, self.envs.conveyor_eyes)):
            base_t = 2.0 * math.pi * i / len(self.envs.conveyor_plates)
            for f in range(f_start, f_halt + 1, 5):
                prog = (f - f_start) / max(1, (f_halt - f_start))
                t = base_t + prog * 1.4
                px = math.cos(t) * 5.2
                py = 5.2 + math.sin(t) * 9.6
                plate.location = (px, py, -0.55)
                plate.keyframe_insert("location", frame=f)

            # Before 24.5s: eyes look tangentially along the belt
            eye_piv.rotation_euler = (0.0, 0.0, base_t)
            eye_piv.keyframe_insert("rotation_euler", frame=f_halt - 1)

            # At 24.5s (f_halt): SNAP-STARE directly at camera position (0.0, 1.2, 1.1)
            cam_pos = Vector((0.0, 1.2, 1.1))
            eye_world = Vector((plate.location.x, plate.location.y, -0.13))
            direction = (cam_pos - eye_world).normalized()
            # Local -Y points toward target
            rot_quat = direction.to_track_quat("-Y", "Z")
            eye_piv.rotation_euler = rot_quat.to_euler()
            eye_piv.keyframe_insert("rotation_euler", frame=f_halt + 2)

    def _key_compositor_for_shot(self, shot: Dict) -> None:
        sf, ef = shot["start_frame"], shot["end_frame"]
        v = shot.get("vfx", {})
        ca = v.get("ca", 0.004)
        glare_mix = max(-1.0, min(1.0, (v.get("glare", 0.6) - 1.0) * 0.6))

        if self.vfx.lens_node:
            disp = self.vfx.lens_node.inputs["Dispersion"]
            disp.default_value = ca
            disp.keyframe_insert("default_value", frame=sf)
            # Decay RGB chromatic aberration after cut impact
            if ca > 0.03 and (ef - sf) > 4:
                disp.default_value = ca * 0.25
                disp.keyframe_insert("default_value", frame=sf + 4)

        if self.vfx.glare_node:
            self.vfx.glare_node.mix = glare_mix
            self.vfx.glare_node.keyframe_insert("mix", frame=sf)

    def _finalize_constant_visibility_curves(self) -> None:
        """Ensure all visibility keyframes switch cleanly on exact frame cuts."""
        for obj in bpy.data.objects:
            set_interpolation_constant(obj, ("hide_viewport", "hide_render"))


# =============================================================================
# 9. RENDER ENGINE CONFIGURATION & BATCH SHOT RENDERER
# =============================================================================

def configure_render_settings(engine: str, samples: int, res: int) -> None:
    scene = bpy.context.scene
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.fps = PROJECT_META["fps"]
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    # Color management: AgX (Blender 4.x) with Filmic fallback (3.6)
    try:
        scene.view_settings.view_transform = "AgX"
    except Exception:
        scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = 0.0

    if engine.upper() == "CYCLES":
        scene.render.engine = "CYCLES"
        scene.cycles.samples = samples
        scene.cycles.use_denoising = True
    else:
        # Handle Blender 4.2+ EEVEE Next vs Blender 3.6/4.1 EEVEE
        if BLENDER_VERSION >= (4, 2, 0):
            scene.render.engine = "BLENDER_EEVEE_NEXT"
        else:
            scene.render.engine = "BLENDER_EEVEE"
            if hasattr(scene.eevee, "use_bloom"):
                scene.eevee.use_bloom = True
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = samples


def render_selected_shots(mode: str, shot_filter: str, output_dir: str) -> None:
    os.makedirs(output_dir, exist_ok=True)
    scene = bpy.context.scene

    if shot_filter.lower() == "all":
        targets = STORYBOARD
    else:
        wanted = {s.strip() for s in shot_filter.split(",") if s.strip()}
        targets = [s for s in STORYBOARD if s["id"] in wanted]
        if not targets:
            raise ValueError(f"No matching shots found for --shots={shot_filter}")

    for shot in targets:
        sid = shot["id"]
        sf, ef = shot["start_frame"], shot["end_frame"]
        if mode == "preview":
            mid = (sf + ef) // 2
            scene.frame_set(mid)
            out_path = os.path.join(output_dir, f"preview_{sid}_f{mid:04d}.png")
            scene.render.filepath = out_path
            print(f"[PREVIEW] Rendering {sid} @ frame {mid} -> {out_path}")
            bpy.ops.render.render(write_still=True)
        elif mode == "render":
            shot_dir = os.path.join(output_dir, sid)
            os.makedirs(shot_dir, exist_ok=True)
            scene.frame_start = sf
            scene.frame_end = ef
            scene.render.filepath = os.path.join(shot_dir, "frame_")
            print(f"[RENDER] Rendering {sid} frames {sf}..{ef} -> {shot_dir}")
            bpy.ops.render.render(animation=True)


# =============================================================================
# 10. ENTRYPOINT & CLI PARSER
# =============================================================================

def parse_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="SECTION 9 // OPTIC-X09 Blender Render Pipeline")
    parser.add_argument("--mode", choices=("build", "preview", "render"), default="build",
                        help="build: construct scene & save .blend; preview: 1 PNG/shot; render: full animation")
    parser.add_argument("--shots", default="all", help="Comma-separated shot IDs (e.g. S01_HOOK,S06_DROP1_BLAST) or 'all'")
    parser.add_argument("--engine", choices=("EEVEE", "CYCLES"), default="EEVEE", help="Render engine")
    parser.add_argument("--samples", type=int, default=32, help="Render samples")
    parser.add_argument("--res", type=int, default=1080, help="Square output resolution (default 1080)")
    parser.add_argument("--output", default="./renders_optic_x09", help="Output directory for PNG frames")
    parser.add_argument("--save-blend", default="", help="Optional path to save the built master .blend file")
    return parser.parse_args(argv)


def build_master_scene(args: argparse.Namespace) -> None:
    compute_shot_frames(STORYBOARD, PROJECT_META["fps"])
    reset_scene()
    configure_render_settings(args.engine, args.samples, args.res)

    mat_lib = MaterialLibrary()
    mats = mat_lib.build_all()

    rig = OpticX09Rig(mats)
    rig.build()

    envs = SpecialEnvironments(mats)
    envs.build_quad_split()
    envs.build_dreamscape_poolrooms()

    stage = StageAndHUD(mats)
    stage.build()

    vfx = CompositorVFX()
    vfx.build(bpy.context.scene)

    animator = MasterTimelineAnimator(rig, envs, stage, vfx)
    animator.animate_all()

    # Reset playhead to frame 1
    bpy.context.scene.frame_set(1)

    if args.save_blend:
        save_path = os.path.abspath(args.save_blend)
        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=save_path)
        print(f"[SAVED] Master scene saved to: {save_path}")

    print(
        f"[READY] Built '{PROJECT_META['title']}' | "
        f"{len(STORYBOARD)} shots | {PROJECT_META['total_frames']} frames @ {PROJECT_META['fps']} fps."
    )


def main() -> None:
    args = parse_args()
    build_master_scene(args)
    if args.mode in ("preview", "render"):
        render_selected_shots(args.mode, args.shots, os.path.abspath(args.output))


if __name__ == "__main__":
    main()
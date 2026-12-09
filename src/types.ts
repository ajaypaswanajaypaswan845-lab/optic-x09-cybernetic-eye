export interface SurrealTwist {
  node: string;
  title: string;
  description: string;
}

export interface ProjectMeta {
  title: string;
  concept: string;
  resolution: string;
  fps: number;
  duration_sec: number;
  total_frames: number;
  bpm: number;
  beat_sec: number;
  frames_per_beat: number;
  total_beats: number;
  surreal_twists: SurrealTwist[];
}

export interface StoryboardShot {
  id: string;
  section: string;
  start_sec: number;
  end_sec: number;
  beat_count: number;
  visual_layer: string;
  bg_layer: string;
  typography_hud_layer: string;
  vfx_transition: string;
  audio_cue: string;
}

export interface StoryboardData {
  project_meta: ProjectMeta;
  storyboard: StoryboardShot[];
}

export type EyeVariant =
  | 'standard'
  | 'split_shell'
  | 'tactical_barrel'
  | 'neural_pins'
  | 'overcharge'
  | 'thermal'
  | 'wireframe'
  | 'nvg'
  | 'outfit_tactical'
  | 'outfit_kintsugi'
  | 'outfit_tamagotchi'
  | 'outfit_amber';

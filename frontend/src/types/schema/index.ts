// Generated from backend/app/schema by npm run generate:types. Do not edit.

/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "Segment".
 */
export type Segment = ContentSegment | AnchorSegment;

export interface Turnnotes {
  [k: string]: unknown;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "AnchorSegment".
 */
export interface AnchorSegment {
  segment_type?: "anchor";
  timestamp: number;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "ContentSegment".
 */
export interface ContentSegment {
  segment_type?: "line";
  speaker_id: string;
  line: string;
  metadata: {
    [k: string]: unknown;
  };
  text_format?: "plain" | "markdown";
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "DraftRequest".
 */
export interface DraftRequest {
  whisper_transcript: WhisperTranscript;
  notation: "plain" | "jts";
  jts_config?: JtsConfig | null;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "WhisperTranscript".
 */
export interface WhisperTranscript {
  segments: WhisperSegment[];
  word_segments?: WhisperWordSegment[];
  language?: string | null;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "WhisperSegment".
 */
export interface WhisperSegment {
  start: number;
  end: number;
  text: string;
  words?: WhisperWordSegment[];
  avg_logprob?: number | null;
  speaker?: string | null;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "WhisperWordSegment".
 */
export interface WhisperWordSegment {
  word: string;
  start?: number | null;
  end?: number | null;
  score?: number | null;
  speaker?: string | null;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "JtsConfig".
 */
export interface JtsConfig {
  fast_pace_scaler?: number;
  slow_pace_scaler?: number;
  slower_pace_scaler?: number;
  small_pause?: number;
  long_pause?: number;
  uncertainty_threshold?: number;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "ExportRequest".
 */
export interface ExportRequest {
  transcript: Transcript;
  format: "txt" | "md" | "srt" | "ttml" | "csv" | "tex";
  include_timestamps?: boolean;
  include_speaker_labels?: boolean;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "Transcript".
 */
export interface Transcript {
  speakers: {
    [k: string]: Speaker;
  };
  segments: Segment[];
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "Speaker".
 */
export interface Speaker {
  speaker_id: string;
  name: string;
  avg_relative_word_duration: number;
}
/**
 * This interface was referenced by `Turnnotes`'s JSON-Schema
 * via the `definition` "WhisperConfig".
 */
export interface WhisperConfig {
  model?:
    | "tiny.en"
    | "tiny"
    | "base.en"
    | "base"
    | "small.en"
    | "small"
    | "medium.en"
    | "medium"
    | "large-v1"
    | "large-v2"
    | "large-v3"
    | "large"
    | "large-v3-turbo"
    | "turbo"
    | "distil-medium.en"
    | "distil-small.en"
    | "distil-large-v2"
    | "distil-large-v3"
    | "distil-large-v3.5";
  language?: string;
  device?: "cpu" | "cuda";
  compute_type?: "default" | "int8" | "float32" | "float16";
  batch_size?: number;
  diarize?: boolean;
  min_speakers?: number | null;
  max_speakers?: number | null;
}

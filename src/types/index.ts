// Core Types für TikTok Reel Creator
export interface MediaAsset {
  readonly id: string
  readonly type: 'image' | 'audio'
  readonly file: File
  readonly url: string
  readonly name: string
  readonly size: number
  readonly lastModified: number
}

export interface ImageAsset extends MediaAsset {
  readonly type: 'image'
  readonly dimensions: Readonly<{
    width: number
    height: number
    aspectRatio: number
  }>
}

export interface AudioAsset extends MediaAsset {
  readonly type: 'audio'
  readonly duration: number
  readonly sampleRate?: number
  readonly channels?: number
}

export interface AudioSelection {
  readonly audioAsset: AudioAsset
  readonly startTime: number
  readonly endTime: number
  readonly selectedDuration: number
}

export interface VideoSettings {
  readonly width: number
  readonly height: number
  readonly fps: number
  readonly duration: number
  readonly format: 'mp4' | 'webm' | 'mov'
  readonly quality: VideoQuality
}

export type VideoQuality = 'high' | 'medium' | 'low'

export interface VideoCreationState {
  readonly stage: VideoCreationStage
  readonly progress: number
  readonly message: string
  readonly error?: Error | undefined
}

export type VideoCreationStage = 
  | 'idle'
  | 'preparing'
  | 'loading-assets'
  | 'processing-image'
  | 'processing-audio'
  | 'encoding'
  | 'completed'
  | 'error'

export interface TikTokReelConfig {
  readonly image: ImageAsset
  readonly audio: AudioSelection
  readonly settings: VideoSettings
}

export interface CanvasContext {
  readonly canvas: HTMLCanvasElement
  readonly context: CanvasRenderingContext2D
  readonly stream: MediaStream
}

// Error Types
export class VideoCreationError extends Error {
  constructor(
    message: string,
    public readonly stage: VideoCreationStage,
    public readonly cause?: Error
  ) {
    super(message)
    this.name = 'VideoCreationError'
  }
}

export class MediaValidationError extends Error {
  constructor(
    message: string,
    public readonly mediaType: 'image' | 'audio',
    public readonly file: File
  ) {
    super(message)
    this.name = 'MediaValidationError'
  }
}

// Utility Types
export type Result<T, E = Error> = {
  success: true
  data: T
} | {
  success: false
  error: E
}

export interface FileValidationRules {
  readonly maxSizeBytes: number
  readonly allowedTypes: readonly string[]
  readonly minDuration?: number
  readonly maxDuration?: number
}

// Constants
export const TIKTOK_ASPECT_RATIO = 9 / 16
export const DEFAULT_VIDEO_DURATION = 60 as const
export const MAX_VIDEO_DURATION = 180 as const // 3 Minuten
export const DEFAULT_VIDEO_FPS = 30 as const
export const TIKTOK_RESOLUTION = {
  width: 1080,
  height: 1920
} as const

export const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg', 
  'image/png',
  'image/webp'
] as const

export const SUPPORTED_AUDIO_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/m4a'
] as const

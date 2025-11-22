/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Canvas MediaRecorder API Support
interface CanvasRenderingContext2D {
  captureStream(frameRate?: number): MediaStream
}

interface HTMLCanvasElement {
  captureStream(frameRate?: number): MediaStream
}

// Video Creation Types
interface VideoCreationProgress {
  stage: 'preparing' | 'processing' | 'encoding' | 'completed' | 'error'
  progress: number
  message: string
}

interface MediaFile {
  file: File
  url: string
  duration?: number
  dimensions?: { width: number; height: number }
}

interface VideoExportSettings {
  format: 'mp4' | 'webm'
  quality: 'high' | 'medium' | 'low'
  fps: 30 | 60
  duration: number
}

import { FFmpeg } from '@ffmpeg/ffmpeg'
import type { 
  TikTokReelConfig, 
  VideoCreationState, 
  VideoCreationStage,
  Result
} from '@/types'
import { VideoCreationError } from '@/types'

export class CORSSafeFFmpegService {
  private ffmpeg: FFmpeg | null = null
  private isLoaded = false
  private isLoading = false
  private readonly stateCallbacks = new Set<(state: VideoCreationState) => void>()

  onStateChange(callback: (state: VideoCreationState) => void): () => void {
    this.stateCallbacks.add(callback)
    return () => this.stateCallbacks.delete(callback)
  }

  private updateState(
    stage: VideoCreationStage, 
    progress: number, 
    message: string, 
    error?: VideoCreationError
  ): void {
    const state: VideoCreationState = { stage, progress, message, error }
    this.stateCallbacks.forEach(callback => callback(state))
  }

  async initialize(): Promise<void> {
    if (this.isLoaded) return
    if (this.isLoading) {
      while (this.isLoading) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      return
    }

    this.isLoading = true
    
    try {
      this.updateState('preparing', 10, 'FFmpeg wird initialisiert (CORS-Safe)...')
      
      this.ffmpeg = new FFmpeg()
      
      this.ffmpeg.on('log', ({ message }) => {
        console.log('[CORS-Safe FFmpeg]', message)
      })

      this.ffmpeg.on('progress', ({ progress }) => {
        const percentage = Math.min(Math.max(progress * 100, 0), 100)
        this.updateState('encoding', 50 + (percentage * 0.4), 
          `Video wird gerendert... ${Math.round(percentage)}%`)
      })

      this.updateState('preparing', 30, 'FFmpeg wird geladen (ohne externe CDN)...')
      
      // Use default load method (no external URLs)
      await this.ffmpeg.load()
      
      this.updateState('preparing', 50, 'FFmpeg erfolgreich geladen!')
      this.isLoaded = true
      
    } catch (error) {
      this.updateState('error', 0, 'FFmpeg Initialisierung fehlgeschlagen', 
        new VideoCreationError(
          'FFmpeg konnte nicht geladen werden (CORS-Problem). Verwende MediaRecorder-Fallback.', 
          'preparing', 
          error instanceof Error ? error : undefined
        ))
      throw error
    } finally {
      this.isLoading = false
    }
  }

  async createTikTokVideo(config: TikTokReelConfig): Promise<Result<Blob, VideoCreationError>> {
    try {
      await this.initialize()
      
      if (!this.ffmpeg) {
        throw new VideoCreationError('FFmpeg nicht verfügbar', 'error')
      }

      this.updateState('loading-assets', 60, 'Medien werden vorbereitet...')

      // Convert image to suitable format
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')

      // Load and draw image
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
        img.src = config.image.url
      })

      // Set TikTok dimensions
      canvas.width = 1080
      canvas.height = 1920

      // Draw image centered and scaled
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height)
      const scaledWidth = img.width * scale
      const scaledHeight = img.height * scale
      const x = (canvas.width - scaledWidth) / 2
      const y = (canvas.height - scaledHeight) / 2

      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, x, y, scaledWidth, scaledHeight)

      // Convert canvas to image data
      const imageBlob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.9)
      })
      
      const imageData = new Uint8Array(await imageBlob.arrayBuffer())
      await this.ffmpeg.writeFile('input_image.jpg', imageData)

      // Prepare audio
      const audioData = new Uint8Array(await config.audio.audioAsset.file.arrayBuffer())
      await this.ffmpeg.writeFile('input_audio.mp3', audioData)

      this.updateState('processing-image', 70, 'Video wird erstellt...')

      // Simple FFmpeg command for TikTok format
      const command = [
        '-loop', '1', '-i', 'input_image.jpg',
        '-ss', config.audio.startTime.toString(),
        '-t', config.settings.duration.toString(),
        '-i', 'input_audio.mp3',
        '-c:v', 'libx264', '-preset', 'ultrafast',
        '-c:a', 'aac', '-b:a', '128k',
        '-shortest', '-y', 'output_video.mp4'
      ]

      this.updateState('encoding', 75, 'FFmpeg rendert Video...')

      await this.ffmpeg.exec(command)

      this.updateState('encoding', 95, 'Video wird finalisiert...')

      const outputData = await this.ffmpeg.readFile('output_video.mp4')
      const videoBlob = new Blob([outputData], { type: 'video/mp4' })

      await this.cleanup()

      this.updateState('completed', 100, 'Video erfolgreich erstellt!')

      return { success: true, data: videoBlob }

    } catch (error) {
      await this.cleanup().catch(() => {})
      
      const videoError = error instanceof VideoCreationError 
        ? error 
        : new VideoCreationError(
            'CORS-Safe FFmpeg fehlgeschlagen', 
            'encoding', 
            error instanceof Error ? error : undefined
          )
      
      this.updateState('error', 0, videoError.message, videoError)
      return { success: false, error: videoError }
    }
  }

  private async cleanup(): Promise<void> {
    if (!this.ffmpeg) return
    
    const files = ['input_image.jpg', 'input_audio.mp3', 'output_video.mp4']
    for (const file of files) {
      try {
        await this.ffmpeg.deleteFile(file)
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  }

  get isAvailable(): boolean {
    return this.isLoaded
  }

  get initializationProgress(): number {
    if (this.isLoaded) return 100
    if (this.isLoading) return 50
    return 0
  }
}

export const corsSeafeFFmpegService = new CORSSafeFFmpegService()

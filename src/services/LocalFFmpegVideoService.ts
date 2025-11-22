import { FFmpeg } from '@ffmpeg/ffmpeg'
import type { 
  TikTokReelConfig, 
  VideoCreationState, 
  VideoCreationStage,
  VideoSettings,
  ImageAsset,
  AudioSelection,
  Result
} from '@/types'
import { VideoCreationError } from '@/types'

export class LocalFFmpegVideoService {
  private ffmpeg: FFmpeg | null = null
  private isLoaded = false
  private isLoading = false
  private readonly stateCallbacks = new Set<(state: VideoCreationState) => void>()

  // State management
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

  // Simple FFmpeg initialization without external CDN
  async initialize(): Promise<void> {
    if (this.isLoaded) return
    if (this.isLoading) {
      // Wait for existing initialization
      while (this.isLoading) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      return
    }

    this.isLoading = true
    
    try {
      this.updateState('preparing', 10, 'FFmpeg wird initialisiert...')
      
      this.ffmpeg = new FFmpeg()
      
      // Setup logging
      this.ffmpeg.on('log', ({ message }) => {
        console.log('[FFmpeg]', message)
      })

      // Setup progress tracking
      this.ffmpeg.on('progress', ({ progress, time }) => {
        const percentage = Math.min(Math.max(progress * 100, 0), 100)
        this.updateState('encoding', 50 + (percentage * 0.4), 
          `Video wird gerendert... ${Math.round(percentage)}% (${Math.round(time / 1000000)}s)`)
      })

      this.updateState('preparing', 30, 'FFmpeg wird geladen...')
      
      // Try to load without external URLs (use default)
      try {
        await this.ffmpeg.load()
        console.log('✅ Successfully loaded FFmpeg with default configuration')
      } catch (defaultError) {
        console.warn('❌ Default FFmpeg load failed, trying alternative approach:', defaultError)
        
        // Alternative: Try to use a simpler configuration
        await this.ffmpeg.load({
          coreURL: new URL('/node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js', import.meta.url).href,
          wasmURL: new URL('/node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm', import.meta.url).href,
        })
      }
      
      this.updateState('preparing', 50, 'FFmpeg erfolgreich initialisiert!')
      this.isLoaded = true
      
    } catch (error) {
      this.updateState('error', 0, 'FFmpeg Initialisierung fehlgeschlagen', 
        new VideoCreationError('FFmpeg konnte nicht geladen werden. Verwende Fallback-Methode.', 'preparing', 
          error instanceof Error ? error : undefined))
      throw error
    } finally {
      this.isLoading = false
    }
  }

  // Main video creation method
  async createTikTokVideo(config: TikTokReelConfig): Promise<Result<Blob, VideoCreationError>> {
    try {
      // Try to initialize FFmpeg
      try {
        await this.initialize()
      } catch (initError) {
        // If initialization fails, throw error to trigger fallback
        throw new VideoCreationError(
          'FFmpeg nicht verfügbar - verwende MediaRecorder-Fallback', 
          'preparing',
          initError instanceof Error ? initError : undefined
        )
      }
      
      if (!this.ffmpeg) {
        throw new VideoCreationError('FFmpeg nicht verfügbar', 'error')
      }

      this.updateState('loading-assets', 60, 'Medien werden vorbereitet...')

      // Prepare files
      const imageData = await this.prepareImageFile(config.image)
      await this.ffmpeg.writeFile('input_image.jpg', imageData)

      const audioData = await this.prepareAudioFile(config.audio)
      await this.ffmpeg.writeFile('input_audio.mp3', audioData)

      this.updateState('processing-image', 70, 'Bild wird für TikTok-Format optimiert...')

      // Build and execute FFmpeg command
      const ffmpegCommand = this.buildFFmpegCommand(config.audio, config.settings)
      
      this.updateState('encoding', 75, 'Video wird mit Audio gerendert...')

      console.log('Executing FFmpeg command:', ffmpegCommand.join(' '))
      await this.ffmpeg.exec(ffmpegCommand)

      this.updateState('encoding', 95, 'Video wird finalisiert...')

      // Read output file
      const outputData = await this.ffmpeg.readFile('output_video.mp4')
      const videoBlob = new Blob([outputData], { type: 'video/mp4' })

      // Cleanup
      await this.cleanup()

      this.updateState('completed', 100, 'Video erfolgreich erstellt mit Audio!')

      return { success: true, data: videoBlob }

    } catch (error) {
      const videoError = error instanceof VideoCreationError 
        ? error 
        : new VideoCreationError(
            'FFmpeg Video-Erstellung fehlgeschlagen', 
            'encoding', 
            error instanceof Error ? error : undefined
          )
      
      this.updateState('error', 0, videoError.message, videoError)
      await this.cleanup().catch(() => {})
      
      return { success: false, error: videoError }
    }
  }

  // Prepare image file from ImageAsset
  private async prepareImageFile(imageAsset: ImageAsset): Promise<Uint8Array> {
    try {
      if (imageAsset.file) {
        const arrayBuffer = await imageAsset.file.arrayBuffer()
        return new Uint8Array(arrayBuffer)
      }
      
      // Fallback: fetch from URL
      const response = await fetch(imageAsset.url)
      const arrayBuffer = await response.arrayBuffer()
      return new Uint8Array(arrayBuffer)
    } catch (error) {
      throw new VideoCreationError('Bild konnte nicht geladen werden', 'processing-image', 
        error instanceof Error ? error : undefined)
    }
  }

  // Prepare audio file from AudioSelection
  private async prepareAudioFile(audioSelection: AudioSelection): Promise<Uint8Array> {
    try {
      const arrayBuffer = await audioSelection.audioAsset.file.arrayBuffer()
      return new Uint8Array(arrayBuffer)
    } catch (error) {
      throw new VideoCreationError('Audio konnte nicht geladen werden', 'processing-audio',
        error instanceof Error ? error : undefined)
    }
  }

  // Build simple but effective FFmpeg command
  private buildFFmpegCommand(audioSelection: AudioSelection, settings: VideoSettings): string[] {
    const { startTime } = audioSelection
    const duration = settings.duration

    return [
      // Input: Image (loop)
      '-loop', '1',
      '-i', 'input_image.jpg',
      
      // Input: Audio with time range
      '-ss', startTime.toString(),
      '-t', duration.toString(),
      '-i', 'input_audio.mp3',
      
      // Video processing: Scale and pad to TikTok format
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black',
      
      // Video encoding
      '-c:v', 'libx264',
      '-preset', 'fast',        // Faster encoding
      '-crf', '23',             // Good quality
      '-pix_fmt', 'yuv420p',    // Compatibility
      
      // Audio encoding
      '-c:a', 'aac',
      '-b:a', '128k',
      '-ar', '44100',
      '-ac', '2',
      
      // Duration and output
      '-t', duration.toString(),
      '-shortest',              // End when shortest stream ends
      '-y',                     // Overwrite output
      'output_video.mp4'
    ]
  }

  // Cleanup temporary files
  private async cleanup(): Promise<void> {
    if (!this.ffmpeg) return
    
    const filesToClean = ['input_image.jpg', 'input_audio.mp3', 'output_video.mp4']

    for (const file of filesToClean) {
      try {
        await this.ffmpeg.deleteFile(file)
      } catch (error) {
        console.warn(`Could not delete ${file}:`, error)
      }
    }
  }

  // Check availability
  get isAvailable(): boolean {
    return this.isLoaded
  }

  get initializationProgress(): number {
    if (this.isLoaded) return 100
    if (this.isLoading) return 50
    return 0
  }
}

// Export singleton instance
export const localFFmpegVideoService = new LocalFFmpegVideoService()

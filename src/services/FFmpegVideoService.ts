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

export class FFmpegVideoService {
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

  // FFmpeg initialization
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
      this.updateState('preparing', 10, 'FFmpeg wird initialisiert...')
      
      this.ffmpeg = new FFmpeg()
      
      // Setup logging for debugging
      this.ffmpeg.on('log', ({ message }) => {
        console.log('[FFmpeg]', message)
      })

      // Setup progress tracking
      this.ffmpeg.on('progress', ({ progress, time }) => {
        const percentage = Math.min(Math.max(progress * 100, 0), 100)
        this.updateState('encoding', 50 + (percentage * 0.4), 
          `Video wird gerendert... ${Math.round(percentage)}% (${Math.round(time / 1000000)}s)`)
      })

      this.updateState('preparing', 30, 'FFmpeg wird geladen (Standard-Konfiguration)...')
      
      // Use standard load - no external URLs to avoid CORS
      await this.ffmpeg.load()
      
      this.updateState('preparing', 50, 'FFmpeg erfolgreich initialisiert!')
      this.isLoaded = true
      
    } catch (error) {
      this.updateState('error', 0, 'FFmpeg Initialisierung fehlgeschlagen', 
        new VideoCreationError('FFmpeg nicht verfügbar - verwende MediaRecorder-Fallback', 'preparing', 
          error instanceof Error ? error : undefined))
      throw error
    } finally {
      this.isLoading = false
    }
  }

  // Main video creation method
  async createTikTokVideo(config: TikTokReelConfig): Promise<Result<Blob, VideoCreationError>> {
    try {
      // 1. Initialize FFmpeg
      await this.initialize()
      
      if (!this.ffmpeg) {
        throw new VideoCreationError('FFmpeg nicht verfügbar', 'error')
      }

      this.updateState('loading-assets', 60, 'Medien werden vorbereitet...')

      // 2. Prepare image file
      const imageData = await this.prepareImageFile(config.image)
      await this.ffmpeg.writeFile('input_image.jpg', imageData)

      // 3. Prepare audio file with time extraction
      const audioData = await this.prepareAudioFile(config.audio)
      await this.ffmpeg.writeFile('input_audio.mp3', audioData)

      this.updateState('processing-image', 70, 'Bild wird für TikTok-Format optimiert...')

      // 4. Build optimized FFmpeg command for TikTok
      const ffmpegCommand = this.buildFFmpegCommand(config.audio, config.settings)
      
      this.updateState('encoding', 75, 'Video wird mit Audio gerendert...')

      // 5. Execute FFmpeg rendering
      console.log('Executing FFmpeg command:', ffmpegCommand.join(' '))
      await this.ffmpeg.exec(ffmpegCommand)

      this.updateState('encoding', 95, 'Video wird finalisiert...')

      // 6. Read output file
      const outputData = await this.ffmpeg.readFile('output_video.mp4')
      const videoBlob = new Blob([outputData], { type: 'video/mp4' })

      // 7. Cleanup temporary files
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
      
      // Cleanup on error
      await this.cleanup().catch(() => {}) // Ignore cleanup errors
      
      return { success: false, error: videoError }
    }
  }

  // Prepare image file from ImageAsset
  private async prepareImageFile(imageAsset: ImageAsset): Promise<Uint8Array> {
    try {
      // Use the file directly if available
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
      // Use the original audio file
      const arrayBuffer = await audioSelection.audioAsset.file.arrayBuffer()
      return new Uint8Array(arrayBuffer)
    } catch (error) {
      throw new VideoCreationError('Audio konnte nicht geladen werden', 'processing-audio',
        error instanceof Error ? error : undefined)
    }
  }

  // Build optimized FFmpeg command for TikTok
  private buildFFmpegCommand(audioSelection: AudioSelection, settings: VideoSettings): string[] {
    const { startTime } = audioSelection
    const duration = settings.duration

    return [
      // Input: Image (loop)
      '-loop', '1',
      '-i', 'input_image.jpg',
      
      // Input: Audio with time range
      '-ss', startTime.toString(),                    // Start time for audio
      '-t', duration.toString(),                      // Duration to extract
      '-i', 'input_audio.mp3',
      
      // Video filters for TikTok optimization
      '-filter_complex', [
        // Scale and pad image to TikTok format (1080x1920, 9:16)
        '[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black[video]',
        // Audio processing - ensure proper format
        '[1:a]aformat=sample_fmts=s16:sample_rates=44100:channel_layouts=stereo[audio]'
      ].join(';'),
      
      // Map processed streams
      '-map', '[video]',
      '-map', '[audio]',
      
      // Video encoding settings (TikTok optimized)
      '-c:v', 'libx264',                             // H.264 codec
      '-preset', 'medium',                           // Balance speed/quality
      '-crf', '23',                                  // High quality (lower = better)
      '-profile:v', 'main',                          // H.264 Main profile
      '-level:v', '4.0',                             // H.264 level
      '-pix_fmt', 'yuv420p',                         // Pixel format for compatibility
      
      // Audio encoding settings
      '-c:a', 'aac',                                 // AAC codec (TikTok standard)
      '-b:a', '128k',                                // Audio bitrate
      '-ar', '44100',                                // Sample rate
      '-ac', '2',                                    // Stereo channels
      
      // Duration and optimization
      '-t', duration.toString(),                     // Final video duration
      '-movflags', '+faststart',                     // Web optimization
      '-avoid_negative_ts', 'make_zero',             // Fix timing issues
      
      // Output
      '-y',                                          // Overwrite output
      'output_video.mp4'
    ]
  }

  // Cleanup temporary files
  private async cleanup(): Promise<void> {
    if (!this.ffmpeg) return
    
    const filesToClean = [
      'input_image.jpg',
      'input_audio.mp3', 
      'output_video.mp4'
    ]

    for (const file of filesToClean) {
      try {
        await this.ffmpeg.deleteFile(file)
      } catch (error) {
        // Ignore deletion errors (file might not exist)
        console.warn(`Could not delete ${file}:`, error)
      }
    }
  }

  // Check if FFmpeg is available
  get isAvailable(): boolean {
    return this.isLoaded
  }

  // Get initialization progress
  get initializationProgress(): number {
    if (this.isLoaded) return 100
    if (this.isLoading) return 50
    return 0
  }
}

// Singleton instance
export const ffmpegVideoService = new FFmpegVideoService()

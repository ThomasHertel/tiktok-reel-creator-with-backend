import type { 
  TikTokReelConfig, 
  VideoCreationState, 
  VideoCreationStage,
  VideoSettings,
  ImageAsset,
  AudioSelection,
  Result,
  CanvasContext
} from '@/types'
import { 
  VideoCreationError
} from '@/types'
import { ImageProcessor } from '@/utils'
import { ffmpegVideoService } from './FFmpegVideoService'
import { localFFmpegVideoService } from './LocalFFmpegVideoService'
import { corsSeafeFFmpegService } from './CORSSafeFFmpegService'

export class VideoCreationService {
  private canvas: HTMLCanvasElement | null = null
  private mediaRecorder: MediaRecorder | null = null
  private recordedChunks: Blob[] = []
  private renderStartTime = 0

  private readonly stateCallbacks = new Set<(state: VideoCreationState) => void>()

  // Public API - Main video creation method (MediaRecorder primary until FFmpeg is stable)
  async createVideo(
    config: TikTokReelConfig, 
    useFFmpeg: boolean = false  // Disable FFmpeg by default until CORS issues are fully resolved
  ): Promise<Result<Blob, VideoCreationError>> {
    
    if (useFFmpeg) {
      console.log('🚀 Trying FFmpeg with multiple fallback strategies...')
      
      // Strategy 1: Try primary FFmpeg service (CDN-based)
      try {
        console.log('📡 Trying CDN-based FFmpeg...')
        const unsubscribeFFmpeg = ffmpegVideoService.onStateChange((state) => {
          this.stateCallbacks.forEach(callback => callback(state))
        })
        
        const result = await ffmpegVideoService.createTikTokVideo(config)
        unsubscribeFFmpeg()
        
        if (result.success) {
          console.log('✅ CDN-based FFmpeg succeeded!')
          return result
        }
      } catch (primaryError) {
        console.warn('⚠️ CDN-based FFmpeg failed:', primaryError)
      }
      
      // Strategy 2: Try CORS-safe FFmpeg (no external dependencies)
      try {
        console.log('🔒 Trying CORS-safe FFmpeg...')
        const unsubscribeCORS = corsSeafeFFmpegService.onStateChange((state) => {
          this.stateCallbacks.forEach(callback => callback(state))
        })
        
        const result = await corsSeafeFFmpegService.createTikTokVideo(config)
        unsubscribeCORS()
        
        if (result.success) {
          console.log('✅ CORS-safe FFmpeg succeeded!')
          return result
        }
      } catch (corsError) {
        console.warn('⚠️ CORS-safe FFmpeg failed:', corsError)
      }
      
      // Strategy 3: Try local FFmpeg service
      try {
        console.log('🏠 Trying local FFmpeg service...')
        const unsubscribeLocal = localFFmpegVideoService.onStateChange((state) => {
          this.stateCallbacks.forEach(callback => callback(state))
        })
        
        const result = await localFFmpegVideoService.createTikTokVideo(config)
        unsubscribeLocal()
        
        if (result.success) {
          console.log('✅ Local FFmpeg succeeded!')
          return result
        }
      } catch (localError) {
        console.warn('⚠️ Local FFmpeg failed:', localError)
      }
      
      // Final fallback: MediaRecorder
      console.log('🔄 All FFmpeg methods failed, using MediaRecorder fallback...')
      this.updateState('preparing', 0, 'FFmpeg nicht verfügbar, verwende Browser-Recording mit Audio-Fix...')
      return this.createVideoWithRecording(config)
      
    } else {
      console.log('🎥 Using MediaRecorder for video creation...')
      return this.createVideoWithRecording(config)
    }
  }

  // Check if any FFmpeg is available
  get isFFmpegAvailable(): boolean {
    return ffmpegVideoService.isAvailable || 
           localFFmpegVideoService.isAvailable || 
           corsSeafeFFmpegService.isAvailable
  }

  // Initialize FFmpeg (try all services)
  async initializeFFmpeg(): Promise<void> {
    // Try to initialize at least one FFmpeg service
    const initPromises = [
      ffmpegVideoService.initialize().catch(e => console.warn('CDN FFmpeg init failed:', e)),
      corsSeafeFFmpegService.initialize().catch(e => console.warn('CORS-safe FFmpeg init failed:', e)),
      localFFmpegVideoService.initialize().catch(e => console.warn('Local FFmpeg init failed:', e))
    ]
    
    await Promise.allSettled(initPromises)
    
    if (!this.isFFmpegAvailable) {
      console.warn('⚠️ No FFmpeg services available, will use MediaRecorder fallback')
    }
  }

  // Legacy MediaRecorder method (kept as fallback)
  private async createVideoWithRecording(config: TikTokReelConfig): Promise<Result<Blob, VideoCreationError>> {
    try {
      this.updateState('preparing', 0, 'Video-Erstellung wird vorbereitet...')
      
      const canvasResult = await this.initializeCanvas(config.settings)
      if (!canvasResult.success) {
        throw canvasResult.error
      }

      const { canvas, context } = canvasResult.data
      this.canvas = canvas

      this.updateState('loading-assets', 10, 'Medien werden geladen...')
      
      this.updateState('processing-image', 20, 'Bild wird verarbeitet...')
      
      const imageElement = await this.loadImage(config.image)
      
      this.updateState('processing-audio', 40, 'Audio wird vorbereitet...')
      
      const videoBlob = await this.recordVideo(
        canvas, 
        context, 
        imageElement, 
        config.audio,
        config.settings
      )

      this.updateState('completed', 100, 'Video erfolgreich erstellt!')
      
      return { success: true, data: videoBlob }
      
    } catch (error) {
      const videoError = error instanceof VideoCreationError 
        ? error 
        : new VideoCreationError(
            'Unbekannter Fehler bei der Video-Erstellung', 
            'error', 
            error instanceof Error ? error : undefined
          )
      
      this.updateState('error', 0, videoError.message, videoError)
      return { success: false, error: videoError }
      
    } finally {
      this.cleanup()
    }
  }

  onStateChange(callback: (state: VideoCreationState) => void): () => void {
    this.stateCallbacks.add(callback)
    return () => this.stateCallbacks.delete(callback)
  }

  // Private Implementation
  private async initializeCanvas(settings: VideoSettings): Promise<Result<CanvasContext, VideoCreationError>> {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = settings.width
      canvas.height = settings.height

      const context = canvas.getContext('2d')
      if (!context) {
        throw new VideoCreationError('Canvas-Context konnte nicht erstellt werden', 'preparing')
      }

      // Enable smooth rendering
      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'

      const stream = canvas.captureStream(settings.fps)
      
      return { 
        success: true, 
        data: { canvas, context, stream } 
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof VideoCreationError 
          ? error 
          : new VideoCreationError('Canvas-Initialisierung fehlgeschlagen', 'preparing', error instanceof Error ? error : undefined)
      }
    }
  }

  private async loadImage(imageAsset: ImageAsset): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      
      img.onload = () => resolve(img)
      img.onerror = () => reject(new VideoCreationError(
        'Bild konnte nicht geladen werden', 
        'processing-image'
      ))
      
      img.src = imageAsset.url
    })
  }

  private async recordVideo(
    canvas: HTMLCanvasElement,
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    audioSelection: AudioSelection,
    settings: VideoSettings
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      this.recordedChunks = []
      
      try {
        // Setup canvas stream
        const videoStream = canvas.captureStream(settings.fps)
        
        // Create audio element for the selected range
        const audio = new Audio()
        audio.src = audioSelection.audioAsset.url
        audio.crossOrigin = 'anonymous'
        
        // Wait for audio to be ready
        audio.addEventListener('canplay', () => {
          try {
            // Create Web Audio API context
            const audioContext = new AudioContext()
            
            // Create audio source and destination
            const audioSource = audioContext.createMediaElementSource(audio)
            const audioDestination = audioContext.createMediaStreamDestination()
            
            // Connect audio source ONLY to destination (for recording)
            // NO connection to audioContext.destination = silent recording!
            audioSource.connect(audioDestination)
            
            // Combine video and audio streams
            const combinedStream = new MediaStream([
              ...videoStream.getVideoTracks(),
              ...audioDestination.stream.getAudioTracks()
            ])
            
            // Create MediaRecorder with combined stream
            const mimeType = this.getMimeType(settings.format)
            
            this.mediaRecorder = new MediaRecorder(combinedStream, {
              mimeType,
              videoBitsPerSecond: this.getVideoBitrate(settings.quality),
              audioBitsPerSecond: 128000
            })

            this.mediaRecorder.ondataavailable = (event) => {
              if (event.data.size > 0) {
                this.recordedChunks.push(event.data)
              }
            }

            this.mediaRecorder.onstop = () => {
              audioContext.close()
              const blob = new Blob(this.recordedChunks, { type: mimeType })
              resolve(blob)
            }

            this.mediaRecorder.onerror = (event: Event) => {
              audioContext.close()
              const errorEvent = event as any
              reject(new VideoCreationError(
                'Fehler bei der Video-Aufzeichnung', 
                'encoding', 
                errorEvent.error instanceof Error ? errorEvent.error : undefined
              ))
            }

            // Start recording
            this.updateState('encoding', 50, 'Video wird aufgezeichnet (stille Aufnahme)...')
            this.mediaRecorder.start(100)
            
            // Set audio start time and play (silently for recording only)
            audio.currentTime = audioSelection.startTime
            audio.muted = true // Mute for silent recording
            
            setTimeout(() => {
              audio.play().then(() => {
                console.log('Audio recording started (silent mode)')
              }).catch((error) => {
                console.warn('Audio recording failed:', error)
              })
            }, 100)

            // Start render loop
            this.startRenderLoop(context, image, settings)

            // Stop recording after duration
            setTimeout(() => {
              audio.pause()
              if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
                this.mediaRecorder.stop()
              }
            }, settings.duration * 1000 + 100)
            
          } catch (audioError) {
            console.warn('Audio processing failed, recording video only:', audioError)
            this.recordVideoOnly(videoStream, settings, context, image, resolve, reject)
          }
        }, { once: true })
        
        audio.addEventListener('error', () => {
          console.warn('Audio loading failed, recording video only')
          this.recordVideoOnly(videoStream, settings, context, image, resolve, reject)
        }, { once: true })
        
        // Load the audio file
        audio.load()

      } catch (error) {
        reject(new VideoCreationError(
          'Setup der Video-Aufzeichnung fehlgeschlagen', 
          'encoding', 
          error instanceof Error ? error : undefined
        ))
      }
    })
  }

  // Fallback method for video-only recording when audio fails
  private recordVideoOnly(
    videoStream: MediaStream,
    settings: VideoSettings,
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    resolve: (blob: Blob) => void,
    reject: (error: VideoCreationError) => void
  ): void {
    try {
      const mimeType = this.getMimeType(settings.format)
      
      this.mediaRecorder = new MediaRecorder(videoStream, {
        mimeType,
        videoBitsPerSecond: this.getVideoBitrate(settings.quality)
      })

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data)
        }
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: mimeType })
        resolve(blob)
      }

      this.mediaRecorder.onerror = (event: Event) => {
        const errorEvent = event as any
        reject(new VideoCreationError(
          'Fehler bei der Video-Aufzeichnung', 
          'encoding', 
          errorEvent.error instanceof Error ? errorEvent.error : undefined
        ))
      }

      this.updateState('encoding', 50, 'Video wird aufgezeichnet (ohne Audio)...')
      this.mediaRecorder.start(100)
      
      this.startRenderLoop(context, image, settings)
      
      setTimeout(() => {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
          this.mediaRecorder.stop()
        }
      }, settings.duration * 1000)
      
    } catch (error) {
      reject(new VideoCreationError(
        'Video-only Aufzeichnung fehlgeschlagen', 
        'encoding', 
        error instanceof Error ? error : undefined
      ))
    }
  }

  private getMimeType(format: VideoSettings['format']): string {
    switch (format) {
      case 'mp4':
      case 'mov':
        // MOV ist technisch dasselbe wie MP4 Container für MediaRecorder
        // Versuche verschiedene MP4-Codecs für maximale TikTok-Kompatibilität
        const mp4Options = [
          'video/mp4;codecs="avc1.42E01E,mp4a.40.2"', // H.264 Baseline Profile + AAC (TikTok bevorzugt)
          'video/mp4;codecs="avc1.4D401E,mp4a.40.2"', // H.264 Main Profile + AAC  
          'video/mp4;codecs="avc1.64001E,mp4a.40.2"', // H.264 High Profile + AAC
          'video/mp4;codecs=h264,aac',                 // Generic H.264 + AAC
          'video/mp4;codecs=h264',                     // H.264 only
          'video/mp4'                                  // Generic MP4
        ]
        
        for (const mimeType of mp4Options) {
          if (MediaRecorder.isTypeSupported(mimeType)) {
            console.log(`Using ${format.toUpperCase()} codec:`, mimeType)
            return mimeType
          }
        }
        
        console.warn(`${format.toUpperCase()} not supported, falling back to WebM`)
        return this.getWebMType()
      
      case 'webm':
      default:
        return this.getWebMType()
    }
  }

  private getWebMType(): string {
    const webmOptions = [
      'video/webm;codecs="vp9,opus"',
      'video/webm;codecs="vp8,vorbis"',
      'video/webm;codecs=vp9',
      'video/webm'
    ]
    
    for (const mimeType of webmOptions) {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        console.log('Using WebM codec:', mimeType)
        return mimeType
      }
    }
    
    // Ultimate fallback
    return 'video/webm'
  }

  private startRenderLoop(
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    settings: VideoSettings
  ): void {
    const startTime = performance.now()
    this.renderStartTime = startTime // Track start time for progress calculation
    const frameDuration = 1000 / settings.fps
    let lastFrameTime = 0

    const render = (currentTime: number) => {
      if (currentTime - lastFrameTime >= frameDuration) {
        this.renderFrame(context, image, settings)
        lastFrameTime = currentTime
        
        // Update progress
        const elapsed = (currentTime - startTime) / 1000
        const progress = Math.min(50 + (elapsed / settings.duration) * 40, 90)
        this.updateState('encoding', progress, `Aufzeichnung läuft... ${Math.round(elapsed)}s`)
      }

      const elapsed = (currentTime - startTime) / 1000
      if (elapsed < settings.duration) {
        requestAnimationFrame(render)
      }
    }

    requestAnimationFrame(render)
  }

  private renderFrame(
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    settings: VideoSettings
  ): void {
    // Clear canvas
    context.fillStyle = '#000000'
    context.fillRect(0, 0, settings.width, settings.height)

    // Calculate image scaling and positioning
    const scaledDimensions = ImageProcessor.scaleImageToTikTokFormat(
      image.naturalWidth, 
      image.naturalHeight
    )

    const x = (settings.width - scaledDimensions.width) / 2
    const y = (settings.height - scaledDimensions.height) / 2

    // Draw image centered
    context.drawImage(
      image,
      x, y,
      scaledDimensions.width,
      scaledDimensions.height
    )

    // Add progress bar and audio visualization
    this.renderProgressBar(context, settings)
  }

  private renderProgressBar(
    context: CanvasRenderingContext2D,
    settings: VideoSettings
  ): void {
    const currentTime = performance.now()
    const elapsed = (currentTime - this.renderStartTime) / 1000
    const progress = Math.min(elapsed / settings.duration, 1)
    
    // Progress bar dimensions
    const barWidth = settings.width * 0.8
    const barHeight = 4
    const x = (settings.width - barWidth) / 2
    const y = settings.height - 60

    // Background bar
    context.fillStyle = 'rgba(255, 255, 255, 0.3)'
    context.fillRect(x, y, barWidth, barHeight)

    // Progress bar
    context.fillStyle = '#ff0050' // TikTok pink
    context.fillRect(x, y, barWidth * progress, barHeight)

    // Time display
    context.fillStyle = 'white'
    context.font = '14px Arial'
    context.textAlign = 'center'
    const timeText = `${Math.round(elapsed)}s / ${Math.round(settings.duration)}s`
    context.fillText(timeText, settings.width / 2, y - 10)
  }

  private getVideoBitrate(quality: VideoSettings['quality']): number {
    switch (quality) {
      case 'high': return 5000000   // 5 Mbps
      case 'medium': return 2500000 // 2.5 Mbps
      case 'low': return 1000000    // 1 Mbps
      default: return 2500000
    }
  }

  private updateState(
    stage: VideoCreationStage, 
    progress: number, 
    message: string, 
    error?: Error | undefined
  ): void {
    const state: VideoCreationState = {
      stage,
      progress,
      message,
      error
    }

    this.stateCallbacks.forEach(callback => {
      try {
        callback(state)
      } catch (err) {
        console.error('Error in state callback:', err)
      }
    })
  }

  private cleanup(): void {
    if (this.canvas) {
      this.canvas.remove()
      this.canvas = null
    }
    
    if (this.mediaRecorder) {
      this.mediaRecorder = null
    }
    
    this.recordedChunks = []
  }
}

// Singleton instance für die Anwendung
export const videoCreationService = new VideoCreationService()

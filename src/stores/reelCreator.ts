import { defineStore } from 'pinia'
import { ref, computed, readonly } from 'vue'
import type { 
  ImageAsset, 
  AudioAsset, 
  AudioSelection,
  VideoSettings, 
  VideoCreationState,
  TikTokReelConfig,
  Result
} from '@/types'
import { 
  TIKTOK_RESOLUTION, 
  DEFAULT_VIDEO_DURATION, 
  MAX_VIDEO_DURATION,
  DEFAULT_VIDEO_FPS 
} from '@/types'
import { ImageProcessor, AudioProcessor } from '@/utils'
import { videoCreationService } from '@/services/VideoCreationService'

export const useReelCreatorStore = defineStore('reelCreator', () => {
  // State
  const imageAsset = ref<ImageAsset | null>(null)
  const audioAsset = ref<AudioAsset | null>(null)
  const audioSelection = ref<AudioSelection | null>(null)
  const videoSettings = ref<VideoSettings>({
    width: TIKTOK_RESOLUTION.width,
    height: TIKTOK_RESOLUTION.height,
    fps: DEFAULT_VIDEO_FPS,
    duration: DEFAULT_VIDEO_DURATION,
    format: 'mp4', // MP4 als Standard für TikTok
    quality: 'medium'
  })
  
  const creationState = ref<VideoCreationState>({
    stage: 'idle',
    progress: 0,
    message: '',
    error: undefined
  })
  
  const isLoading = ref(false)
  const generatedVideoBlob = ref<Blob | null>(null)
  const generatedVideoUrl = ref<string | null>(null)

  // Computed
  const canCreateVideo = computed(() => 
    imageAsset.value !== null && 
    audioSelection.value !== null && 
    !isLoading.value &&
    creationState.value.stage !== 'encoding'
  )

  const hasGeneratedVideo = computed(() => 
    generatedVideoBlob.value !== null
  )

  const isProcessing = computed(() => 
    isLoading.value || 
    ['preparing', 'loading-assets', 'processing-image', 'processing-audio', 'encoding'].includes(creationState.value.stage)
  )

  const videoConfig = computed((): TikTokReelConfig | null => {
    if (!imageAsset.value || !audioSelection.value) return null
    
    return {
      image: imageAsset.value,
      audio: audioSelection.value,
      settings: videoSettings.value
    }
  })

  const maxVideoDuration = computed(() => {
    if (audioSelection.value) {
      return Math.min(audioSelection.value.selectedDuration, MAX_VIDEO_DURATION)
    }
    return MAX_VIDEO_DURATION
  })

  // Actions
  async function setImageFile(file: File): Promise<Result<void, Error>> {
    try {
      isLoading.value = true
      
      // Clear existing image
      if (imageAsset.value) {
        URL.revokeObjectURL(imageAsset.value.url)
      }

      const result = await ImageProcessor.createImageAsset(file)
      if (!result.success) {
        return result
      }

      imageAsset.value = result.data
      
      // Auto-adjust video duration based on audio if available
      if (audioSelection.value) {
        adjustVideoDuration()
      }

      return { success: true, data: undefined }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error('Unbekannter Fehler beim Setzen des Bildes')
      }
    } finally {
      isLoading.value = false
    }
  }

  async function setAudioFile(file: File): Promise<Result<void, Error>> {
    try {
      isLoading.value = true
      
      // Clear existing audio
      if (audioAsset.value) {
        URL.revokeObjectURL(audioAsset.value.url)
      }

      const result = await AudioProcessor.createAudioAsset(file)
      if (!result.success) {
        return result
      }

      audioAsset.value = result.data
      
      // Create initial audio selection (first 60 seconds or full duration)
      const initialDuration = Math.min(result.data.duration, DEFAULT_VIDEO_DURATION)
      audioSelection.value = {
        audioAsset: result.data,
        startTime: 0,
        endTime: initialDuration,
        selectedDuration: initialDuration
      }
      
      adjustVideoDuration()

      return { success: true, data: undefined }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error('Unbekannter Fehler beim Setzen der Audio-Datei')
      }
    } finally {
      isLoading.value = false
    }
  }

  function setAudioSelection(selection: AudioSelection): void {
    audioSelection.value = selection
    adjustVideoDuration()
    clearGeneratedVideo()
  }

  function updateVideoSettings(newSettings: Partial<VideoSettings>): void {
    const updatedSettings = { ...videoSettings.value, ...newSettings }
    
    // Ensure duration doesn't exceed audio selection
    if (audioSelection.value && newSettings.duration) {
      const maxDuration = Math.min(audioSelection.value.selectedDuration, MAX_VIDEO_DURATION)
      if (newSettings.duration > maxDuration) {
        updatedSettings.duration = maxDuration
      }
    }
    
    videoSettings.value = updatedSettings
    
    // Clear generated video if settings changed
    if (generatedVideoBlob.value) {
      clearGeneratedVideo()
    }
  }

  async function createVideo(): Promise<Result<Blob, Error>> {
    if (!videoConfig.value) {
      return {
        success: false,
        error: new Error('Bild und Audio müssen ausgewählt werden')
      }
    }

    try {
      clearGeneratedVideo()
      
      // Subscribe to creation state updates
      const unsubscribe = videoCreationService.onStateChange((state) => {
        creationState.value = state
      })

      // Use FFmpeg by default for better audio support and speed
      const result = await videoCreationService.createVideo(videoConfig.value, true)
      
      unsubscribe()

      if (result.success) {
        generatedVideoBlob.value = result.data
        generatedVideoUrl.value = URL.createObjectURL(result.data)
      }

      return result
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error('Unbekannter Fehler bei der Video-Erstellung')
      }
    }
  }

  function downloadVideo(filename?: string): void {
    if (!generatedVideoBlob.value) {
      throw new Error('Kein Video zum Herunterladen verfügbar')
    }

    const link = document.createElement('a')
    link.href = generatedVideoUrl.value!
    
    // Use correct file extension based on format
    let extension = 'mp4' // Default
    switch (videoSettings.value.format) {
      case 'mp4': extension = 'mp4'; break
      case 'mov': extension = 'mov'; break
      case 'webm': extension = 'webm'; break
    }
    
    link.download = filename || `tiktok-reel-${Date.now()}.${extension}`
    
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function clearGeneratedVideo(): void {
    if (generatedVideoUrl.value) {
      URL.revokeObjectURL(generatedVideoUrl.value)
      generatedVideoUrl.value = null
    }
    generatedVideoBlob.value = null
    
    creationState.value = {
      stage: 'idle',
      progress: 0,
      message: '',
      error: undefined
    }
  }

  function clearImageAsset(): void {
    if (imageAsset.value) {
      URL.revokeObjectURL(imageAsset.value.url)
      imageAsset.value = null
    }
    clearGeneratedVideo()
  }

  function clearAudioAsset(): void {
    if (audioAsset.value) {
      URL.revokeObjectURL(audioAsset.value.url)
      audioAsset.value = null
    }
    audioSelection.value = null
    clearGeneratedVideo()
  }

  function clearAllAssets(): void {
    clearImageAsset()
    clearAudioAsset()
    clearGeneratedVideo()
  }

  function resetVideoSettings(): void {
    const updatedSettings = {
      width: TIKTOK_RESOLUTION.width,
      height: TIKTOK_RESOLUTION.height,
      fps: DEFAULT_VIDEO_FPS,
      duration: DEFAULT_VIDEO_DURATION,
      format: 'mp4' as const, // MP4 als Standard für TikTok
      quality: 'medium' as const
    }
    videoSettings.value = updatedSettings
    clearGeneratedVideo()
  }

  // Private helper functions
  function adjustVideoDuration(): void {
    if (!audioSelection.value) return

    const selectedDuration = audioSelection.value.selectedDuration
    
    // Limit to maximum duration
    const maxDuration = Math.min(selectedDuration, MAX_VIDEO_DURATION)
    
    if (maxDuration !== videoSettings.value.duration) {
      const updatedSettings = { ...videoSettings.value, duration: maxDuration }
      videoSettings.value = updatedSettings
    }
  }

  // Cleanup function for component unmount
  function cleanup(): void {
    clearAllAssets()
  }

  // Return reactive state and actions
  return {
    // Readonly state
    imageAsset: readonly(imageAsset),
    audioAsset: readonly(audioAsset),
    audioSelection: readonly(audioSelection),
    videoSettings: readonly(videoSettings),
    creationState: readonly(creationState),
    isLoading: readonly(isLoading),
    generatedVideoBlob: readonly(generatedVideoBlob),
    generatedVideoUrl: readonly(generatedVideoUrl),
    
    // Computed properties
    canCreateVideo,
    hasGeneratedVideo,
    isProcessing,
    videoConfig,
    maxVideoDuration,
    
    // Actions
    setImageFile,
    setAudioFile,
    setAudioSelection,
    updateVideoSettings,
    createVideo,
    downloadVideo,
    clearGeneratedVideo,
    clearImageAsset,
    clearAudioAsset,
    clearAllAssets,
    resetVideoSettings,
    cleanup
  }
})

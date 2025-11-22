import type { 
  Result, 
  ImageAsset, 
  AudioAsset, 
  FileValidationRules
} from '@/types'
import { 
  SUPPORTED_IMAGE_TYPES, 
  SUPPORTED_AUDIO_TYPES,
  TIKTOK_RESOLUTION,
  MediaValidationError 
} from '@/types'

// Media Validation Utilities
export class MediaValidator {
  private static readonly IMAGE_RULES: FileValidationRules = {
    maxSizeBytes: 10 * 1024 * 1024, // 10MB
    allowedTypes: [...SUPPORTED_IMAGE_TYPES]
  }

  private static readonly AUDIO_RULES: FileValidationRules = {
    maxSizeBytes: 50 * 1024 * 1024, // 50MB
    allowedTypes: [...SUPPORTED_AUDIO_TYPES],
    minDuration: 1,
    maxDuration: 180 // 3 minutes
  }

  static validateImageFile(file: File): Result<void, MediaValidationError> {
    return this.validateFile(file, this.IMAGE_RULES, 'image')
  }

  static validateAudioFile(file: File): Result<void, MediaValidationError> {
    return this.validateFile(file, this.AUDIO_RULES, 'audio')
  }

  private static validateFile(
    file: File, 
    rules: FileValidationRules, 
    type: 'image' | 'audio'
  ): Result<void, MediaValidationError> {
    // File size validation
    if (file.size > rules.maxSizeBytes) {
      return {
        success: false,
        error: new MediaValidationError(
          `Datei ist zu groß. Maximum: ${this.formatFileSize(rules.maxSizeBytes)}`,
          type,
          file
        )
      }
    }

    // File type validation
    if (!rules.allowedTypes.includes(file.type)) {
      return {
        success: false,
        error: new MediaValidationError(
          `Dateityp nicht unterstützt: ${file.type}. Erlaubt: ${rules.allowedTypes.join(', ')}`,
          type,
          file
        )
      }
    }

    return { success: true, data: undefined }
  }

  private static formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIndex = 0

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024
      unitIndex++
    }

    return `${Math.round(size * 100) / 100} ${units[unitIndex]!}`
  }
}

// Image Processing Utilities
export class ImageProcessor {
  static async createImageAsset(file: File): Promise<Result<ImageAsset, Error>> {
    try {
      const validation = MediaValidator.validateImageFile(file)
      if (!validation.success) {
        return validation
      }

      const dimensions = await this.getImageDimensions(file)
      const url = URL.createObjectURL(file)

      const asset: ImageAsset = {
        id: this.generateId(),
        type: 'image',
        file,
        url,
        name: file.name,
        size: file.size,
        lastModified: file.lastModified,
        dimensions: {
          width: dimensions.width,
          height: dimensions.height,
          aspectRatio: dimensions.width / dimensions.height
        }
      }

      return { success: true, data: asset }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error('Unbekannter Fehler beim Verarbeiten des Bildes')
      }
    }
  }

  private static async getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      
      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        })
        URL.revokeObjectURL(img.src)
      }

      img.onerror = () => {
        URL.revokeObjectURL(img.src)
        reject(new Error('Bild konnte nicht geladen werden'))
      }

      img.src = URL.createObjectURL(file)
    })
  }

  static scaleImageToTikTokFormat(
    originalWidth: number, 
    originalHeight: number
  ): { width: number; height: number; scale: number } {
    const targetAspectRatio = TIKTOK_RESOLUTION.width / TIKTOK_RESOLUTION.height
    const sourceAspectRatio = originalWidth / originalHeight

    let scale: number
    if (sourceAspectRatio > targetAspectRatio) {
      // Image is wider than target - scale by height
      scale = TIKTOK_RESOLUTION.height / originalHeight
    } else {
      // Image is taller than target - scale by width  
      scale = TIKTOK_RESOLUTION.width / originalWidth
    }

    return {
      width: Math.round(originalWidth * scale),
      height: Math.round(originalHeight * scale),
      scale
    }
  }

  private static generateId(): string {
    return `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// Audio Processing Utilities
export class AudioProcessor {
  static async createAudioAsset(file: File): Promise<Result<AudioAsset, Error>> {
    try {
      const validation = MediaValidator.validateAudioFile(file)
      if (!validation.success) {
        return validation
      }

      const duration = await this.getAudioDuration(file)
      const url = URL.createObjectURL(file)

      const asset: AudioAsset = {
        id: this.generateId(),
        type: 'audio',
        file,
        url,
        name: file.name,
        size: file.size,
        lastModified: file.lastModified,
        duration
      }

      return { success: true, data: asset }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error('Unbekannter Fehler beim Verarbeiten der Audio-Datei')
      }
    }
  }

  private static async getAudioDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
      const audio = new Audio()
      
      audio.addEventListener('loadedmetadata', () => {
        resolve(audio.duration)
        URL.revokeObjectURL(audio.src)
      })

      audio.addEventListener('error', () => {
        URL.revokeObjectURL(audio.src)
        reject(new Error('Audio-Datei konnte nicht geladen werden'))
      })

      audio.src = URL.createObjectURL(file)
    })
  }

  private static generateId(): string {
    return `audio_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// General Utility Functions
export const formatDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

export const formatFileSize = (bytes: number): string => {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${Math.round(size * 100) / 100} ${units[unitIndex]!}`
}

export const generateUniqueId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

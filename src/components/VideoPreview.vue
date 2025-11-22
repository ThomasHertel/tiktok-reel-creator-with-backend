<template>
  <v-card>
    <v-card-title>
      <v-icon start color="success">mdi-video-check</v-icon>
      Video-Vorschau
    </v-card-title>
    
    <v-card-text>
      <!-- Video Player -->
      <div class="video-container mb-4">
        <video
          ref="videoElement"
          :src="videoUrl"
          controls
          preload="metadata"
          class="video-player"
          @loadedmetadata="onVideoLoaded"
          @error="onVideoError"
        >
          Ihr Browser unterstützt das Video-Element nicht.
        </video>
        
        <!-- TikTok Overlay Simulation -->
        <div class="tiktok-overlay">
          <div class="tiktok-ui">
            <!-- Right Side Actions -->
            <div class="actions-sidebar">
              <div class="action-button">
                <v-icon color="white">mdi-heart</v-icon>
                <span class="action-count">12.3K</span>
              </div>
              
              <div class="action-button">
                <v-icon color="white">mdi-comment</v-icon>
                <span class="action-count">1.2K</span>
              </div>
              
              <div class="action-button">
                <v-icon color="white">mdi-share</v-icon>
                <span class="action-count">856</span>
              </div>
            </div>
            
            <!-- Bottom Info -->
            <div class="bottom-info">
              <div class="user-info">
                <div class="username">@your_username</div>
                <div class="description">
                  Erstellt mit TikTok Reel Creator ✨ 
                  #tiktok #video #creator
                </div>
              </div>
              
              <!-- Music Info -->
              <div class="music-info">
                <v-icon size="small" class="mr-1">mdi-music</v-icon>
                <span class="music-text">
                  {{ musicText }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Video Info -->
      <v-row>
        <v-col cols="6">
          <div class="text-subtitle-2 mb-1">Auflösung</div>
          <div class="text-body-2 text-medium-emphasis">
            {{ resolution }}
          </div>
        </v-col>
        
        <v-col cols="6">
          <div class="text-subtitle-2 mb-1">Dauer</div>
          <div class="text-body-2 text-medium-emphasis">
            {{ duration }}
          </div>
        </v-col>
        
        <v-col cols="6">
          <div class="text-subtitle-2 mb-1">Dateigröße</div>
          <div class="text-body-2 text-medium-emphasis">
            {{ fileSize }}
          </div>
        </v-col>
        
        <v-col cols="6">
          <div class="text-subtitle-2 mb-1">Format</div>
          <div class="text-body-2 text-medium-emphasis">
            {{ videoFormat }}
          </div>
        </v-col>
      </v-row>
      
      <!-- Quality Badge -->
      <v-chip
        :color="qualityColor"
        variant="tonal"
        size="small"
        class="mt-3"
      >
        <v-icon start size="small">{{ qualityIcon }}</v-icon>
        {{ qualityText }}
      </v-chip>
      
      <!-- TikTok Ready Badge -->
      <v-chip
        color="success"
        variant="tonal" 
        size="small"
        class="mt-3 ml-2"
      >
        <v-icon start size="small">mdi-check-circle</v-icon>
        TikTok bereit
      </v-chip>
    </v-card-text>
    
    <!-- Action Buttons -->
    <v-card-actions>
      <!-- Download Button -->
      <v-btn
        color="primary"
        variant="elevated"
        size="large"
        :loading="isDownloading"
        @click="handleDownload"
      >
        <v-icon start>mdi-download</v-icon>
        Herunterladen
      </v-btn>
      
      <v-spacer />
      
      <!-- Share Button -->
      <v-btn
        color="success"
        variant="tonal"
        :disabled="!canShare"
        @click="handleShare"
      >
        <v-icon start>mdi-share-variant</v-icon>
        Teilen
      </v-btn>
      
      <!-- New Video Button -->
      <v-btn
        color="secondary"
        variant="text"
        @click="handleNewVideo"
      >
        <v-icon start>mdi-plus</v-icon>
        Neues Video
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { VideoSettings, AudioSelection } from '@/types'
import { formatFileSize, formatDuration } from '@/utils'

// Props
interface Props {
  videoUrl: string
  videoBlob: Blob
  settings: VideoSettings
  audioInfo?: AudioSelection | null
}

const props = withDefaults(defineProps<Props>(), {
  audioInfo: null
})

// Emits
interface Emits {
  'download': []
  'share': []
  'new-video': []
}

const emit = defineEmits<Emits>()

// Reactive state
const videoElement = ref<HTMLVideoElement>()
const isDownloading = ref(false)
const videoDuration = ref(0)
const videoResolution = ref({ width: 0, height: 0 })

// Computed properties
const resolution = computed(() => 
  `${props.settings.width} × ${props.settings.height}`
)

const duration = computed(() => 
  formatDuration(videoDuration.value || props.settings.duration)
)

const fileSize = computed(() => 
  formatFileSize(props.videoBlob.size)
)

const videoFormat = computed(() => 
  props.settings.format.toUpperCase()
)

const qualityText = computed(() => {
  switch (props.settings.quality) {
    case 'high': return 'Hohe Qualität'
    case 'medium': return 'Mittlere Qualität'  
    case 'low': return 'Niedrige Qualität'
    default: return 'Unbekannt'
  }
})

const qualityColor = computed(() => {
  switch (props.settings.quality) {
    case 'high': return 'success'
    case 'medium': return 'primary'
    case 'low': return 'warning'
    default: return 'grey'
  }
})

const qualityIcon = computed(() => {
  switch (props.settings.quality) {
    case 'high': return 'mdi-quality-high'
    case 'medium': return 'mdi-quality-medium'
    case 'low': return 'mdi-quality-low'
    default: return 'mdi-help-circle'
  }
})

const musicText = computed(() => {
  if (props.audioInfo) {
    const name = props.audioInfo.audioAsset.name.replace(/\.[^/.]+$/, '') // Remove extension
    const duration = formatDuration(props.audioInfo.selectedDuration)
    const text = `${name} (${duration})`
    return text.length > 30 ? `${text.substring(0, 30)}...` : text
  }
  return 'Original Audio'
})

const canShare = computed(() => 
  'share' in navigator && navigator.share !== undefined
)

// Methods
function onVideoLoaded(): void {
  if (videoElement.value) {
    videoDuration.value = videoElement.value.duration
    videoResolution.value = {
      width: videoElement.value.videoWidth,
      height: videoElement.value.videoHeight
    }
  }
}

function onVideoError(event: Event): void {
  console.error('Video load error:', event)
}

async function handleDownload(): Promise<void> {
  try {
    isDownloading.value = true
    emit('download')
  } finally {
    isDownloading.value = false
  }
}

async function handleShare(): Promise<void> {
  if (!canShare.value) return
  
  try {
    const file = new File([props.videoBlob], `tiktok-reel-${Date.now()}.${props.settings.format}`, {
      type: props.videoBlob.type
    })
    
    await navigator.share({
      title: 'TikTok Reel',
      text: 'Schau dir mein neues Video an!',
      files: [file]
    })
  } catch (error) {
    console.error('Error sharing:', error)
  }
}

function handleNewVideo(): void {
  emit('new-video')
}

// Lifecycle
onMounted(() => {
  // Auto-play video when component mounts
  if (videoElement.value) {
    videoElement.value.muted = true
    videoElement.value.play().catch(() => {
      // Auto-play failed, user interaction required
    })
  }
})
</script>

<style scoped>
.video-container {
  position: relative;
  max-width: 300px;
  margin: 0 auto;
  background: #000;
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 9/16;
}

.video-player {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tiktok-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  background: linear-gradient(
    transparent 0%,
    transparent 60%, 
    rgba(0, 0, 0, 0.3) 100%
  );
}

.tiktok-ui {
  position: relative;
  width: 100%;
  height: 100%;
  color: white;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.actions-sidebar {
  position: absolute;
  right: 12px;
  bottom: 120px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.action-button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.action-count {
  font-size: 11px;
  font-weight: 500;
  opacity: 0.9;
}

.bottom-info {
  position: absolute;
  bottom: 16px;
  left: 12px;
  right: 60px;
}

.user-info .username {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}

.user-info .description {
  font-size: 13px;
  opacity: 0.9;
  margin-bottom: 12px;
  line-height: 1.3;
}

.music-info {
  display: flex;
  align-items: center;
  font-size: 12px;
  opacity: 0.8;
}

.music-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* Responsive Design */
@media (max-width: 600px) {
  .video-container {
    max-width: 250px;
  }
  
  .actions-sidebar {
    right: 8px;
    bottom: 100px;
    gap: 12px;
  }
  
  .bottom-info {
    bottom: 12px;
    left: 8px;
    right: 50px;
  }
  
  .user-info .username {
    font-size: 13px;
  }
  
  .user-info .description {
    font-size: 12px;
  }
}
</style>

<template>
  <v-container fluid class="pa-4">
    <div class="text-center mb-6">
      <h1 class="text-h3 font-weight-bold mb-2">
        <v-icon size="large" color="primary" class="mr-2">
          mdi-video-plus
        </v-icon>
        TikTok Reel Creator
      </h1>
      <p class="text-subtitle-1 text-medium-emphasis">
        Erstelle professionelle TikTok Videos aus Bild und Audio
      </p>
    </div>

    <!-- Step Indicator -->
    <v-stepper
      v-model="currentStep"
      alt-labels
      class="mb-6"
      editable
    >
      <v-stepper-header>
        <v-stepper-item 
          :complete="currentStep > 1"
          :value="1"
          title="Medien hochladen"
          subtitle="Bild & Audio auswählen"
        />
        
        <v-divider />
        
        <v-stepper-item
          :complete="currentStep > 2" 
          :value="2"
          title="Einstellungen"
          subtitle="Video konfigurieren"
          :editable="!!hasRequiredAssets"
        />
        
        <v-divider />
        
        <v-stepper-item
          :complete="currentStep > 3"
          :value="3" 
          title="Erstellen"
          subtitle="Video generieren"
          :editable="!!hasRequiredAssets"
        />
        
        <v-divider />
        
        <v-stepper-item
          :value="4"
          title="Fertig"
          subtitle="Download & Teilen"
          :editable="!!store.hasGeneratedVideo"
        />
      </v-stepper-header>
    </v-stepper>

    <!-- Main Content -->
    <v-row>
      <!-- Left Column - Upload & Settings -->
      <v-col cols="12" lg="8">
        <!-- Step 1: File Uploads -->
        <v-card class="mb-4">
          <v-card-title>
            <v-icon start>mdi-upload</v-icon>
            Schritt 1: Medien hochladen
          </v-card-title>
          
          <v-card-text>
            <v-row>
              <!-- Image Upload -->
              <v-col cols="12" md="6">
                <FileUploadCard
                  :accepted-types="imageAcceptTypes"
                  upload-text="Bild hochladen"
                  upload-subtext="JPG, PNG, WebP bis 10MB"
                  button-text="Bild auswählen"
                  file-type="image"
                  :selected-file="imageFile"
                  :is-loading="store.isLoading"
                  :error-message="imageError"
                  @file-selected="handleImageSelected"
                  @file-cleared="handleImageCleared"
                  @error-cleared="clearImageError"
                />
              </v-col>
              
              <!-- Audio Upload -->
              <v-col cols="12" md="6">
                <FileUploadCard
                  :accepted-types="audioAcceptTypes"
                  upload-text="Audio hochladen"
                  upload-subtext="MP3, WAV, M4A bis 50MB"
                  button-text="Audio auswählen"
                  file-type="audio"
                  :selected-file="audioFile"
                  :is-loading="store.isLoading"
                  :error-message="audioError"
                  @file-selected="handleAudioSelected"
                  @file-cleared="handleAudioCleared"
                  @error-cleared="clearAudioError"
                />
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- Step 1.5: Audio Range Selector (appears after audio upload) -->
        <v-card 
          v-if="store.audioAsset && currentStep >= 1"
          class="mb-4"
        >
          <AudioRangeSelector
            :audio-asset="store.audioAsset"
            :initial-start-time="store.audioSelection?.startTime"
            :initial-end-time="store.audioSelection?.endTime"
            @selection-changed="handleAudioSelectionChanged"
            @confirm="handleAudioSelectionConfirmed"
          />
        </v-card>

        <!-- Step 2: Video Settings -->
        <v-card 
          v-if="currentStep >= 2"
          class="mb-4"
        >
          <VideoSettings
            :settings="store.videoSettings"
            :audio-selection="store.audioSelection"
            :max-duration="store.maxVideoDuration"
            :is-disabled="!hasRequiredAssets || store.isProcessing"
            @update:settings="handleSettingsUpdate"
            @reset="handleSettingsReset"
          />
          
          <!-- Navigation Buttons -->
          <v-card-actions v-if="hasRequiredAssets">
            <v-spacer />
            <v-btn
              color="primary"
              variant="elevated"
              @click="currentStep = 3"
            >
              <v-icon start>mdi-arrow-right</v-icon>
              Weiter zur Video-Erstellung
            </v-btn>
          </v-card-actions>
        </v-card>

        <!-- Step 3: Create Video -->
        <v-card v-if="currentStep >= 3">
          <v-card-title>
            <v-icon start>mdi-play-circle</v-icon>
            Schritt 3: Video erstellen
          </v-card-title>
          
          <v-card-text>
            <!-- FFmpeg Status -->
            <FFmpegStatus />
            
            <!-- Audio Warning -->
            <AudioWarning
              :show="showAudioWarning"
              @dismiss="showAudioWarning = false"
            />
            
            <!-- Create Button -->
            <div 
              v-if="!store.isProcessing && !store.hasGeneratedVideo"
              class="text-center mb-4"
            >
              <v-btn
                color="primary"
                size="x-large"
                variant="elevated"
                :disabled="!store.canCreateVideo"
                @click="handleCreateVideo"
              >
                <v-icon start>mdi-video-plus</v-icon>
                Video erstellen (Browser-Recording)
              </v-btn>
              
              <div class="text-caption text-medium-emphasis mt-2">
                🎵 Zuverlässige Video-Erstellung mit garantiertem Audio
              </div>
            </div>

            <!-- Progress Display -->
            <VideoCreationProgress
              v-if="store.isProcessing || store.hasGeneratedVideo || store.creationState.stage === 'error'"
              :state="store.creationState"
              @error-dismissed="handleErrorDismissed"
              @retry="handleCreateVideo"
              @download="handleDownload"
            />
          </v-card-text>
          
          <!-- Navigation -->
          <v-card-actions v-if="!store.isProcessing && !store.hasGeneratedVideo">
            <v-btn
              variant="text"
              @click="currentStep = 2"
            >
              <v-icon start>mdi-arrow-left</v-icon>
              Zurück zu Einstellungen
            </v-btn>
            <v-spacer />
          </v-card-actions>
        </v-card>
      </v-col>

      <!-- Right Column - Preview -->
      <v-col cols="12" lg="4">
        <!-- Asset Preview -->
        <v-card 
          v-if="hasRequiredAssets"
          class="mb-4"
        >
          <v-card-title>
            <v-icon start>mdi-eye</v-icon>
            Vorschau
          </v-card-title>
          
          <v-card-text>
            <!-- Image Preview -->
            <div v-if="store.imageAsset" class="mb-4">
              <div class="text-subtitle-2 mb-2">Bild (TikTok-Format: 9:16)</div>
              <div class="tiktok-preview-container">
                <v-img
                  :src="store.imageAsset.url"
                  :alt="store.imageAsset.name"
                  aspect-ratio="9/16"
                  height="320"
                  cover
                  class="rounded tiktok-preview"
                />
                <div class="preview-overlay">
                  <div class="preview-label">TikTok Vorschau</div>
                </div>
              </div>
              <div class="text-caption text-medium-emphasis mt-1">
                Original: {{ store.imageAsset.dimensions.width }}×{{ store.imageAsset.dimensions.height }} • 
                {{ formatFileSize(store.imageAsset.size) }}<br>
                TikTok: 1080×1920 (9:16)
              </div>
            </div>

            <!-- Audio Preview -->
            <div v-if="store.audioSelection" class="mb-4">
              <div class="text-subtitle-2 mb-2">Audio-Auswahl</div>
              <audio
                :src="store.audioSelection.audioAsset.url"
                controls
                class="w-100"
              />
              <div class="text-caption text-medium-emphasis mt-1">
                Bereich: {{ formatDuration(store.audioSelection.startTime) }} - {{ formatDuration(store.audioSelection.endTime) }} •
                Dauer: {{ formatDuration(store.audioSelection.selectedDuration) }} •
                {{ formatFileSize(store.audioSelection.audioAsset.size) }}
              </div>
            </div>

            <!-- Video Settings Preview -->
            <div class="mt-4">
              <div class="text-subtitle-2 mb-2">Video-Einstellungen</div>
              <v-list density="compact" class="bg-transparent">
                <v-list-item>
                  <template #prepend>
                    <v-icon size="small">mdi-monitor-cellphone</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2">
                    {{ store.videoSettings.width }}×{{ store.videoSettings.height }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item>
                  <template #prepend>
                    <v-icon size="small">mdi-clock</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2">
                    {{ formatDuration(store.videoSettings.duration) }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item>
                  <template #prepend>
                    <v-icon size="small">mdi-quality-high</v-icon>
                  </template>
                  <v-list-item-title class="text-body-2">
                    {{ store.videoSettings.quality }} @ {{ store.videoSettings.fps }}fps
                  </v-list-item-title>
                </v-list-item>
              </v-list>
            </div>
          </v-card-text>
        </v-card>

        <!-- Video Preview -->
        <VideoPreview
          v-if="store.hasGeneratedVideo"
          :video-url="store.generatedVideoUrl!"
          :video-blob="store.generatedVideoBlob!"
          :settings="store.videoSettings"
          :audio-info="store.audioSelection"
          @download="handleDownload"
          @share="handleShare"
          @new-video="handleNewVideo"
        />

        <!-- Help Card -->
        <v-card v-if="!hasRequiredAssets">
          <v-card-title>
            <v-icon start>mdi-help-circle</v-icon>
            Hilfe
          </v-card-title>
          
          <v-card-text>
            <v-list lines="two" class="bg-transparent">
              <v-list-item>
                <template #prepend>
                  <v-icon color="primary">mdi-numeric-1-circle</v-icon>
                </template>
                
                <v-list-item-title>Bild hochladen</v-list-item-title>
                <v-list-item-subtitle>
                  JPG, PNG oder WebP Datei bis 10MB
                </v-list-item-subtitle>
              </v-list-item>
              
              <v-list-item>
                <template #prepend>
                  <v-icon color="primary">mdi-numeric-2-circle</v-icon>
                </template>
                
                <v-list-item-title>Audio hinzufügen</v-list-item-title>
                <v-list-item-subtitle>
                  MP3, WAV oder M4A Datei bis 50MB
                </v-list-item-subtitle>
              </v-list-item>
              
              <v-list-item>
                <template #prepend>
                  <v-icon color="primary">mdi-numeric-3-circle</v-icon>
                </template>
                
                <v-list-item-title>Video erstellen</v-list-item-title>
                <v-list-item-subtitle>
                  Automatisch optimiert für TikTok (9:16)
                </v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Success Dialog -->
    <v-dialog
      v-model="showSuccessDialog"
      max-width="400"
    >
      <v-card>
        <v-card-title class="text-center">
          <v-icon color="success" size="large" class="mb-2">
            mdi-check-circle
          </v-icon>
          <div>Video erfolgreich erstellt!</div>
        </v-card-title>
        
        <v-card-text class="text-center">
          Ihr TikTok Video ist bereit zum Download oder Teilen.
        </v-card-text>
        
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="primary"
            variant="elevated"
            @click="handleDownload"
          >
            <v-icon start>mdi-download</v-icon>
            Herunterladen
          </v-btn>
          <v-btn
            variant="text"
            @click="showSuccessDialog = false"
          >
            Schließen
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Error Snackbar -->
    <v-snackbar
      v-model="showErrorSnackbar"
      color="error"
      timeout="5000"
    >
      {{ errorMessage }}
      
      <template #actions>
        <v-btn
          variant="text"
          @click="showErrorSnackbar = false"
        >
          Schließen
        </v-btn>
      </template>
    </v-snackbar>
      <BackendRenderDemo class="mt-8" />
  </v-container>
</template>

<script setup lang="ts">
import BackendRenderDemo from '@/components/BackendRenderDemo.vue'
import { ref, computed, watch, onUnmounted } from 'vue'
import { useReelCreatorStore } from '@/stores/reelCreator'
import { SUPPORTED_IMAGE_TYPES, SUPPORTED_AUDIO_TYPES } from '@/types'
import { formatFileSize, formatDuration } from '@/utils'
import FileUploadCard from '@/components/FileUploadCard.vue'
import VideoSettings from '@/components/VideoSettings.vue'
import VideoCreationProgress from '@/components/VideoCreationProgress.vue'
import VideoPreview from '@/components/VideoPreview.vue'
import AudioRangeSelector from '@/components/AudioRangeSelector.vue'
import AudioWarning from '@/components/AudioWarning.vue'
import FFmpegStatus from '@/components/FFmpegStatus.vue'
import type { VideoSettings as VideoSettingsType, AudioSelection } from '@/types'

// Store
const store = useReelCreatorStore()

// Reactive state
const currentStep = ref(1)
const imageError = ref<string>()
const audioError = ref<string>()
const showSuccessDialog = ref(false)
const showErrorSnackbar = ref(false)
const showAudioWarning = ref(true) // Show warning initially
const errorMessage = ref('')

// Computed properties
const hasRequiredAssets = computed(() => 
  store.imageAsset && store.audioSelection
)

const imageFile = computed(() => 
  store.imageAsset?.file || null
)

const audioFile = computed(() => 
  store.audioAsset?.file || null
)

const imageAcceptTypes = computed(() => 
  SUPPORTED_IMAGE_TYPES.join(',')
)

const audioAcceptTypes = computed(() => 
  SUPPORTED_AUDIO_TYPES.join(',')
)

// Watch for step progression
watch(
  () => [store.imageAsset, store.audioSelection, store.hasGeneratedVideo],
  ([image, audioSelection, hasVideo]) => {
    if (!image && !audioSelection) {
      currentStep.value = 1
    } else if (image && audioSelection && !hasVideo) {
      currentStep.value = Math.max(currentStep.value, 3) // Zeige Step 3 (Video erstellen)
    } else if (hasVideo) {
      currentStep.value = 4
    }
  },
  { immediate: true }
)

// Watch for creation completion
watch(
  () => store.creationState.stage,
  (stage) => {
    if (stage === 'completed') {
      showSuccessDialog.value = true
    }
  }
)

// Methods
async function handleImageSelected(file: File): Promise<void> {
  clearImageError()
  
  const result = await store.setImageFile(file)
  if (!result.success) {
    imageError.value = result.error.message
  }
}

function handleImageCleared(): void {
  store.clearImageAsset()
  clearImageError()
}

function clearImageError(): void {
  imageError.value = undefined
}

async function handleAudioSelected(file: File): Promise<void> {
  clearAudioError()
  
  const result = await store.setAudioFile(file)
  if (!result.success) {
    audioError.value = result.error.message
  }
}

function handleAudioCleared(): void {
  store.clearAudioAsset()
  clearAudioError()
}

function clearAudioError(): void {
  audioError.value = undefined
}

function handleSettingsUpdate(newSettings: Partial<VideoSettingsType>): void {
  store.updateVideoSettings(newSettings)
}

function handleSettingsReset(): void {
  store.resetVideoSettings()
}

async function handleCreateVideo(): Promise<void> {
  currentStep.value = 3
  
  const result = await store.createVideo()
  if (!result.success) {
    showError(result.error.message)
  }
}

function handleErrorDismissed(): void {
  // Error handling is managed by the store
}

function handleDownload(): void {
  try {
    store.downloadVideo()
    showSuccessDialog.value = false
  } catch (error) {
    showError('Fehler beim Download: ' + (error instanceof Error ? error.message : 'Unbekannter Fehler'))
  }
}

function handleShare(): void {
  // Share functionality handled by VideoPreview component
}

function handleNewVideo(): void {
  store.clearAllAssets()
  currentStep.value = 1
  showSuccessDialog.value = false
}

function showError(message: string): void {
  errorMessage.value = message
  showErrorSnackbar.value = true
}

function handleAudioSelectionChanged(selection: AudioSelection): void {
  store.setAudioSelection(selection)
}

function handleAudioSelectionConfirmed(selection: AudioSelection): void {
  store.setAudioSelection(selection)
  // Automatically advance to step 2 after confirming audio selection
  if (currentStep.value < 2) {
    currentStep.value = 2
  }
}

// Cleanup on unmount
onUnmounted(() => {
  store.cleanup()
})
</script>

<style scoped>
.v-stepper :deep(.v-stepper-header) {
  box-shadow: none;
  border-bottom: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.v-stepper :deep(.v-stepper-item) {
  padding: 16px 8px;
}

.w-100 {
  width: 100%;
}

/* Responsive adjustments */
@media (max-width: 960px) {
  .v-stepper :deep(.v-stepper-item__subtitle) {
    display: none;
  }
}

@media (max-width: 600px) {
  .text-h3 {
    font-size: 1.75rem !important;
  }
  
  .v-stepper :deep(.v-stepper-item__title) {
    font-size: 0.875rem;
  }
}

/* TikTok Preview Styles */
.tiktok-preview-container {
  position: relative;
  display: inline-block;
  max-width: 180px; /* 9:16 aspect ratio optimized */
  margin: 0 auto;
}

.tiktok-preview {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border: 2px solid rgba(var(--v-theme-primary), 0.3);
  transition: all 0.2s ease;
}

.tiktok-preview:hover {
  transform: scale(1.02);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.preview-overlay {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
}

.preview-label {
  background: rgba(0, 0, 0, 0.7);
  color: white;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 4px;
  backdrop-filter: blur(4px);
}

/* Responsive TikTok preview */
@media (max-width: 600px) {
  .tiktok-preview-container {
    max-width: 140px;
  }
}
</style>

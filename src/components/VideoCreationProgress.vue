<template>
  <v-card :loading="isProcessing">
    <v-card-title>
      <v-icon 
        :color="titleIconColor"
        start
      >
        {{ titleIcon }}
      </v-icon>
      Video-Erstellung
    </v-card-title>
    
    <v-card-text>
      <!-- Current Stage Info -->
      <div class="mb-4">
        <div class="d-flex align-center mb-2">
          <v-icon 
            :color="stageIconColor"
            class="mr-2"
          >
            {{ stageIcon }}
          </v-icon>
          <span class="text-subtitle-1 font-weight-medium">
            {{ stageTitle }}
          </span>
        </div>
        
        <div class="text-body-2 text-medium-emphasis">
          {{ state.message }}
        </div>
      </div>

      <!-- Progress Bar -->
      <div class="mb-4">
        <v-progress-linear
          :model-value="state.progress"
          :color="progressColor"
          :bg-color="progressBgColor"
          height="12"
          rounded
          striped
          :indeterminate="isIndeterminate"
        >
          <template #default="{ value }">
            <small class="text-white font-weight-bold">
              {{ Math.round(value) }}%
            </small>
          </template>
        </v-progress-linear>
        
        <div class="d-flex justify-space-between mt-1">
          <span class="text-caption text-medium-emphasis">
            Fortschritt
          </span>
          <span class="text-caption text-medium-emphasis">
            {{ Math.round(state.progress) }}%
          </span>
        </div>
      </div>

      <!-- Stage Timeline -->
      <v-timeline 
        density="compact"
        size="small"
        line-inset="12"
        class="mb-4"
      >
        <v-timeline-item
          v-for="timelineStage in timelineStages"
          :key="timelineStage.stage"
          :dot-color="getTimelineItemColor(timelineStage.stage)"
          :icon="getTimelineItemIcon(timelineStage.stage)"
          fill-dot
        >
          <div class="timeline-item-content">
            <div
              :class="[
                'text-body-2',
                'font-weight-medium',
                getTimelineItemColor(timelineStage.stage) === 'success' ? 'text-success' :
                getTimelineItemColor(timelineStage.stage) === 'primary' ? 'text-primary' :
                'text-medium-emphasis'
              ]"
            >
              {{ timelineStage.title }}
            </div>
            
            <div class="text-caption text-medium-emphasis">
              {{ timelineStage.description }}
            </div>
          </div>
        </v-timeline-item>
      </v-timeline>

      <!-- Error Display -->
      <v-alert
        v-if="state.error"
        type="error"
        variant="tonal"
        class="mb-4"
        :text="state.error.message"
        closable
        @click:close="$emit('error-dismissed')"
      />

      <!-- Success Display -->
      <v-alert
        v-if="state.stage === 'completed'"
        type="success"
        variant="tonal"
        class="mb-4"
      >
        <template #title>
          Video erfolgreich erstellt!
        </template>
        
        Das Video wurde erfolgreich generiert und kann jetzt heruntergeladen werden.
      </v-alert>

      <!-- Processing Info -->
      <v-card
        v-if="isProcessing && !state.error"
        variant="tonal"
        color="info"
        class="mt-4"
      >
        <v-card-text class="py-3">
          <div class="d-flex align-center">
            <v-progress-circular
              :size="20"
              :width="2"
              color="info"
              indeterminate
              class="mr-3"
            />
            <div>
              <div class="text-body-2 font-weight-medium">
                Video wird verarbeitet...
              </div>
              <div class="text-caption text-medium-emphasis">
                Bitte warten Sie, während das Video erstellt wird.
              </div>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </v-card-text>

    <!-- Action Buttons -->
    <v-card-actions v-if="showActions">
      <v-spacer />
      
      <v-btn
        v-if="state.stage === 'error'"
        color="error"
        variant="text"
        @click="$emit('retry')"
      >
        <v-icon start>mdi-refresh</v-icon>
        Wiederholen
      </v-btn>
      
      <v-btn
        v-if="state.stage === 'completed'"
        color="success"
        variant="elevated"
        @click="$emit('download')"
      >
        <v-icon start>mdi-download</v-icon>
        Video herunterladen
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { VideoCreationState, VideoCreationStage } from '@/types'

// Props
interface Props {
  state: VideoCreationState
  showActions?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showActions: true
})

// Emits
interface Emits {
  'error-dismissed': []
  'retry': []
  'download': []
}

defineEmits<Emits>()

// Timeline stages configuration
const timelineStages = [
  {
    stage: 'preparing' as const,
    title: 'Vorbereitung',
    description: 'Canvas und Recorder initialisieren'
  },
  {
    stage: 'loading-assets' as const, 
    title: 'Assets laden',
    description: 'Bild und Audio werden geladen'
  },
  {
    stage: 'processing-image' as const,
    title: 'Bild verarbeiten',
    description: 'Bild wird für TikTok optimiert'
  },
  {
    stage: 'processing-audio' as const,
    title: 'Audio verarbeiten', 
    description: 'Audio wird synchronisiert'
  },
  {
    stage: 'encoding' as const,
    title: 'Video encodieren',
    description: 'Finales Video wird erstellt'
  }
]

// Computed properties
const isProcessing = computed(() => 
  ['preparing', 'loading-assets', 'processing-image', 'processing-audio', 'encoding'].includes(props.state.stage)
)

const isIndeterminate = computed(() =>
  props.state.stage === 'preparing' || props.state.progress === 0
)

const stageTitle = computed(() => {
  switch (props.state.stage) {
    case 'idle': return 'Bereit'
    case 'preparing': return 'Vorbereitung läuft...'
    case 'loading-assets': return 'Assets werden geladen...'
    case 'processing-image': return 'Bild wird verarbeitet...'
    case 'processing-audio': return 'Audio wird verarbeitet...'
    case 'encoding': return 'Video wird encodiert...'
    case 'completed': return 'Abgeschlossen!'
    case 'error': return 'Fehler aufgetreten'
    default: return 'Unbekannter Status'
  }
})

const stageIcon = computed(() => {
  switch (props.state.stage) {
    case 'idle': return 'mdi-play-circle-outline'
    case 'preparing': return 'mdi-cog'
    case 'loading-assets': return 'mdi-download'
    case 'processing-image': return 'mdi-image-edit'
    case 'processing-audio': return 'mdi-waveform'
    case 'encoding': return 'mdi-video-box'
    case 'completed': return 'mdi-check-circle'
    case 'error': return 'mdi-alert-circle'
    default: return 'mdi-help-circle'
  }
})

const stageIconColor = computed(() => {
  switch (props.state.stage) {
    case 'completed': return 'success'
    case 'error': return 'error'
    case 'idle': return 'medium-emphasis'
    default: return 'primary'
  }
})

const titleIcon = computed(() => {
  if (props.state.stage === 'completed') return 'mdi-video-check'
  if (props.state.stage === 'error') return 'mdi-video-off'
  return 'mdi-video-plus'
})

const titleIconColor = computed(() => {
  if (props.state.stage === 'completed') return 'success'
  if (props.state.stage === 'error') return 'error'
  return 'primary'
})

const progressColor = computed(() => {
  if (props.state.stage === 'error') return 'error'
  if (props.state.stage === 'completed') return 'success'
  return 'primary'
})

const progressBgColor = computed(() => {
  return 'surface-variant'
})

// Timeline item helpers
function getTimelineItemColor(stage: VideoCreationStage): string {
  const currentStageIndex = timelineStages.findIndex(s => s.stage === props.state.stage)
  const itemStageIndex = timelineStages.findIndex(s => s.stage === stage)
  
  if (props.state.stage === 'error') {
    return itemStageIndex <= currentStageIndex ? 'error' : 'surface-variant'
  }
  
  if (props.state.stage === 'completed') {
    return 'success'
  }
  
  if (itemStageIndex < currentStageIndex) {
    return 'success'
  } else if (itemStageIndex === currentStageIndex) {
    return 'primary'
  } else {
    return 'surface-variant'
  }
}

function getTimelineItemIcon(stage: VideoCreationStage): string {
  const currentStageIndex = timelineStages.findIndex(s => s.stage === props.state.stage)
  const itemStageIndex = timelineStages.findIndex(s => s.stage === stage)
  
  if (props.state.stage === 'error' && itemStageIndex === currentStageIndex) {
    return 'mdi-alert-circle'
  }
  
  if (itemStageIndex < currentStageIndex || props.state.stage === 'completed') {
    return 'mdi-check'
  } else if (itemStageIndex === currentStageIndex && isProcessing.value) {
    return 'mdi-loading'
  }
  
  switch (stage) {
    case 'preparing': return 'mdi-cog-outline'
    case 'loading-assets': return 'mdi-download-outline'
    case 'processing-image': return 'mdi-image-outline'
    case 'processing-audio': return 'mdi-music-outline'
    case 'encoding': return 'mdi-video-outline'
    default: return 'mdi-circle-outline'
  }
}
</script>

<style scoped>
.v-progress-linear :deep(.v-progress-linear__background) {
  opacity: 0.3;
}

.v-timeline :deep(.v-timeline-item__body) {
  padding-bottom: 16px;
}
</style>

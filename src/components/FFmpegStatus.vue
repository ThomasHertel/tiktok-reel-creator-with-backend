<template>
  <v-card 
    v-if="showFFmpegInfo" 
    variant="tonal" 
    :color="ffmpegColor"
    class="mb-4"
  >
    <v-card-text class="py-3">
      <div class="d-flex align-center">
        <v-icon class="mr-3" :color="ffmpegColor">{{ ffmpegIcon }}</v-icon>
        <div>
          <div class="text-subtitle-2 font-weight-bold">
            {{ ffmpegTitle }}
          </div>
          <div class="text-caption text-medium-emphasis">
            {{ ffmpegDescription }}
          </div>
        </div>
        <v-spacer />
        <v-progress-circular
          v-if="isInitializing"
          indeterminate
          size="24"
          width="3"
        />
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ffmpegVideoService } from '@/services/FFmpegVideoService'
import { localFFmpegVideoService } from '@/services/LocalFFmpegVideoService'
import { corsSeafeFFmpegService } from '@/services/CORSSafeFFmpegService'

// Props
interface Props {
  show?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  show: true
})

// Computed properties for FFmpeg status (check all three services)
const isAvailable = computed(() => 
  ffmpegVideoService.isAvailable || 
  localFFmpegVideoService.isAvailable ||
  corsSeafeFFmpegService.isAvailable
)

const isInitializing = computed(() => {
  const primaryProgress = ffmpegVideoService.initializationProgress
  const localProgress = localFFmpegVideoService.initializationProgress
  const corsProgress = corsSeafeFFmpegService.initializationProgress
  
  return (primaryProgress > 0 && primaryProgress < 100) || 
         (localProgress > 0 && localProgress < 100) ||
         (corsProgress > 0 && corsProgress < 100)
})

const showFFmpegInfo = computed(() => props.show)

const ffmpegColor = computed(() => {
  if (isInitializing.value) return 'orange'
  if (isAvailable.value) return 'success'
  return 'info'
})

const ffmpegIcon = computed(() => {
  if (isInitializing.value) return 'mdi-loading'
  if (isAvailable.value) return 'mdi-rocket'
  return 'mdi-information'
})

const ffmpegTitle = computed(() => {
  if (isInitializing.value) return 'FFmpeg wird versucht...'
  if (isAvailable.value) return 'Browser-Recording aktiv'
  return 'Browser-Recording-Engine'
})

const ffmpegDescription = computed(() => {
  if (isInitializing.value) return 'Erste Initialisierung - wird versucht...'
  if (isAvailable.value) return 'FFmpeg geladen - aktuell wird MediaRecorder für Stabilität verwendet'
  return 'MediaRecorder aktiv - zuverlässige Browser-basierte Video-Erstellung'
})
</script>

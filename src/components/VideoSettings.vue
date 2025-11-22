<template>
  <v-card>
    <v-card-title>
      <v-icon start>mdi-cog</v-icon>
      Video-Einstellungen
    </v-card-title>
    
    <v-card-text>
      <v-row>
        <!-- Duration Setting -->
        <v-col cols="12" md="6">
          <div class="mb-4">
            <v-label class="text-subtitle-2 mb-2 d-block">
              Video-Dauer
            </v-label>
            
            <v-slider
              :model-value="settings.duration"
              :min="minDuration"
              :max="maxDuration" 
              :step="1"
              :disabled="isDisabled || false"
              thumb-label="always"
              show-ticks="always"
              :tick-labels="durationTickLabels"
              color="primary"
              @update:model-value="updateDuration"
            >
              <template #thumb-label="{ modelValue }">
                {{ formatDuration(modelValue) }}
              </template>
            </v-slider>
            
            <div class="text-caption text-medium-emphasis mt-1">
              Empfohlen: 15-30 Sekunden für TikTok
            </div>
          </div>
        </v-col>
        
        <!-- Quality Setting -->
        <v-col cols="12" md="6">
          <v-select
            :model-value="settings.quality"
            :items="qualityOptions"
            :disabled="isDisabled || false"
            label="Video-Qualität"
            variant="outlined"
            density="comfortable"
            @update:model-value="updateQuality"
          >
            <template #item="{ props: itemProps, item }">
              <v-list-item v-bind="itemProps">
                <template #prepend>
                  <v-icon :color="item.raw.color">
                    {{ item.raw.icon }}
                  </v-icon>
                </template>
                
                <v-list-item-title>
                  {{ item.raw.title }}
                </v-list-item-title>
                
                <v-list-item-subtitle>
                  {{ item.raw.subtitle }}
                </v-list-item-subtitle>
              </v-list-item>
            </template>
          </v-select>
        </v-col>
        
        <!-- FPS Setting -->
        <v-col cols="12" md="6">
          <v-select
            :model-value="settings.fps"
            :items="fpsOptions"
            :disabled="isDisabled || false"
            label="Bildwiederholrate (FPS)"
            variant="outlined" 
            density="comfortable"
            @update:model-value="updateFps"
          />
        </v-col>
        
        <!-- Format Setting -->
        <v-col cols="12" md="6">
          <v-select
            :model-value="settings.format"
            :items="formatOptions"
            :disabled="isDisabled || false"
            label="Video-Format"
            variant="outlined"
            density="comfortable"
            @update:model-value="updateFormat"
          >
            <template #item="{ props: itemProps, item }">
              <v-list-item v-bind="itemProps">
                <template #prepend>
                  <v-icon>{{ item.raw.icon }}</v-icon>
                </template>
                
                <v-list-item-title>
                  {{ item.raw.title }}
                </v-list-item-title>
                
                <v-list-item-subtitle>
                  {{ item.raw.subtitle }}
                </v-list-item-subtitle>
              </v-list-item>
            </template>
          </v-select>
        </v-col>
      </v-row>
      
      <!-- TikTok Optimization Info -->
      <TikTokOptimizationInfo :settings="settings" />
      
      <!-- Resolution Info -->
      <v-card variant="tonal" color="info" class="mt-4">
        <v-card-text class="py-3">
          <div class="d-flex align-center">
            <v-icon class="mr-3">mdi-monitor-cellphone</v-icon>
            <div>
              <div class="text-body-2 font-weight-medium">
                Auflösung: {{ settings.width }} × {{ settings.height }}
              </div>
              <div class="text-caption text-medium-emphasis">
                TikTok optimiert (9:16 Seitenverhältnis)
              </div>
            </div>
          </div>
        </v-card-text>
      </v-card>
      
      <!-- Audio Selection Info -->
      <v-card 
        v-if="audioSelection"
        variant="tonal" 
        color="purple" 
        class="mt-3"
      >
        <v-card-text class="py-3">
          <div class="d-flex align-center">
            <v-icon class="mr-3">mdi-scissors-cutting</v-icon>
            <div>
              <div class="text-body-2 font-weight-medium">
                Audio-Bereich: {{ formatDuration(audioSelection.startTime) }} - {{ formatDuration(audioSelection.endTime) }}
              </div>
              <div class="text-caption text-medium-emphasis">
                Ausgewählte Dauer: {{ formatDuration(audioSelection.selectedDuration) }}
              </div>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </v-card-text>
    
    <!-- Reset Button -->
    <v-card-actions>
      <v-spacer />
      <v-btn
        variant="text"
        color="error"
        :disabled="isDisabled || false"
        @click="resetSettings"
      >
        <v-icon start>mdi-refresh</v-icon>
        Zurücksetzen
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { VideoSettings, VideoQuality, AudioSelection } from '@/types'
import { formatDuration } from '@/utils'
import TikTokOptimizationInfo from '@/components/TikTokOptimizationInfo.vue'

// Props
interface Props {
  settings: VideoSettings
  audioSelection?: AudioSelection | null | undefined
  maxDuration?: number
  isDisabled?: boolean | undefined
}

const props = withDefaults(defineProps<Props>(), {
  audioSelection: undefined,
  maxDuration: 180,
  isDisabled: false
})

// Emits
interface Emits {
  'update:settings': [settings: Partial<VideoSettings>]
  'reset': []
}

const emit = defineEmits<Emits>()

// Computed properties
const minDuration = computed(() => 5)
const maxDuration = computed(() => {
  return Math.min(props.maxDuration, 180) // Max 3 Minuten
})

const durationTickLabels = computed(() => {
  const ticks: string[] = []
  const range = maxDuration.value - minDuration.value
  const step = Math.ceil(range / 6) // 6 Tick-Labels
  
  for (let i = minDuration.value; i <= maxDuration.value; i += step) {
    if (i <= 60) {
      ticks.push(`${i}s`)
    } else {
      const minutes = Math.floor(i / 60)
      const seconds = i % 60
      ticks.push(seconds === 0 ? `${minutes}m` : `${minutes}:${seconds.toString().padStart(2, '0')}`)
    }
  }
  
  return ticks
})

// Options
const qualityOptions = [
  {
    value: 'high',
    title: 'Hoch',
    subtitle: '5 Mbps • Beste Qualität',
    icon: 'mdi-quality-high',
    color: 'success'
  },
  {
    value: 'medium', 
    title: 'Mittel',
    subtitle: '2.5 Mbps • Empfohlen',
    icon: 'mdi-quality-medium',
    color: 'primary'
  },
  {
    value: 'low',
    title: 'Niedrig',
    subtitle: '1 Mbps • Kleiner',
    icon: 'mdi-quality-low', 
    color: 'warning'
  }
] as const

const fpsOptions = [
  { value: 30, title: '30 FPS (Standard)' },
  { value: 60, title: '60 FPS (Flüssiger)' }
] as const

const formatOptions = [
  {
    value: 'mp4',
    title: 'MP4',
    subtitle: 'TikTok Standard (empfohlen)',
    icon: 'mdi-file-video'
  },
  {
    value: 'mov',
    title: 'MOV',
    subtitle: 'Apple/iPhone Format',
    icon: 'mdi-apple'
  },
  {
    value: 'webm',
    title: 'WebM', 
    subtitle: 'Web-optimiert',
    icon: 'mdi-web'
  }
] as const

// Methods
function updateDuration(value: number): void {
  emit('update:settings', { duration: value })
}

function updateQuality(value: VideoQuality): void {
  emit('update:settings', { quality: value })
}

function updateFps(value: number): void {
  emit('update:settings', { fps: value as 30 | 60 })
}

function updateFormat(value: 'mp4' | 'webm' | 'mov'): void {
  emit('update:settings', { format: value })
}

function resetSettings(): void {
  emit('reset')
}
</script>

<style scoped>
.v-slider :deep(.v-slider-thumb__label) {
  background-color: rgb(var(--v-theme-primary));
}

.v-card--variant-tonal {
  border: 1px solid rgba(var(--v-border-color), 0.12);
}
</style>

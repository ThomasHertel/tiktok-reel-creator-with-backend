<template>
  <v-card>
    <v-card-title>
      <v-icon start>mdi-scissors-cutting</v-icon>
      Audio-Bereich auswählen
    </v-card-title>
    
    <v-card-text>
      <div class="mb-4">
        <div class="text-subtitle-2 mb-2">Audio-Datei: {{ audioAsset.name }}</div>
        <div class="text-caption text-medium-emphasis">
          Gesamtdauer: {{ formatDuration(audioAsset.duration) }}
        </div>
      </div>

      <!-- Audio Player -->
      <div class="audio-player-container mb-4">
        <audio
          ref="audioElement"
          :src="audioAsset.url"
          class="w-100"
          controls
          @loadedmetadata="onAudioLoaded"
          @timeupdate="onTimeUpdate"
        />
      </div>

      <!-- Waveform Visualization (Simplified) -->
      <div class="waveform-container mb-4">
        <canvas
          ref="waveformCanvas"
          class="waveform-canvas"
          @click="handleWaveformClick"
        />
        
        <!-- Selection Overlay -->
        <div class="selection-overlay">
          <div
            class="selection-range"
            :style="selectionStyle"
          />
          
          <!-- Start/End Markers -->
          <div
            class="time-marker start-marker"
            :style="{ left: startPercent + '%' }"
            @mousedown="startDragging('start', $event)"
          >
            <div class="marker-handle" />
            <div class="marker-time">{{ formatDuration(startTime) }}</div>
          </div>
          
          <div
            class="time-marker end-marker"
            :style="{ left: endPercent + '%' }"
            @mousedown="startDragging('end', $event)"
          >
            <div class="marker-handle" />
            <div class="marker-time">{{ formatDuration(endTime) }}</div>
          </div>

          <!-- Playback Position Marker -->
          <div
            v-if="isPlaying"
            class="playback-marker"
            :style="{ left: playbackPercent + '%' }"
          >
            <div class="playback-line" />
            <div class="playback-time">{{ formatDuration(currentPlaybackTime) }}</div>
          </div>
        </div>
      </div>

      <!-- Time Controls -->
      <v-row class="mb-4">
        <v-col cols="12" md="4">
          <v-text-field
            :model-value="formatTime(startTime)"
            label="Startzeit (mm:ss)"
            variant="outlined"
            density="compact"
            @update:model-value="updateStartTime"
          />
        </v-col>
        
        <v-col cols="12" md="4">
          <v-text-field
            :model-value="formatTime(endTime)"
            label="Endzeit (mm:ss)"
            variant="outlined"
            density="compact"
            @update:model-value="updateEndTime"
          />
        </v-col>
        
        <v-col cols="12" md="4">
          <v-text-field
            :model-value="formatDuration(selectedDuration)"
            label="Ausgewählte Dauer"
            variant="outlined"
            density="compact"
            readonly
          />
        </v-col>
      </v-row>

      <!-- Range Sliders -->
      <div class="mb-4">
        <div class="text-subtitle-2 mb-2">Zeitbereich auswählen</div>
        <v-range-slider
          :model-value="[startTime, endTime]"
          :min="0"
          :max="audioAsset.duration"
          :step="0.1"
          thumb-label="always"
          show-ticks="always"
          color="primary"
          @update:model-value="updateTimeRange"
        >
          <template #thumb-label="{ modelValue }">
            {{ formatDuration(modelValue) }}
          </template>
        </v-range-slider>
      </div>

      <!-- Preview Controls -->
      <div class="preview-controls mb-4">
        <v-btn
          color="primary"
          variant="elevated"
          class="mr-2"
          @click="playSelection"
        >
          <v-icon start>mdi-play</v-icon>
          Auswahl abspielen
        </v-btn>
        
        <v-btn
          color="secondary"
          variant="outlined"
          class="mr-2"
          @click="playFromStart"
        >
          <v-icon start>mdi-skip-backward</v-icon>
          Von Start
        </v-btn>
        
        <v-btn
          color="error"
          variant="text"
          @click="stopPlayback"
        >
          <v-icon start>mdi-stop</v-icon>
          Stop
        </v-btn>
      </div>

      <!-- Selection Info -->
      <v-card variant="tonal" color="info" class="mb-4">
        <v-card-text class="py-3">
          <div class="d-flex align-center">
            <v-icon class="mr-3">mdi-information</v-icon>
            <div>
              <div class="text-body-2 font-weight-medium">
                Ausgewählter Bereich: {{ formatTime(startTime) }} - {{ formatTime(endTime) }}
              </div>
              <div class="text-caption text-medium-emphasis">
                Dauer: {{ formatDuration(selectedDuration) }} • 
                {{ Math.round((selectedDuration / audioAsset.duration) * 100) }}% der Gesamtdauer
              </div>
            </div>
          </div>
        </v-card-text>
      </v-card>

      <!-- Quick Selection Buttons -->
      <div class="quick-selection mb-4">
        <div class="text-subtitle-2 mb-2">Schnellauswahl</div>
        <v-chip-group>
          <v-chip
            variant="outlined"
            @click="selectDuration(15)"
          >
            15s
          </v-chip>
          <v-chip
            variant="outlined"
            @click="selectDuration(30)"
          >
            30s
          </v-chip>
          <v-chip
            variant="outlined"
            @click="selectDuration(60)"
          >
            1min
          </v-chip>
          <v-chip
            variant="outlined"
            @click="selectDuration(120)"
          >
            2min
          </v-chip>
          <v-chip
            variant="outlined"
            @click="selectAll"
          >
            Alles
          </v-chip>
        </v-chip-group>
      </div>
    </v-card-text>

    <v-card-actions>
      <v-spacer />
      <v-btn
        variant="text"
        @click="resetSelection"
      >
        Zurücksetzen
      </v-btn>
      <v-btn
        color="primary"
        variant="elevated"
        @click="confirmSelection"
      >
        <v-icon start>mdi-check</v-icon>
        Auswahl bestätigen
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import type { AudioAsset, AudioSelection } from '@/types'
import { formatDuration } from '@/utils'

// Props
interface Props {
  audioAsset: AudioAsset
  initialStartTime?: number | undefined
  initialEndTime?: number | undefined
}

const props = withDefaults(defineProps<Props>(), {
  initialStartTime: 0,
  initialEndTime: undefined
})

// Emits
interface Emits {
  'selection-changed': [selection: AudioSelection]
  'confirm': [selection: AudioSelection]
}

const emit = defineEmits<Emits>()

// Reactive state
const audioElement = ref<HTMLAudioElement>()
const waveformCanvas = ref<HTMLCanvasElement>()
const startTime = ref(props.initialStartTime)
const endTime = ref(props.initialEndTime ?? Math.min(props.audioAsset.duration, 60))
const isDragging = ref(false)
const dragType = ref<'start' | 'end' | null>(null)
const currentPlaybackTime = ref(0)
const isPlaying = ref(false)
let playbackAnimationFrame: number | null = null

// Computed properties
const selectedDuration = computed(() => endTime.value - startTime.value)

const startPercent = computed(() => (startTime.value / props.audioAsset.duration) * 100)
const endPercent = computed(() => (endTime.value / props.audioAsset.duration) * 100)
const playbackPercent = computed(() => (currentPlaybackTime.value / props.audioAsset.duration) * 100)

const selectionStyle = computed(() => ({
  left: startPercent.value + '%',
  width: (endPercent.value - startPercent.value) + '%'
}))

const audioSelection = computed((): AudioSelection => ({
  audioAsset: props.audioAsset,
  startTime: startTime.value,
  endTime: endTime.value,
  selectedDuration: selectedDuration.value
}))

// Watch for changes and emit
const emitSelection = () => {
  emit('selection-changed', audioSelection.value)
}

// Methods
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${minutes}:${secs.toString().padStart(2, '0')}`
}

function parseTime(timeStr: string): number {
  const [minutes, seconds] = timeStr.split(':').map(Number)
  return (minutes || 0) * 60 + (seconds || 0)
}

function updateTimeRange(range: [number, number]): void {
  startTime.value = Math.max(0, range[0])
  endTime.value = Math.min(props.audioAsset.duration, range[1])
  emitSelection()
}

function updateStartTime(timeStr: string): void {
  const newStart = parseTime(timeStr)
  if (newStart >= 0 && newStart < endTime.value) {
    startTime.value = newStart
    emitSelection()
  }
}

function updateEndTime(timeStr: string): void {
  const newEnd = parseTime(timeStr)
  if (newEnd > startTime.value && newEnd <= props.audioAsset.duration) {
    endTime.value = newEnd
    emitSelection()
  }
}

function selectDuration(duration: number): void {
  const maxEnd = Math.min(props.audioAsset.duration, startTime.value + duration)
  endTime.value = maxEnd
  
  // Adjust start if needed
  if (selectedDuration.value < duration && startTime.value > 0) {
    const possibleStart = Math.max(0, endTime.value - duration)
    startTime.value = possibleStart
  }
  
  emitSelection()
}

function selectAll(): void {
  startTime.value = 0
  endTime.value = props.audioAsset.duration
  emitSelection()
}

function resetSelection(): void {
  startTime.value = 0
  endTime.value = Math.min(props.audioAsset.duration, 60)
  emitSelection()
}

function confirmSelection(): void {
  emit('confirm', audioSelection.value)
}

// Audio playback
async function playSelection(): Promise<void> {
  if (!audioElement.value) return
  
  audioElement.value.currentTime = startTime.value
  isPlaying.value = true
  currentPlaybackTime.value = startTime.value
  
  try {
    await audioElement.value.play()
    startPlaybackTracking()
  } catch (error) {
    console.warn('Audio playback failed:', error)
    isPlaying.value = false
  }
}

async function playFromStart(): Promise<void> {
  if (!audioElement.value) return
  
  audioElement.value.currentTime = startTime.value
  isPlaying.value = true
  currentPlaybackTime.value = startTime.value
  
  try {
    await audioElement.value.play()
    startPlaybackTracking()
  } catch (error) {
    console.warn('Audio playback failed:', error)
    isPlaying.value = false
  }
}

function stopPlayback(): void {
  if (audioElement.value) {
    audioElement.value.pause()
  }
  isPlaying.value = false
  stopPlaybackTracking()
}

function startPlaybackTracking(): void {
  stopPlaybackTracking() // Clear any existing tracking
  
  const updatePosition = () => {
    if (!audioElement.value || !isPlaying.value) return
    
    currentPlaybackTime.value = audioElement.value.currentTime
    
    // Auto-stop at end time
    if (audioElement.value.currentTime >= endTime.value) {
      stopPlayback()
      return
    }
    
    // Continue tracking
    playbackAnimationFrame = requestAnimationFrame(updatePosition)
  }
  
  playbackAnimationFrame = requestAnimationFrame(updatePosition)
}

function stopPlaybackTracking(): void {
  if (playbackAnimationFrame) {
    cancelAnimationFrame(playbackAnimationFrame)
    playbackAnimationFrame = null
  }
}

// Waveform and interaction
function onAudioLoaded(): void {
  nextTick(() => {
    drawWaveform()
  })
}

function onTimeUpdate(): void {
  if (audioElement.value && isPlaying.value) {
    currentPlaybackTime.value = audioElement.value.currentTime
  }
}

// Add audio event listeners for playback state
function setupAudioListeners(): void {
  if (!audioElement.value) return
  
  audioElement.value.addEventListener('play', () => {
    isPlaying.value = true
    startPlaybackTracking()
  })
  
  audioElement.value.addEventListener('pause', () => {
    isPlaying.value = false
    stopPlaybackTracking()
  })
  
  audioElement.value.addEventListener('ended', () => {
    isPlaying.value = false
    stopPlaybackTracking()
  })
}

function drawWaveform(): void {
  if (!waveformCanvas.value) return
  
  const canvas = waveformCanvas.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  
  // Set canvas size
  const rect = canvas.getBoundingClientRect()
  canvas.width = rect.width * 2 // For retina displays
  canvas.height = 100 * 2
  ctx.scale(2, 2)
  
  // Draw simple waveform visualization
  ctx.fillStyle = '#e0e0e0'
  ctx.fillRect(0, 0, rect.width, 100)
  
  // Draw waveform bars (simplified)
  ctx.fillStyle = '#1976d2'
  const barWidth = 2
  const barCount = Math.floor(rect.width / (barWidth + 1))
  
  for (let i = 0; i < barCount; i++) {
    const x = i * (barWidth + 1)
    const height = Math.random() * 60 + 10 // Random height for demo
    const y = (100 - height) / 2
    
    ctx.fillRect(x, y, barWidth, height)
  }
}

function handleWaveformClick(event: MouseEvent): void {
  if (!waveformCanvas.value) return
  
  const rect = waveformCanvas.value.getBoundingClientRect()
  const clickX = event.clientX - rect.left
  const clickPercent = clickX / rect.width
  const clickTime = clickPercent * props.audioAsset.duration
  
  // Set start time to click position
  startTime.value = Math.max(0, Math.min(clickTime, endTime.value - 1))
  emitSelection()
}

// Drag functionality
function startDragging(type: 'start' | 'end', event: MouseEvent): void {
  event.preventDefault()
  isDragging.value = true
  dragType.value = type
  
  document.addEventListener('mousemove', handleDrag)
  document.addEventListener('mouseup', stopDragging)
}

function handleDrag(event: MouseEvent): void {
  if (!isDragging.value || !waveformCanvas.value) return
  
  const rect = waveformCanvas.value.getBoundingClientRect()
  const dragX = Math.max(0, Math.min(event.clientX - rect.left, rect.width))
  const dragPercent = dragX / rect.width
  const dragTime = dragPercent * props.audioAsset.duration
  
  if (dragType.value === 'start') {
    startTime.value = Math.max(0, Math.min(dragTime, endTime.value - 0.5))
  } else if (dragType.value === 'end') {
    endTime.value = Math.max(startTime.value + 0.5, Math.min(dragTime, props.audioAsset.duration))
  }
  
  emitSelection()
}

function stopDragging(): void {
  isDragging.value = false
  dragType.value = null
  
  document.removeEventListener('mousemove', handleDrag)
  document.removeEventListener('mouseup', stopDragging)
}

// Lifecycle
onMounted(() => {
  emitSelection()
  nextTick(() => {
    setupAudioListeners()
  })
})

onUnmounted(() => {
  stopDragging()
  stopPlaybackTracking()
})
</script>

<style scoped>
.audio-player-container {
  background: rgba(var(--v-theme-surface-variant), 0.1);
  border-radius: 8px;
  padding: 16px;
}

.waveform-container {
  position: relative;
  height: 120px;
  border: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  overflow: hidden;
}

.waveform-canvas {
  width: 100%;
  height: 100px;
  cursor: pointer;
  display: block;
}

.selection-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
}

.selection-range {
  position: absolute;
  top: 0;
  bottom: 20px;
  background: rgba(var(--v-theme-primary), 0.3);
  border: 2px solid rgb(var(--v-theme-primary));
  border-radius: 4px;
}

.time-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  pointer-events: all;
  cursor: ew-resize;
}

.marker-handle {
  position: absolute;
  top: 0;
  left: -4px;
  width: 10px;
  height: 100px;
  background: rgb(var(--v-theme-primary));
  border-radius: 2px;
}

.marker-time {
  position: absolute;
  bottom: -20px;
  left: -20px;
  width: 40px;
  text-align: center;
  font-size: 11px;
  font-weight: 500;
  background: rgba(var(--v-theme-surface), 0.9);
  border-radius: 4px;
  padding: 2px 4px;
  color: rgb(var(--v-theme-primary));
}

.start-marker .marker-handle {
  background: rgb(var(--v-theme-success));
}

.end-marker .marker-handle {
  background: rgb(var(--v-theme-error));
}

.playback-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  pointer-events: none;
  z-index: 10;
}

.playback-line {
  position: absolute;
  top: 0;
  left: 0;
  width: 2px;
  height: 100px;
  background: #ff6b35;
  box-shadow: 0 0 4px rgba(255, 107, 53, 0.8);
  animation: playback-pulse 1s ease-in-out infinite alternate;
}

.playback-time {
  position: absolute;
  bottom: -20px;
  left: -25px;
  width: 50px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  background: rgba(255, 107, 53, 0.9);
  color: white;
  border-radius: 4px;
  padding: 2px 4px;
}

@keyframes playback-pulse {
  from {
    opacity: 0.8;
    transform: scaleX(1);
  }
  to {
    opacity: 1;
    transform: scaleX(1.5);
  }
}

.preview-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.quick-selection .v-chip {
  margin-right: 8px;
  margin-bottom: 4px;
}

.w-100 {
  width: 100%;
}

/* Responsive */
@media (max-width: 600px) {
  .marker-time {
    font-size: 10px;
    left: -15px;
    width: 30px;
  }
}
</style>

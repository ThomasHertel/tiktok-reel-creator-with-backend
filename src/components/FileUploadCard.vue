<template>
  <v-card 
    :class="cardClasses"
    :color="cardColor"
    variant="outlined"
    @click="handleCardClick"
    @dragover.prevent="isDragOver = true"
    @dragleave.prevent="isDragOver = false"  
    @drop.prevent="handleFileDrop"
  >
    <input
      ref="fileInput"
      type="file"
      :accept="acceptedTypes"
      :multiple="false"
      style="display: none"
      @change="handleFileSelect"
    />
    
    <v-card-text class="text-center pa-8">
      <!-- Upload Icon -->
      <v-icon 
        :color="iconColor"
        size="48"
        class="mb-4"
      >
        {{ uploadIcon }}
      </v-icon>
      
      <!-- Upload Text -->
      <div class="text-h6 mb-2">
        {{ uploadText }}
      </div>
      
      <div class="text-body-2 text-medium-emphasis mb-4">
        {{ uploadSubtext }}
      </div>
      
      <!-- File Info (when file selected) -->
      <div v-if="selectedFile" class="mt-4">
        <v-chip
          :color="chipColor"
          variant="tonal"
          size="large"
          class="mb-2"
        >
          <v-icon start>{{ fileIcon }}</v-icon>
          {{ selectedFile.name }}
        </v-chip>
        
        <div class="text-caption text-medium-emphasis">
          {{ formatFileSize(selectedFile.size) }}
          <span v-if="fileDuration"> • {{ formatDuration(fileDuration) }}</span>
        </div>
        
        <!-- Clear Button -->
        <v-btn
          color="error"
          variant="text"
          size="small"
          class="mt-2"
          @click.stop="clearFile"
        >
          <v-icon start>mdi-close</v-icon>
          Entfernen
        </v-btn>
      </div>
      
      <!-- Error Message -->
      <v-alert
        v-if="errorMessage"
        type="error"
        variant="tonal"
        class="mt-4"
        closable
        @click:close="clearError"
      >
        {{ errorMessage }}
      </v-alert>
      
      <!-- Upload Button -->
      <v-btn
        v-if="!selectedFile"
        :color="buttonColor"
        variant="elevated"
        size="large"
        class="mt-4"
        :loading="isLoading"
        @click.stop="triggerFileSelect"
      >
        <v-icon start>{{ uploadIcon }}</v-icon>
        {{ buttonText }}
      </v-btn>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { formatFileSize, formatDuration } from '@/utils'

// Props
interface Props {
  acceptedTypes: string
  uploadText: string
  uploadSubtext: string
  buttonText: string
  fileType: 'image' | 'audio'
  selectedFile?: File | null | undefined
  isLoading?: boolean | undefined
  errorMessage?: string | undefined
}

const props = withDefaults(defineProps<Props>(), {
  selectedFile: undefined,
  isLoading: false,
  errorMessage: undefined
})

// Emits
interface Emits {
  'file-selected': [file: File]
  'file-cleared': []
  'error-cleared': []
}

const emit = defineEmits<Emits>()

// Reactive state
const fileInput = ref<HTMLInputElement>()
const isDragOver = ref(false)
const fileDuration = ref<number | null>(null)

// Computed properties
const cardClasses = computed(() => [
  'file-upload-card',
  'cursor-pointer',
  'transition-all',
  {
    'upload-drag-over': isDragOver.value,
    'upload-has-file': props.selectedFile,
    'upload-loading': props.isLoading,
    'upload-error': props.errorMessage
  }
])

const cardColor = computed(() => {
  if (props.errorMessage) return 'error'
  if (props.selectedFile) return 'success'
  if (isDragOver.value) return 'primary'
  return undefined
})

const iconColor = computed(() => {
  if (props.errorMessage) return 'error'
  if (props.selectedFile) return 'success'
  if (isDragOver.value) return 'primary'
  return 'medium-emphasis'
})

const chipColor = computed(() => {
  return props.fileType === 'image' ? 'blue' : 'purple'
})

const buttonColor = computed(() => {
  return props.fileType === 'image' ? 'blue' : 'purple'
})

const uploadIcon = computed(() => {
  if (props.isLoading) return 'mdi-loading'
  if (props.selectedFile) return 'mdi-check-circle'
  if (props.fileType === 'image') return 'mdi-image-plus'
  return 'mdi-music-note-plus'
})

const fileIcon = computed(() => {
  return props.fileType === 'image' ? 'mdi-image' : 'mdi-music'
})

// Watch for file changes to get duration
watch(
  () => props.selectedFile,
  async (newFile) => {
    fileDuration.value = null
    
    if (newFile && props.fileType === 'audio') {
      try {
        const audio = new Audio(URL.createObjectURL(newFile))
        await new Promise((resolve) => {
          audio.addEventListener('loadedmetadata', resolve, { once: true })
        })
        fileDuration.value = audio.duration
        URL.revokeObjectURL(audio.src)
      } catch {
        // Duration couldn't be determined
      }
    }
  },
  { immediate: true }
)

// Methods
function handleCardClick(): void {
  if (!props.selectedFile && !props.isLoading) {
    triggerFileSelect()
  }
}

function triggerFileSelect(): void {
  fileInput.value?.click()
}

function handleFileSelect(event: Event): void {
  const target = event.target as HTMLInputElement
  const files = target.files
  
  if (files && files.length > 0) {
    const file = files[0]!
    emit('file-selected', file)
  }
  
  // Reset input for re-selection of same file
  target.value = ''
}

function handleFileDrop(event: DragEvent): void {
  isDragOver.value = false
  
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    const file = files[0]!
    emit('file-selected', file)
  }
}

function clearFile(): void {
  emit('file-cleared')
}

function clearError(): void {
  emit('error-cleared')
}
</script>

<style scoped>
.file-upload-card {
  min-height: 200px;
  border: 2px dashed rgb(var(--v-border-color));
  transition: all 0.3s ease;
}

.upload-drag-over {
  border-color: rgb(var(--v-theme-primary));
  transform: scale(1.02);
}

.upload-has-file {
  border-color: rgb(var(--v-theme-success));
  border-style: solid;
}

.upload-loading {
  opacity: 0.7;
}

.upload-error {
  border-color: rgb(var(--v-theme-error));
}

.cursor-pointer {
  cursor: pointer;
}

.transition-all {
  transition: all 0.3s ease;
}
</style>

<template>
  <v-card class="mt-6">
    <v-card-title>Backend Rendering (FFmpeg-API)</v-card-title>
    <v-card-text>
      <p class="text-body-2 mb-4">
        Dieser einfache Test nutzt die neue Backend-API, um aus einem Bild + Audio ein MP4 zu erzeugen.
        Du kannst hier Pfade angeben, die im Backend verfügbar sind (z. B. gemountete Volumes im Docker-Container).
      </p>

      <v-row>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="imagePath"
            label="Bild-Pfad im Backend"
            placeholder="/data/image.jpg"
            density="comfortable"
          />
        </v-col>
        <v-col cols="12" md="6">
          <v-text-field
            v-model="audioPath"
            label="Audio-Pfad im Backend"
            placeholder="/data/audio.mp3"
            density="comfortable"
          />
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12" md="4">
          <v-text-field
            v-model.number="fps"
            label="FPS"
            type="number"
            density="comfortable"
          />
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field
            v-model="resolution"
            label="Auflösung"
            placeholder="1080x1920"
            density="comfortable"
          />
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field
            v-model="outputFileName"
            label="Ausgabedatei"
            placeholder="backend-test.mp4"
            density="comfortable"
          />
        </v-col>
      </v-row>

      <v-btn
        color="primary"
        :loading="isLoading"
        :disabled="!imagePath || !audioPath || isLoading"
        class="mt-2"
        @click="startRender"
      >
        Video mit Backend erstellen
      </v-btn>

      <v-alert
        v-if="error"
        type="error"
        class="mt-4"
        border="start"
        variant="tonal"
      >
        {{ error }}
      </v-alert>

      <v-alert
        v-if="resultUrl"
        type="success"
        class="mt-4"
        border="start"
        variant="tonal"
      >
        <div class="d-flex flex-column gap-2">
          <span>Video erfolgreich erstellt!</span>
          <a :href="resultUrl" target="_blank" rel="noopener">
            {{ resultUrl }}
          </a>
        </div>
      </v-alert>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { renderViaBackend } from '@/services/BackendRenderService'

const imagePath = ref('')
const audioPath = ref('')
const fps = ref<number | null>(30)
const resolution = ref('1080x1920')
const outputFileName = ref('backend-test.mp4')

const isLoading = ref(false)
const error = ref<string | null>(null)
const resultUrl = ref<string | null>(null)

async function startRender() {
  error.value = null
  resultUrl.value = null
  isLoading.value = true

  try {
    const res = await renderViaBackend({
      imagePath: imagePath.value,
      audioPath: audioPath.value,
      outputFileName: outputFileName.value || undefined,
      fps: fps.value ?? undefined,
      resolution: resolution.value || undefined
    })

    // Wenn VITE_BACKEND_URL leer ist, gehen wir davon aus, dass der Proxy genutzt wird
    const base =
      import.meta.env.VITE_BACKEND_URL && import.meta.env.VITE_BACKEND_URL.length > 0
        ? import.meta.env.VITE_BACKEND_URL
        : ''

    resultUrl.value = `${base}${res.publicUrl}`
  } catch (e: any) {
    error.value = e?.message ?? String(e)
  } finally {
    isLoading.value = false
  }
}
</script>
<template>
  <v-card variant="tonal" color="success" class="mb-4">
    <v-card-text class="py-3">
      <div class="d-flex align-center mb-2">
        <v-icon class="mr-3" color="success">mdi-check-circle</v-icon>
        <div class="text-subtitle-2 font-weight-bold">
          TikTok-optimiert
        </div>
      </div>
      
      <v-row dense>
        <v-col cols="6" md="3">
          <div class="text-caption text-medium-emphasis">Format</div>
          <div class="text-body-2 font-weight-medium">
            {{ settings.format.toUpperCase() }}
            <v-icon v-if="settings.format === 'mp4'" size="small" color="success">mdi-check</v-icon>
          </div>
        </v-col>
        
        <v-col cols="6" md="3">
          <div class="text-caption text-medium-emphasis">Auflösung</div>
          <div class="text-body-2 font-weight-medium">
            {{ settings.width }}×{{ settings.height }}
            <v-icon size="small" color="success">mdi-check</v-icon>
          </div>
        </v-col>
        
        <v-col cols="6" md="3">
          <div class="text-caption text-medium-emphasis">Seitenverhältnis</div>
          <div class="text-body-2 font-weight-medium">
            9:16 Vertikal
            <v-icon size="small" color="success">mdi-check</v-icon>
          </div>
        </v-col>
        
        <v-col cols="6" md="3">
          <div class="text-caption text-medium-emphasis">Dauer</div>
          <div class="text-body-2 font-weight-medium">
            {{ formatDuration(settings.duration) }}
            <v-icon v-if="settings.duration <= 60" size="small" color="success">mdi-check</v-icon>
            <v-icon v-else size="small" color="warning">mdi-alert</v-icon>
          </div>
        </v-col>
      </v-row>
      
      <v-divider class="my-2" />
      
      <div class="text-caption">
        <v-icon size="small" class="mr-1">mdi-lightbulb</v-icon>
        <strong>TikTok-Tipps:</strong> MP4-Format, 9:16 Auflösung und max. 60s für beste Performance. 
        Längere Videos (bis 3min) sind möglich, aber 15-30s werden bevorzugt behandelt.
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import type { VideoSettings } from '@/types'
import { formatDuration } from '@/utils'

interface Props {
  settings: VideoSettings
}

defineProps<Props>()
</script>

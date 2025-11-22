<template>
  <v-alert
    v-if="show"
    type="warning"
    variant="tonal"
    closable
    class="mb-4"
    @click:close="$emit('dismiss')"
  >
    <template #title>
      <v-icon start>mdi-volume-off</v-icon>
      Audio-Hinweise für beste Ergebnisse
    </template>
    
    <div class="mb-3">
      <strong>Damit Ihr Video Ton hat, beachten Sie bitte:</strong>
    </div>
    
    <v-list density="compact" class="bg-transparent">
      <v-list-item>
        <template #prepend>
          <v-icon size="small" color="orange">mdi-chrome</v-icon>
        </template>
        <v-list-item-title class="text-body-2">
          <strong>Browser:</strong> Chrome oder Edge funktionieren am besten
        </v-list-item-title>
      </v-list-item>
      
      <v-list-item>
        <template #prepend>
          <v-icon size="small" color="green">mdi-volume-high</v-icon>
        </template>
        <v-list-item-title class="text-body-2">
          <strong>Audio-Vorschau:</strong> Klicken Sie während der Aufzeichnung auf "Play", um Audio zu aktivieren
        </v-list-item-title>
      </v-list-item>
      
      <v-list-item>
        <template #prepend>
          <v-icon size="small" color="blue">mdi-https</v-icon>
        </template>
        <v-list-item-title class="text-body-2">
          <strong>HTTPS:</strong> Audio funktioniert nur über sichere Verbindungen (https://)
        </v-list-item-title>
      </v-list-item>
      
      <v-list-item>
        <template #prepend>
          <v-icon size="small" color="red">mdi-firefox</v-icon>
        </template>
        <v-list-item-title class="text-body-2">
          <strong>Firefox:</strong> Möglicherweise nur Video ohne Audio (Browser-Limitation)
        </v-list-item-title>
      </v-list-item>
    </v-list>

    <v-divider class="my-3" />

    <div class="text-body-2">
      <v-icon size="small" class="mr-1">mdi-lightbulb</v-icon>
      <strong>Tipp:</strong> Testen Sie zuerst mit einem kurzen Video (5-10s) um zu prüfen, 
      ob Audio korrekt aufgenommen wird.
    </div>
  </v-alert>
</template>

<script setup lang="ts">
interface Props {
  show: boolean
}

defineProps<Props>()

interface Emits {
  'dismiss': []
}

defineEmits<Emits>()
</script>

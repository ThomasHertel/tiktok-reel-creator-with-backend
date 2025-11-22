<template>
  <v-app>
    <!-- App Bar -->
    <v-app-bar
      :elevation="2"
      color="primary"
      dark
    >
      <template #prepend>
        <v-icon size="large">mdi-video-plus</v-icon>
      </template>
      
      <v-app-bar-title class="font-weight-bold">
        TikTok Reel Creator
      </v-app-bar-title>

      <template #append>
        <!-- Theme Toggle -->
        <v-btn
          :icon="themeIcon"
          variant="text"
          @click="toggleTheme"
        />
        
        <!-- Info Button -->
        <v-btn
          icon="mdi-information"
          variant="text"
          @click="showInfoDialog = true"
        />
      </template>
    </v-app-bar>

    <!-- Main Content -->
    <v-main>
      <ReelCreator />
    </v-main>

    <!-- Footer -->
    <v-footer
      color="surface"
      class="text-center pa-4"
    >
      <div class="w-100">
        <div class="text-body-2 mb-2">
          Erstellt mit Vue.js 3, Vuetify 3 & TypeScript
        </div>
        <div class="text-caption text-medium-emphasis">
          © {{ currentYear }} TikTok Reel Creator • 
          Professionelle Video-Erstellung für Social Media
        </div>
      </div>
    </v-footer>

    <!-- Info Dialog -->
    <v-dialog
      v-model="showInfoDialog"
      max-width="600"
    >
      <v-card>
        <v-card-title>
          <v-icon start>mdi-information</v-icon>
          Über TikTok Reel Creator
        </v-card-title>
        
        <v-card-text>
          <v-list lines="two" class="bg-transparent">
            <v-list-item>
              <template #prepend>
                <v-icon color="primary">mdi-vuetify</v-icon>
              </template>
              
              <v-list-item-title>Vue.js 3 & Vuetify 3</v-list-item-title>
              <v-list-item-subtitle>
                Moderne Frontend-Technologien mit Material Design 3
              </v-list-item-subtitle>
            </v-list-item>
            
            <v-list-item>
              <template #prepend>
                <v-icon color="info">mdi-language-typescript</v-icon>
              </template>
              
              <v-list-item-title>TypeScript</v-list-item-title>
              <v-list-item-subtitle>
                Typsichere Entwicklung mit vollständiger IDE-Unterstützung
              </v-list-item-subtitle>
            </v-list-item>
            
            <v-list-item>
              <template #prepend>
                <v-icon color="success">mdi-code-tags</v-icon>
              </template>
              
              <v-list-item-title>Clean Code Prinzipien</v-list-item-title>
              <v-list-item-subtitle>
                SOLID Prinzipien, Design Patterns und Best Practices
              </v-list-item-subtitle>
            </v-list-item>
            
            <v-list-item>
              <template #prepend>
                <v-icon color="warning">mdi-cellphone</v-icon>
              </template>
              
              <v-list-item-title>TikTok Optimiert</v-list-item-title>
              <v-list-item-subtitle>
                Automatische Anpassung auf 9:16 Format für perfekte TikTok Videos
              </v-list-item-subtitle>
            </v-list-item>
          </v-list>
          
          <v-divider class="my-4" />
          
          <div class="text-body-2">
            <strong>Features:</strong>
          </div>
          <ul class="text-body-2 mt-2">
            <li>Drag & Drop File Upload</li>
            <li>Echtzeit Video-Vorschau</li>
            <li>Canvas-basierte Video-Erstellung</li>
            <li>Web Audio API Integration</li>
            <li>Responsive Material Design UI</li>
            <li>Dark/Light Theme Support</li>
          </ul>
        </v-card-text>
        
        <v-card-actions>
          <v-spacer />
          <v-btn
            color="primary"
            variant="text"
            @click="showInfoDialog = false"
          >
            Schließen
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useTheme } from 'vuetify'
import ReelCreator from '@/components/ReelCreator.vue'

// Theme management
const theme = useTheme()
const showInfoDialog = ref(false)

// Computed properties
const currentYear = computed(() => new Date().getFullYear())

const themeIcon = computed(() => 
  theme.global.current.value.dark ? 'mdi-weather-sunny' : 'mdi-weather-night'
)

// Methods
function toggleTheme(): void {
  theme.global.name.value = theme.global.current.value.dark ? 'light' : 'dark'
}
</script>

<style>
/* Global styles */
html {
  overflow-y: auto;
}

.v-application {
  font-family: 'Roboto', sans-serif;
}

/* Custom scrollbar for webkit browsers */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(var(--v-theme-surface-variant), 0.1);
}

::-webkit-scrollbar-thumb {
  background: rgba(var(--v-theme-primary), 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(var(--v-theme-primary), 0.5);
}

/* Smooth transitions */
.v-theme--light,
.v-theme--dark {
  transition: color 0.3s ease, background-color 0.3s ease;
}

/* Focus styles for accessibility */
.v-btn:focus-visible {
  outline: 2px solid rgba(var(--v-theme-primary), 0.5);
  outline-offset: 2px;
}

.v-text-field:focus-within {
  outline: 2px solid rgba(var(--v-theme-primary), 0.3);
  outline-offset: -2px;
}

/* Custom animations */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}

.slide-up-enter-from {
  opacity: 0;
  transform: translateY(30px);
}

.slide-up-leave-to {
  opacity: 0;
  transform: translateY(-30px);
}

/* Utility classes */
.w-100 {
  width: 100%;
}

.h-100 {
  height: 100%;
}

.text-truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Responsive font sizes */
@media (max-width: 600px) {
  .text-h1 {
    font-size: 2rem !important;
  }
  
  .text-h2 {
    font-size: 1.75rem !important;
  }
  
  .text-h3 {
    font-size: 1.5rem !important;
  }
  
  .text-h4 {
    font-size: 1.25rem !important;
  }
}

/* Print styles */
@media print {
  .v-app-bar,
  .v-footer,
  .v-btn {
    display: none !important;
  }
  
  .v-main {
    padding: 0 !important;
  }
}
</style>

# 🎬 TikTok Reel Creator

Eine professionelle Vue.js 3 Anwendung zur Erstellung von TikTok-optimierten Videos aus Bildern und Audio-Dateien.

## ✨ Features

- **🖼️ Intelligenter Bild-Upload**: Drag & Drop mit automatischer Validierung und Optimierung
- **🎵 Audio-Integration**: Unterstützung für MP3, WAV, M4A mit Echtzeit-Vorschau
- **📱 TikTok-Optimierung**: Automatische Anpassung auf 9:16 Format (1080x1920)
- **🎨 Material Design 3**: Moderne UI mit Vuetify 3 und responsivem Design
- **🌙 Dark/Light Theme**: Vollständiger Theme-Support mit smooth transitions
- **📊 Echtzeit-Progress**: Live-Fortschrittsanzeige während der Video-Erstellung
- **⚡ TypeScript**: Vollständige Typsicherheit und IntelliSense-Support
- **🔧 Clean Code**: SOLID Prinzipien und professionelle Architektur

## 🏗️ Technologie-Stack

### Frontend Core
- **Vue.js 3.4+** - Composition API & Script Setup
- **TypeScript 5.3+** - Strikte Typisierung
- **Vuetify 3.4+** - Material Design Komponenten
- **Pinia 2.1+** - State Management

### Video Processing
- **Canvas API** - Rendering und Komposition
- **Web Audio API** - Audio-Verarbeitung
- **MediaRecorder API** - Video-Export

### Development Tools
- **Vite 5.0+** - Build Tool & Dev Server
- **ESLint 8+** - Code Quality & Clean Code Rules
- **Prettier 3+** - Code Formatierung

## 📋 Systemanforderungen

- **Node.js**: 18.0+ oder 20.0+
- **npm**: 9.0+ oder **yarn**: 1.22+
- **Modernen Browser** mit Canvas und MediaRecorder Support
- **Betriebssystem**: Windows 11, macOS 12+, Linux

## 🚀 Schnellstart

### 1. Repository klonen
```bash
# HTTPS
git clone https://github.com/your-username/tiktok-reel-creator.git

# Oder falls lokal entwickelt
cd tiktok-reel-creator
```

### 2. Dependencies installieren
```bash
# Mit npm
npm install

# Oder mit yarn
yarn install
```

### 3. Development Server starten
```bash
# Mit npm
npm run dev

# Oder mit yarn
yarn dev
```

Die Anwendung ist dann verfügbar unter: **http://localhost:3000**

## 📁 Projekt-Struktur

```
tiktok-reel-creator/
├── src/
│   ├── components/          # Vue Komponenten
│   │   ├── FileUploadCard.vue      # Drag & Drop Upload
│   │   ├── VideoSettings.vue       # Video-Konfiguration
│   │   ├── VideoCreationProgress.vue  # Fortschrittsanzeige
│   │   ├── VideoPreview.vue        # Video-Vorschau
│   │   └── ReelCreator.vue         # Haupt-Komponente
│   ├── stores/              # Pinia State Management
│   │   └── reelCreator.ts          # Haupt-Store
│   ├── services/            # Business Logic
│   │   └── VideoCreationService.ts # Video-Erstellung
│   ├── utils/               # Utility-Funktionen
│   │   └── index.ts               # Media-Verarbeitung
│   ├── types/               # TypeScript Typen
│   │   └── index.ts               # Globale Typen
│   ├── plugins/             # Plugin-Konfigurationen
│   │   └── vuetify.ts             # Vuetify Setup
│   ├── App.vue             # Root-Komponente
│   └── main.ts             # App-Einstiegspunkt
├── public/                 # Statische Assets
├── package.json           # Dependencies & Scripts
├── vite.config.ts         # Build-Konfiguration
├── tsconfig.json          # TypeScript-Konfiguration
└── README.md             # Diese Datei
```

## 💻 Entwicklung

### Available Scripts

```bash
# Development Server
npm run dev

# Production Build
npm run build

# Build Vorschau
npm run preview

# TypeScript Type Check
npm run type-check

# Linting
npm run lint

# Code Formatierung
npm run format
```

### Clean Code Guidelines

Das Projekt folgt strikten **Clean Code Prinzipien**:

#### SOLID Prinzipien
- ✅ **Single Responsibility**: Jede Komponente hat genau eine Aufgabe
- ✅ **Open/Closed**: Erweiterbar ohne Modifikation bestehenden Codes  
- ✅ **Liskov Substitution**: Komponenten sind austauschbar
- ✅ **Interface Segregation**: Kleine, spezifische Props-Interfaces
- ✅ **Dependency Inversion**: Abhängigkeiten über Injection

#### Code Standards
- **Funktionen**: Max. 20 Zeilen
- **Komplexität**: Max. 10 (Cyclomatic)
- **Parameter**: Max. 4 pro Funktion
- **Verschachtelung**: Max. 4 Ebenen
- **Keine Magic Numbers**: Konstanten verwenden

### Vue.js 3 Best Practices

```typescript
// ✅ Composition API mit Script Setup
<script setup lang="ts">
import { ref, computed } from 'vue'

// Props mit TypeScript
interface Props {
  title: string
  count?: number
}

const props = withDefaults(defineProps<Props>(), {
  count: 0
})

// Reactive State
const isActive = ref(false)

// Computed Properties
const displayTitle = computed(() => 
  props.title.toUpperCase()
)
</script>
```

## 🎯 Anwendung verwenden

### Schritt-für-Schritt Anleitung

1. **🖼️ Bild hochladen**
   - Unterstützte Formate: JPG, PNG, WebP
   - Maximale Größe: 10MB
   - Drag & Drop oder Klick zum Auswählen

2. **🎵 Audio hinzufügen**
   - Unterstützte Formate: MP3, WAV, M4A
   - Maximale Größe: 50MB  
   - Automatische Dauer-Erkennung

3. **⚙️ Einstellungen konfigurieren**
   - Video-Dauer (5-60 Sekunden)
   - Qualität (Niedrig/Mittel/Hoch)
   - FPS (30/60)
   - Format (WebM/MP4)

4. **🎬 Video erstellen**
   - Automatische TikTok-Optimierung (9:16)
   - Echtzeit-Fortschrittsanzeige
   - Canvas-basierte Verarbeitung

5. **📱 Download & Teilen**
   - Direct Download
   - Native Share API Support
   - TikTok-ready Format

## 🛠️ Konfiguration

### Umgebungsvariablen

```bash
# .env
VITE_APP_TITLE=TikTok Reel Creator
VITE_API_BASE_URL=http://localhost:3000
```

### Vuetify Theme Anpassung

```typescript
// src/plugins/vuetify.ts
const customTheme = {
  dark: false,
  colors: {
    primary: '#1976D2',
    secondary: '#424242',
    // ...weitere Farben
  }
}
```

## 📱 Browser-Kompatibilität

| Browser | Version | Canvas API | MediaRecorder | Web Audio |
|---------|---------|------------|---------------|-----------|
| Chrome  | 88+     | ✅         | ✅            | ✅        |
| Firefox | 85+     | ✅         | ✅            | ✅        |
| Safari  | 14+     | ✅         | ⚠️            | ✅        |
| Edge    | 88+     | ✅         | ✅            | ✅        |

**⚠️ Hinweise:**
- Safari hat eingeschränkte MediaRecorder Unterstützung
- Chrome/Edge bieten die beste Performance
- Mobile Browser werden unterstützt

## 🚀 Deployment

### Vite Build

```bash
# Production Build
npm run build

# Build-Dateien sind in ./dist/
```

### Netlify Deployment

```bash
# netlify.toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Vercel Deployment

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite"
}
```

## 🔧 Troubleshooting

### Häufige Probleme

1. **Build Fehler mit TypeScript**
   ```bash
   npm run type-check
   # Prüft TypeScript Fehler
   ```

2. **Vuetify Icons fehlen**
   ```bash
   npm install @mdi/font
   # Material Design Icons installieren
   ```

3. **MediaRecorder nicht unterstützt**
   - Neueren Browser verwenden
   - HTTPS für lokale Tests aktivieren

4. **Canvas Performance**
   - Hardware-Beschleunigung aktivieren
   - Chrome DevTools Performance Tab nutzen

### Development Tipps

```bash
# Hot Module Reload Probleme
rm -rf node_modules/.vite
npm run dev

# TypeScript Cache leeren
rm -rf node_modules/.cache
npm run type-check

# ESLint Auto-Fix
npm run lint -- --fix
```

## 📈 Performance-Optimierung

- **Lazy Loading**: Komponenten werden bei Bedarf geladen
- **Tree Shaking**: Unbenutzter Code wird entfernt
- **Bundle Splitting**: Separate Chunks für bessere Caching
- **Image Optimization**: Automatische Komprimierung
- **Service Worker**: PWA-Ready für Offline-Nutzung

## 🤝 Contributing

1. Fork des Repositories erstellen
2. Feature Branch erstellen (`git checkout -b feature/amazing-feature`)
3. Changes committen (`git commit -m 'Add amazing feature'`)
4. Branch pushen (`git push origin feature/amazing-feature`)
5. Pull Request öffnen

### Code-Stil

- ESLint Rules befolgen
- Prettier für Formatierung
- TypeScript strict mode
- Vue.js 3 Composition API
- Clean Code Prinzipien

## 📄 Lizenz

MIT License - siehe [LICENSE](LICENSE) für Details.

## 👨‍💻 Autor

**Thomas** - Erfahrener C# Entwickler mit Vue.js 3 Expertise

## 🙏 Acknowledgments

- Vue.js Team für das fantastische Framework
- Vuetify Team für Material Design 3 Komponenten
- MDI für die Icon-Bibliothek
- TikTok für die Inspiration

---

**Erstellt mit ❤️ und Vue.js 3**


---

## Backend-API (video-render-api)

Dieses Projekt enthält jetzt zusätzlich eine Backend-API im Ordner `backend/`, 
die mit nativen FFmpeg-Binaries arbeitet und aus Bild + Audio ein MP4-Video rendert.

### Schnellstart mit Docker Compose

```bash
docker compose up --build
```

- Frontend: http://localhost:3000 (dev) oder http://localhost (prod, Profil `prod`)
- Backend-API: wird unter `/api` und `/output` über den Nginx-Proxy bereitgestellt.
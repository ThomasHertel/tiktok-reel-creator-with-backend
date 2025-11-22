# Backend: video-render-api

Dies ist eine kleine Backend-API, die aus **Bild + Audio** ein **MP4-Video** erzeugt.
Sie verwendet native FFmpeg-Binaries (über `@ffmpeg-installer/ffmpeg`) und ist daher
deutlich schneller und ressourcenschonender als `ffmpeg.wasm` im Browser.

## Start (lokal)

```bash
cd backend
npm install
npm run build
npm start
```

Die API läuft dann unter `http://localhost:4000` und stellt u. a. den Endpoint
`POST /api/render` bereit.

### Beispiel-Request (JSON)

```json
{
  "imagePath": "./assets/image.jpg",
  "audioPath": "./assets/audio.mp3",
  "outputFileName": "my-video.mp4",
  "fps": 30,
  "duration": 60,
  "resolution": "1080x1920"
}
```

Die Antwort enthält u. a. `publicUrl`, z. B. `/output/my-video.mp4`, das über den Nginx-Proxy
bzw. direkt vom Backend abgerufen werden kann.
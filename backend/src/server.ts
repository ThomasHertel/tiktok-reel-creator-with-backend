import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { renderVideoFromImageAndAudio } from './videoRenderer';

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Basic health/info endpoint
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'video-render-api',
    status: 'ok',
    endpoints: ['/api/render'],
  });
});

// Main render endpoint for JSON body (imagePath + audioPath)
app.post('/api/render', async (req: Request, res: Response) => {
  try {
    const {
      imagePath,
      audioPath,
      outputFileName,
      fps,
      duration,
      resolution,
    } = req.body || {};

    if (!imagePath || !audioPath) {
      return res.status(400).json({
        error: 'imagePath and audioPath are required.',
      });
    }

    const outputDir = path.resolve(process.env.OUTPUT_DIR || './output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const fileName =
      outputFileName ||
      `render-${Date.now()}.mp4`;

    const outputPath = path.join(outputDir, fileName);

    const result = await renderVideoFromImageAndAudio({
      imagePath,
      audioPath,
      outputPath,
      fps: fps ?? 30,
      duration: duration ?? null,
      resolution: resolution || '1080x1920',
    });

    res.json({
      status: 'ok',
      outputPath: result.outputPath,
      duration: result.duration,
      resolution: result.resolution,
      fps: result.fps,
      publicUrl: `/output/${fileName}`,
    });
  } catch (err: any) {
    console.error('Render error:', err);
    res.status(500).json({
      error: 'Failed to render video.',
      details: err?.message || String(err),
    });
  }
});

// Static serving of output directory
const staticOutputDir = path.resolve(process.env.OUTPUT_DIR || './output');
if (!fs.existsSync(staticOutputDir)) {
  fs.mkdirSync(staticOutputDir, { recursive: true });
}
app.use('/output', express.static(staticOutputDir));

app.listen(PORT, () => {
  console.log(`video-render-api listening on http://localhost:${PORT}`);
});
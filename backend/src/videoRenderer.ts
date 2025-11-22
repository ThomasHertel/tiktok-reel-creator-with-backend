import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import path from 'path';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

export interface RenderOptions {
  imagePath: string;
  audioPath: string;
  outputPath: string;
  fps: number;
  duration: number | null; // seconds, null = use audio length
  resolution: string; // e.g. '1080x1920'
}

export interface RenderResult {
  outputPath: string;
  fps: number;
  duration: number | null;
  resolution: string;
}

export function renderVideoFromImageAndAudio(
  options: RenderOptions
): Promise<RenderResult> {
  const { imagePath, audioPath, outputPath, fps, duration, resolution } = options;

  return new Promise((resolve, reject) => {
    const command = ffmpeg();

    command.input(imagePath).inputOptions(['-loop 1']);
    command.input(audioPath);

    command
      .videoCodec('libx264')
      .audioCodec('aac')
      .fps(fps)
      .size(resolution)
      .outputOptions([
        '-pix_fmt yuv420p',
        '-shortest',
      ]);

    if (duration && duration > 0) {
      command.duration(duration);
    }

    const absOutputPath = path.resolve(outputPath);

    command
      .on('start', (cmdLine) => {
        console.log('FFmpeg command:', cmdLine);
      })
      .on('error', (err) => {
        console.error('FFmpeg error:', err);
        reject(err);
      })
      .on('end', () => {
        console.log('FFmpeg finished:', absOutputPath);
        resolve({
          outputPath: absOutputPath,
          fps,
          duration,
          resolution,
        });
      })
      .save(absOutputPath);
  });
}
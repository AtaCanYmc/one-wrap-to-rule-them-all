import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { Locale } from '../i18n/types';
import { resolveTheme } from '../schema/themes';
import type { WrapProject } from '../schema/wrap.schema';
import { renderProjectFrame, SLIDE_HEIGHT, SLIDE_WIDTH } from './slideCanvas';

const FPS = 60;
const FRAME_DURATION_US = Math.round(1_000_000 / FPS);
const AUDIO_CHUNK_FRAMES = 1024;

interface WorkerAudioPayload {
  left: ArrayBuffer;
  right: ArrayBuffer;
  sampleRate: number;
}

interface WorkerRequest {
  project: WrapProject;
  audio?: WorkerAudioPayload;
  locale?: Locale;
}

async function selectVideoCodec(): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  for (const codec of ['avc1.640028', 'avc1.420028']) {
    const support = await VideoEncoder.isConfigSupported({
      codec,
      width: SLIDE_WIDTH,
      height: SLIDE_HEIGHT,
      bitrate: 6_000_000,
      framerate: FPS,
    });
    if (support.supported) return codec;
  }
  return null;
}

async function selectAudioCodec(
  sampleRate: number
): Promise<{ webCodecsCodec: string; muxerCodec: 'aac' | 'opus' } | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return null;
  }
  const candidates: Array<{ webCodecsCodec: string; muxerCodec: 'aac' | 'opus' }> = [
    { webCodecsCodec: 'mp4a.40.2', muxerCodec: 'aac' },
    { webCodecsCodec: 'opus', muxerCodec: 'opus' },
  ];
  for (const candidate of candidates) {
    try {
      const support = await AudioEncoder.isConfigSupported({
        codec: candidate.webCodecsCodec,
        numberOfChannels: 2,
        sampleRate,
        bitrate: 128_000,
      });
      if (support.supported) return candidate;
    } catch {
      // Try next audio codec
    }
  }
  return null;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  try {
    const { project, audio, locale } = event.data;
    const videoCodec = await selectVideoCodec();
    if (!videoCodec || typeof OffscreenCanvas === 'undefined') {
      self.postMessage({ type: 'unsupported' });
      return;
    }

    const audioCodec = audio ? await selectAudioCodec(audio.sampleRate) : null;
    if (audio && !audioCodec) {
      self.postMessage({ type: 'unsupported' });
      return;
    }
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: { codec: 'avc', width: SLIDE_WIDTH, height: SLIDE_HEIGHT, frameRate: FPS },
      ...(audioCodec && audio
        ? {
            audio: {
              codec: audioCodec.muxerCodec,
              numberOfChannels: 2,
              sampleRate: audio.sampleRate,
            },
          }
        : {}),
      fastStart: 'in-memory',
    });

    let encoderError: unknown = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        encoderError = err;
      },
    });
    videoEncoder.configure({
      codec: videoCodec,
      width: SLIDE_WIDTH,
      height: SLIDE_HEIGHT,
      bitrate: 6_000_000,
      framerate: FPS,
    });

    let audioEncoder: AudioEncoder | null = null;
    if (audioCodec && audio) {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (err) => {
          encoderError = err;
        },
      });
      audioEncoder.configure({
        codec: audioCodec.webCodecsCodec,
        numberOfChannels: 2,
        sampleRate: audio.sampleRate,
        bitrate: 128_000,
      });
    }

    const canvas = new OffscreenCanvas(SLIDE_WIDTH, SLIDE_HEIGHT);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('OffscreenCanvas 2D bağlamı oluşturulamadı.');
    }

    const theme = resolveTheme(project.themeId, project.customTheme);
    const slideFrameCounts = project.slides.map((s) =>
      Math.max(1, Math.round((s.durationMs / 1000) * FPS))
    );
    const totalFrames = slideFrameCounts.reduce((acc, n) => acc + n, 0);
    let globalFrame = 0;

    for (let sIdx = 0; sIdx < project.slides.length; sIdx++) {
      const frames = slideFrameCounts[sIdx];
      for (let f = 0; f < frames; f++) {
        if (encoderError) throw encoderError;

        renderProjectFrame(ctx, project, theme, sIdx, f / frames, locale);
        const frame = new VideoFrame(canvas, {
          timestamp: globalFrame * FRAME_DURATION_US,
          duration: FRAME_DURATION_US,
        });
        videoEncoder.encode(frame, { keyFrame: globalFrame % 120 === 0 });
        frame.close();

        globalFrame++;
        if (globalFrame % 15 === 0) {
          self.postMessage({
            type: 'progress',
            percent: Math.min(96, Math.round((globalFrame / totalFrames) * 96)),
          });
        }
        if (videoEncoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 4));
        }
      }
    }

    if (audioEncoder && audio) {
      const left = new Float32Array(audio.left);
      const right = new Float32Array(audio.right);
      const totalSamples = Math.min(left.length, right.length);

      for (let offset = 0; offset < totalSamples; offset += AUDIO_CHUNK_FRAMES) {
        if (encoderError) throw encoderError;
        const chunkLen = Math.min(AUDIO_CHUNK_FRAMES, totalSamples - offset);
        const planar = new Float32Array(chunkLen * 2);
        planar.set(left.subarray(offset, offset + chunkLen), 0);
        planar.set(right.subarray(offset, offset + chunkLen), chunkLen);

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: audio.sampleRate,
          numberOfFrames: chunkLen,
          numberOfChannels: 2,
          timestamp: Math.round((offset / audio.sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();
      audioEncoder.close();
    }

    await videoEncoder.flush();
    videoEncoder.close();
    muxer.finalize();

    self.postMessage({ type: 'progress', percent: 100 });
    self.postMessage({ type: 'done', buffer: target.buffer }, { transfer: [target.buffer] });
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'MP4 Worker dışa aktarım hatası.',
    });
  }
};

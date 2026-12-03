import type { WrapProject } from '../schema/wrap.schema';
import { renderExportAudioPcm, type ExportAudioMode, type PreparedAudioPcm } from './exportAudio';
import { exportProjectToWebm, isWebmExportSupported } from './exportWebm';

export type { ExportAudioMode } from './exportAudio';

export interface VideoExportOptions {
  audioMode?: ExportAudioMode;
  audioFile?: File | null;
  onProgress?: (percent: number) => void;
}

export interface VideoExportResult {
  blob: Blob;
  format: 'mp4' | 'webm';
  extension: 'mp4' | 'webm';
}

export function isMp4ExportSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined'
  );
}

type WorkerResponse =
  | { type: 'progress'; percent: number }
  | { type: 'done'; buffer: ArrayBuffer }
  | { type: 'unsupported' }
  | { type: 'error'; message: string };

function runWorkerMp4Export(
  project: WrapProject,
  audio: PreparedAudioPcm | null,
  onProgress?: (percent: number) => void
): Promise<Blob | null> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./exportWorker.ts', import.meta.url), { type: 'module' });

    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        onProgress?.(msg.percent);
      } else if (msg.type === 'unsupported') {
        cleanup();
        resolve(null);
      } else if (msg.type === 'done') {
        cleanup();
        resolve(new Blob([msg.buffer], { type: 'video/mp4' }));
      } else if (msg.type === 'error') {
        cleanup();
        reject(new Error(msg.message));
      }
    };

    worker.onerror = (err) => {
      cleanup();
      reject(new Error(err.message || 'MP4 Worker çalıştırılamadı.'));
    };

    if (audio) {
      const leftCopy = audio.left.slice().buffer;
      const rightCopy = audio.right.slice().buffer;
      worker.postMessage(
        {
          project,
          audio: { left: leftCopy, right: rightCopy, sampleRate: audio.sampleRate },
        },
        [leftCopy, rightCopy]
      );
    } else {
      worker.postMessage({ project });
    }
  });
}

export async function exportProjectToVideo(
  project: WrapProject,
  options?: VideoExportOptions
): Promise<VideoExportResult> {
  const { audioMode = 'none', audioFile = null, onProgress } = options ?? {};
  const audioPcm = await renderExportAudioPcm(project, audioMode, audioFile);

  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    const mp4Blob = await runWorkerMp4Export(project, audioPcm, onProgress);
    if (mp4Blob) {
      return { blob: mp4Blob, format: 'mp4', extension: 'mp4' };
    }
  }

  if (isWebmExportSupported()) {
    const webmBlob = await exportProjectToWebm(project, audioPcm, onProgress);
    return { blob: webmBlob, format: 'webm', extension: 'webm' };
  }

  throw new Error('Tarayıcınız WebCodecs MP4 veya WebM video dışa aktarımını desteklemiyor.');
}

export async function exportProjectToMp4(
  project: WrapProject,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const result = await exportProjectToVideo(project, { onProgress });
  return result.blob;
}

import type { Locale } from '../i18n/types';
import { resolveTheme } from '../schema/themes';
import type { WrapProject } from '../schema/wrap.schema';
import type { PreparedAudioPcm } from './exportAudio';
import { renderProjectFrame, SLIDE_HEIGHT, SLIDE_WIDTH } from './slideCanvas';

export function isWebmExportSupported(): boolean {
  return (
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  );
}

function selectWebmMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return 'video/webm';
}

// ponytail: MediaRecorder fallback captures in real time at 30fps when WebCodecs H.264 is unavailable.
export async function exportProjectToWebm(
  project: WrapProject,
  audio: PreparedAudioPcm | null,
  onProgress?: (percent: number) => void,
  locale?: Locale
): Promise<Blob> {
  if (!isWebmExportSupported()) {
    throw new Error('Tarayıcınız WebCodecs veya WebM video dışa aktarımını desteklemiyor.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D bağlamı oluşturulamadı.');
  }

  const stream = canvas.captureStream(30);
  let liveAudioCtx: AudioContext | null = null;

  if (audio && typeof AudioContext !== 'undefined') {
    liveAudioCtx = new AudioContext({ sampleRate: audio.sampleRate });
    const buffer = liveAudioCtx.createBuffer(2, audio.left.length, audio.sampleRate);
    buffer.copyToChannel(new Float32Array(audio.left), 0);
    buffer.copyToChannel(new Float32Array(audio.right), 1);

    const source = liveAudioCtx.createBufferSource();
    source.buffer = buffer;
    const dest = liveAudioCtx.createMediaStreamDestination();
    source.connect(dest);
    for (const track of dest.stream.getAudioTracks()) {
      stream.addTrack(track);
    }
    source.start();
  }

  const mimeType = selectWebmMimeType();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('WebM kaydı başarısız oldu.'));
  });

  const theme = resolveTheme(project.themeId, project.customTheme);
  const totalMs = Math.max(1, project.slides.reduce((acc, s) => acc + s.durationMs, 0));
  recorder.start(250);

  const startMs = performance.now();
  while (true) {
    const elapsed = performance.now() - startMs;
    if (elapsed >= totalMs) break;

    let acc = 0;
    let slideIdx = project.slides.length - 1;
    let slideProgress = 1;
    for (let i = 0; i < project.slides.length; i++) {
      const dur = project.slides[i].durationMs;
      if (elapsed < acc + dur) {
        slideIdx = i;
        slideProgress = (elapsed - acc) / dur;
        break;
      }
      acc += dur;
    }

    renderProjectFrame(ctx, project, theme, slideIdx, slideProgress, locale);
    onProgress?.(Math.min(99, Math.round((elapsed / totalMs) * 100)));
    await new Promise((r) => setTimeout(r, 33));
  }

  recorder.stop();
  if (liveAudioCtx) {
    await liveAudioCtx.close().catch(() => {});
  }
  onProgress?.(100);
  return donePromise;
}

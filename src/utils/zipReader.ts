export interface ExtractedJsonFile {
  name: string;
  text: string;
}

const EOCD_SIG = 0x06054b50;
const CENTRAL_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;
const DEFAULT_MAX_BYTES = 25 * 1024 * 1024;

function findEocdOffset(bytes: Uint8Array, view: DataView): number {
  const minOffset = Math.max(0, bytes.length - 65_557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === EOCD_SIG) return i;
  }
  return -1;
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Deflate decompression is not supported in this environment.');
  }
  const stream = new Blob([compressed.buffer as ArrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

function priorityScore(name: string): number {
  const lower = name.toLowerCase();
  if (lower.endsWith('/conversations.json') || lower === 'conversations.json') return 0;
  if (lower.includes('activity') && lower.endsWith('.json')) return 1;
  return 2;
}

export async function extractJsonFilesFromZip(
  bytes: Uint8Array,
  maxUncompressedBytes: number = DEFAULT_MAX_BYTES
): Promise<ExtractedJsonFile[]> {
  if (bytes.length < 22) return [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = findEocdOffset(bytes, view);
  if (eocdOffset === -1) return [];

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let offset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder();
  const results: ExtractedJsonFile[] = [];
  let cumulativeBytes = 0;

  for (let i = 0; i < totalEntries; i++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== CENTRAL_SIG) break;

    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);

    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
    offset += 46 + nameLen + extraLen + commentLen;

    if (
      name.endsWith('/') ||
      name.startsWith('__MACOSX/') ||
      !name.toLowerCase().endsWith('.json')
    ) {
      continue;
    }

    if (
      uncompressedSize > maxUncompressedBytes ||
      cumulativeBytes + uncompressedSize > maxUncompressedBytes
    ) {
      throw new Error('ZIP archive exceeds the 25 MB uncompressed limit.');
    }

    if (
      localHeaderOffset + 30 > bytes.length ||
      view.getUint32(localHeaderOffset, true) !== LOCAL_SIG
    ) {
      continue;
    }

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) continue;

    const slice = bytes.slice(dataStart, dataEnd);
    let raw: Uint8Array;
    if (method === 0) {
      raw = slice;
    } else if (method === 8) {
      raw = await inflateRaw(slice);
    } else {
      continue;
    }

    if (cumulativeBytes + raw.byteLength > maxUncompressedBytes) {
      throw new Error('ZIP archive exceeds the 25 MB uncompressed limit.');
    }
    cumulativeBytes += raw.byteLength;
    results.push({ name, text: decoder.decode(raw) });
  }

  return results.sort((a, b) => priorityScore(a.name) - priorityScore(b.name));
}

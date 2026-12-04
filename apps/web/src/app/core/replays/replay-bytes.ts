import {
  REPLAY_FILE_MAX_BYTES,
  type ReplayFile,
  type ReplayFileResult,
  decodeReplayFile,
  encodeReplayFile,
  replayFileName,
} from '@blubbio/shared';

// Against files that unpack to far more than any replay
const MAX_UNPACKED_BYTES = 100 * 1024 * 1024;

async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function gunzip(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    total += read.value.length;
    if (total > MAX_UNPACKED_BYTES) {
      await reader.cancel();
      throw new RangeError('This file unpacks to more than any replay');
    }
    chunks.push(read.value);
  }
  return new TextDecoder().decode(await new Blob(chunks as BlobPart[]).arrayBuffer());
}

export function decodeBase64Replay(base64: string): Promise<ReplayFileResult> {
  return decodeReplayFile(
    Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)),
    gunzip,
  );
}

export async function readReplayFile(file: Blob): Promise<ReplayFileResult> {
  if (file.size > REPLAY_FILE_MAX_BYTES) return { error: 'Replay files can be up to 5 MB.' };
  return decodeReplayFile(new Uint8Array(await file.arrayBuffer()), gunzip);
}

export async function downloadReplay(file: ReplayFile, seat: number): Promise<void> {
  const bytes = await encodeReplayFile(file, gzip);
  const url = URL.createObjectURL(
    new Blob([bytes as BlobPart], { type: 'application/octet-stream' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = replayFileName(file, seat);
  link.click();
  // Some browsers start the download after this task: revoking at once would cancel it.
  setTimeout(() => URL.revokeObjectURL(url));
}

export type ColorProfile =
  | { kind: "icc"; space: string }
  | { kind: "srgb" }
  | { kind: "untagged" | "unsupported" | "unreadable" };

const MAX_PROFILE_BYTES = 4 * 1024 * 1024;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const decoder = new TextDecoder();
const textAt = (bytes: Uint8Array, start: number, length: number) =>
  decoder.decode(bytes.subarray(start, start + length));
const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

function iccProfile(bytes: Uint8Array): ColorProfile {
  if (bytes.length < 132 || textAt(bytes, 36, 4) !== "acsp" ||
      viewOf(bytes).getUint32(0) !== bytes.length) return { kind: "unreadable" };
  const space = textAt(bytes, 16, 4);
  if (!/^[A-Z0-9 ]{4}$/.test(space) || !space.trim()) return { kind: "unreadable" };
  return { kind: "icc", space: space.trim() === "GRAY" ? "Grayscale" : space.trim() };
}

async function inflateProfile(compressed: Uint8Array): Promise<ColorProfile> {
  const stream = new Blob([Uint8Array.from(compressed)]).stream()
    .pipeThrough(new DecompressionStream("deflate"));
  const reader = stream.getReader();
  const buffer = new Uint8Array(MAX_PROFILE_BYTES);
  let used = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return iccProfile(buffer.subarray(0, used));
      if (used + value.length > buffer.length) {
        await reader.cancel();
        return { kind: "unreadable" };
      }
      buffer.set(value, used);
      used += value.length;
    }
  } finally {
    reader.releaseLock();
  }
}

async function pngProfile(bytes: Uint8Array): Promise<ColorProfile> {
  const view = viewOf(bytes);
  let embedded: Uint8Array | undefined;
  let srgb = false;
  let otherColorMetadata = false;
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const size = view.getUint32(offset);
    const end = offset + 12 + size;
    if (end > bytes.length) return { kind: "unreadable" };
    const type = textAt(bytes, offset + 4, 4);
    const data = bytes.subarray(offset + 8, end - 4);
    if (type === "iCCP") {
      const separator = data.indexOf(0);
      if (embedded || separator < 1 || separator > 79 || data[separator + 1] !== 0 ||
          separator + 2 >= data.length) return { kind: "unreadable" };
      embedded = data.subarray(separator + 2);
    }
    if (type === "sRGB") {
      if (srgb || data.length !== 1 || data[0] > 3) return { kind: "unreadable" };
      srgb = true;
    }
    if (type === "cICP") otherColorMetadata = true;
    if (type === "IDAT") {
      // cICP can supersede ICC or sRGB; avoid asserting either as the effective encoding.
      if (otherColorMetadata || (embedded && srgb)) return { kind: "unsupported" };
      if (embedded) return inflateProfile(embedded);
      return srgb ? { kind: "srgb" } : { kind: "untagged" };
    }
    offset = end;
  }
  return { kind: "unreadable" };
}

function jpegProfile(bytes: Uint8Array): ColorProfile {
  const view = viewOf(bytes);
  const segments = new Map<number, Uint8Array>();
  let count = 0;
  let total = 0;
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset++] !== 0xff) return { kind: "unreadable" };
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) return { kind: "unreadable" };
    const length = view.getUint16(offset);
    const end = offset + length;
    if (length < 2 || end > bytes.length) return { kind: "unreadable" };
    if (marker === 0xe2 && length >= 14 && textAt(bytes, offset + 2, 12) === "ICC_PROFILE\0") {
      if (length <= 16) return { kind: "unreadable" };
      const index = bytes[offset + 14];
      const expected = bytes[offset + 15];
      if (!index || index > expected || (count && expected !== count) || segments.has(index)) {
        return { kind: "unreadable" };
      }
      count = expected;
      const chunk = bytes.subarray(offset + 16, end);
      total += chunk.length;
      if (total > MAX_PROFILE_BYTES) return { kind: "unreadable" };
      segments.set(index, chunk);
    }
    offset = end;
  }
  if (!count) return { kind: "untagged" };
  if (segments.size !== count) return { kind: "unreadable" };
  const joined = new Uint8Array(total);
  let cursor = 0;
  for (let index = 1; index <= count; index++) {
    const segment = segments.get(index)!;
    joined.set(segment, cursor);
    cursor += segment.length;
  }
  return iccProfile(joined);
}

function webpProfile(bytes: Uint8Array): ColorProfile {
  const view = viewOf(bytes);
  const limit = view.getUint32(4, true) + 8;
  if (limit > bytes.length || limit < 12) return { kind: "unreadable" };
  for (let offset = 12; offset + 8 <= limit;) {
    const length = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + length;
    if (end + (length % 2) > limit) return { kind: "unreadable" };
    if (textAt(bytes, offset, 4) === "ICCP") {
      return length > MAX_PROFILE_BYTES ? { kind: "unreadable" } : iccProfile(bytes.subarray(start, end));
    }
    offset = end + (length % 2);
  }
  return { kind: "untagged" };
}

export async function readColorProfile(file: Blob): Promise<ColorProfile> {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) return await pngProfile(bytes);
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return jpegProfile(bytes);
    if (textAt(bytes, 0, 4) === "RIFF" && textAt(bytes, 8, 4) === "WEBP") return webpProfile(bytes);
    return { kind: "unsupported" };
  } catch {
    return { kind: "unreadable" };
  }
}

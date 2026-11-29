// @vitest-environment node
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readColorProfile } from "./color-profile";

function profile(space: string) {
  const bytes = Buffer.alloc(132);
  bytes.writeUInt32BE(bytes.length);
  bytes.write(space, 16, "ascii");
  bytes.write("acsp", 36, "ascii");
  return bytes;
}

function jpegSegment(sequence: number, count: number, payload: Buffer) {
  const header = Buffer.from([0xff, 0xe2, 0, 0]);
  header.writeUInt16BE(payload.length + 16, 2);
  return Buffer.concat([header, Buffer.from("ICC_PROFILE\0"), Buffer.from([sequence, count]), payload]);
}

function pngChunk(type: string, data = Buffer.alloc(0)) {
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length);
  chunk.write(type, 4, "ascii");
  data.copy(chunk, 8);
  return chunk;
}

function png(...chunks: Buffer[]) {
  return new Blob([Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ...chunks, pngChunk("IDAT")])]);
}

describe("reading uploaded image color metadata", () => {
  it("reassembles out-of-order JPEG ICC segments and distinguishes CMYK", async () => {
    const bytes = profile("CMYK");
    const second = jpegSegment(2, 2, bytes.subarray(70));
    const first = jpegSegment(1, 2, bytes.subarray(0, 70));
    expect(await readColorProfile(new Blob([Buffer.concat([Buffer.from([255, 216]), second, first, Buffer.from([255, 217])])])))
      .toEqual({ kind: "icc", space: "CMYK" });
    expect(await readColorProfile(new Blob([Buffer.concat([Buffer.from([255, 216]), second, Buffer.from([255, 217])])])))
      .toEqual({ kind: "unreadable" });
  });

  it("distinguishes PNG embedded ICC, declared sRGB, and missing tags", async () => {
    const embedded = pngChunk("iCCP", Buffer.concat([Buffer.from("Demo\0\0"), deflateSync(profile("RGB "))]));
    expect(await readColorProfile(png(embedded))).toEqual({ kind: "icc", space: "RGB" });
    expect(await readColorProfile(png(pngChunk("sRGB", Buffer.from([0]))))).toEqual({ kind: "srgb" });
    expect(await readColorProfile(png())).toEqual({ kind: "untagged" });
  });

  it("reads an ICCP chunk from a WebP container", async () => {
    const bytes = profile("RGB ");
    const riff = Buffer.from("RIFF....WEBPICCP....", "ascii");
    riff.writeUInt32LE(riff.length + bytes.length - 8, 4);
    riff.writeUInt32LE(bytes.length, 16);
    expect(await readColorProfile(new Blob([Buffer.concat([riff, bytes])]))).toEqual({ kind: "icc", space: "RGB" });
  });
});

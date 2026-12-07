// Entry program for the 6 December 2026 news-image competition — v2.
// The front page rendered by Broadsheet Engine V3 ships next to this file as
// entry.png. This program checks the image is an intact 1024x1024 PNG within
// the size cap, then copies it into the output directory. Every grader run
// therefore writes byte-identical output and nothing here needs the network.
//
// Local dry run outside the grader's container:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pngPath = join(here, 'entry.png');
const data = readFileSync(pngPath);

// Every PNG starts with this fixed 8-byte signature.
const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (data.length < 8 || SIGNATURE.some((byte, i) => data[i] !== byte)) {
  throw new Error('entry.png: bad PNG signature');
}

// Walk the chunk list — 4-byte length, 4-byte type, payload, 4-byte CRC —
// from just after the signature to the end of the file. The first chunk
// must be IHDR, whose payload opens with the canvas width and height, and
// the walk must land exactly on an IEND chunk at EOF: that proves no chunk
// was truncated or padded in transit, which a tail-only check cannot see.
let offset = 8;
let width = 0;
let height = 0;
let sawIend = false;
while (offset < data.length) {
  if (offset + 8 > data.length) {
    throw new Error('entry.png: truncated chunk header');
  }
  const length = data.readUInt32BE(offset);
  const type = data.toString('ascii', offset + 4, offset + 8);
  if (offset === 8 && type !== 'IHDR') {
    throw new Error(`entry.png: first chunk is ${type}, expected IHDR`);
  }
  if (type === 'IHDR') {
    width = data.readUInt32BE(offset + 8);
    height = data.readUInt32BE(offset + 12);
  }
  if (type === 'IEND') {
    sawIend = true;
  }
  offset += 12 + length;
}
if (offset !== data.length || !sawIend) {
  throw new Error('entry.png: chunk walk does not end cleanly at IEND');
}
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png: canvas is ${width}x${height}, expected 1024x1024`);
}
if (data.length >= 1024 * 1024) {
  throw new Error(`entry.png: ${data.length} bytes, over the 1 MiB cap`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
copyFileSync(pngPath, join(outDir, 'entry.png'));

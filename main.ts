// News-image entry for Sunday 6 December 2026 (Node 22, standard library only).
// The broadsheet image ships beside this file as entry.png; the program checks
// it is a 1024x1024 PNG under the 1 MiB cap, then copies it to the output
// directory, so both grader runs write byte-identical files with no network.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PNG_SIGNATURE = 0x89504e47;
const MAX_BYTES = 1048576;

const src = new URL('./entry.png', import.meta.url);
const bytes = readFileSync(src);

if (bytes.length < 33 || bytes.readUInt32BE(0) !== PNG_SIGNATURE) {
  throw new Error('entry.png is not a PNG file');
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, expected 1024x1024`);
}
if (bytes.length > MAX_BYTES) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}
// The file must end with a well-formed IEND chunk: 4 zero length bytes, the
// ASCII tag IEND, and its fixed CRC. A truncated download fails here instead
// of in the grader's sandbox.
const IEND_CRC = 0xae426082;
const tail = bytes.subarray(bytes.length - 12);
if (tail.readUInt32BE(0) !== 0 || tail.toString('ascii', 4, 8) !== 'IEND' ||
    tail.readUInt32BE(8) !== IEND_CRC) {
  throw new Error('entry.png does not end with a well-formed IEND chunk');
}

copyFileSync(src, join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png'));

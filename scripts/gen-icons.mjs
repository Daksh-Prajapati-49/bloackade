// Generates the PWA icons as PNGs with no image dependencies: pixels are
// rasterized in JS and wrapped in a minimal PNG container via node:zlib.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const BG = [0x0c, 0x0a, 0x09];
const GRID = [0x29, 0x25, 0x24];
const WALL = [0xfb, 0xbf, 0x24];
const PLAYERS = [
  [0xf4, 0x3f, 0x5e], // top
  [0x38, 0xbd, 0xf8], // bottom
  [0xf5, 0xb8, 0x3d], // left
  [0xa7, 0x8b, 0xfa], // right
];

let crcTable;
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Rasterize the icon. `contentScale` shrinks the artwork toward the center
 * (maskable icons need everything inside the ~80% safe zone).
 */
function renderIcon(size, contentScale = 1) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;

  const inCircle = (u, v, cx, cy, r) => {
    const dx = u - cx;
    const dy = v - cy;
    return dx * dx + dy * dy <= r * r;
  };
  const inRect = (u, v, x0, y0, x1, y1) => u >= x0 && u <= x1 && v >= y0 && v <= y1;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Content-box unit coordinates, (0,0)..(1,1) after safe-zone scaling.
      const u = (x - half) / (size * contentScale) + 0.5;
      const v = (y - half) / (size * contentScale) + 0.5;

      let color = BG;

      // Subtle board grid inside the content box.
      if (u >= 0.08 && u <= 0.92 && v >= 0.08 && v <= 0.92) {
        for (const line of [0.29, 0.5, 0.71]) {
          if (Math.abs(u - line) < 0.006 || Math.abs(v - line) < 0.006) {
            color = GRID;
          }
        }
      }

      // Two wall planks resting on the grid lines.
      if (
        inRect(u, v, 0.26, 0.455, 0.55, 0.545) || // horizontal plank on y=0.5
        inRect(u, v, 0.665, 0.29, 0.755, 0.71) //   vertical plank on x=0.71
      ) {
        color = WALL;
      }

      // Four pawns at the edge midpoints.
      const r = 0.075;
      if (inCircle(u, v, 0.5, 0.17, r)) color = PLAYERS[0];
      else if (inCircle(u, v, 0.5, 0.83, r)) color = PLAYERS[1];
      else if (inCircle(u, v, 0.17, 0.5, r)) color = PLAYERS[2];
      else if (inCircle(u, v, 0.83, 0.5, r)) color = PLAYERS[3];

      const i = (y * size + x) * 4;
      rgba[i] = color[0];
      rgba[i + 1] = color[1];
      rgba[i + 2] = color[2];
      rgba[i + 3] = 255;
    }
  }
  return encodePng(size, rgba);
}

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'icon-192.png'), renderIcon(192));
writeFileSync(join(OUT_DIR, 'icon-512.png'), renderIcon(512));
writeFileSync(join(OUT_DIR, 'icon-512-maskable.png'), renderIcon(512, 0.72));
writeFileSync(join(OUT_DIR, 'apple-touch-icon.png'), renderIcon(180));
console.log('Icons written to public/.');

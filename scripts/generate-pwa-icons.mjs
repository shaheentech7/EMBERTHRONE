import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

// Write crisp brand SVG crest icon
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#3a2519"/>
      <stop offset="100%" stop-color="#140d09"/>
    </radialGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffe58c"/>
      <stop offset="50%" stop-color="#e2a944"/>
      <stop offset="100%" stop-color="#9e6718"/>
    </linearGradient>
    <linearGradient id="ember" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffb85c"/>
      <stop offset="100%" stop-color="#d64624"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="204" fill="none" stroke="url(#gold)" stroke-width="14"/>
  <path d="M148 334 L168 188 L216 238 L256 142 L296 238 L344 188 L364 334 Z" fill="url(#gold)" stroke="#2b190d" stroke-width="10" stroke-linejoin="round"/>
  <rect x="148" y="338" width="216" height="32" rx="10" fill="url(#gold)" stroke="#2b190d" stroke-width="8"/>
  <path d="M256 206 C282 238 294 266 286 292 C278 314 234 314 226 292 C218 266 230 238 256 206 Z" fill="url(#ember)"/>
</svg>
`;
fs.writeFileSync(path.join(publicDir, 'icon.svg'), iconSvg, 'utf8');

// Pure-Node CRC32 + PNG encoder so icons work cleanly offline with zero dependencies
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crcBuf]);
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function renderIconPng(size, safeScale) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const cx = size / 2;
  const cy = size / 2;
  const ringR = size * 0.41 * safeScale;
  const ringThick = size * 0.032 * safeScale;

  const s = size * safeScale;
  const ox = (size - s) / 2;
  const oy = (size - s) / 2;
  const crownPts = [
    [ox + 0.28 * s, oy + 0.66 * s],
    [ox + 0.32 * s, oy + 0.36 * s],
    [ox + 0.42 * s, oy + 0.47 * s],
    [ox + 0.50 * s, oy + 0.27 * s],
    [ox + 0.58 * s, oy + 0.47 * s],
    [ox + 0.68 * s, oy + 0.36 * s],
    [ox + 0.72 * s, oy + 0.66 * s],
  ];

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const radial = Math.min(1, dist / (size * 0.68));

      // Deep dark-wood radial background
      let r = Math.round(58 - 38 * radial);
      let g = Math.round(37 - 24 * radial);
      let b = Math.round(25 - 16 * radial);
      let a = 255;

      // Outer gold crest ring
      if (Math.abs(dist - ringR) <= ringThick) {
        r = 226;
        g = 172;
        b = 72;
      }

      // Crown body + base band
      const inBand =
        x >= ox + 0.28 * s &&
        x <= ox + 0.72 * s &&
        y >= oy + 0.67 * s &&
        y <= oy + 0.74 * s;
      const inCrown = pointInPolygon(x, y, crownPts);

      if (inCrown || inBand) {
        const grad = (y - oy) / Math.max(1, s);
        r = Math.round(248 - 44 * grad);
        g = Math.round(212 - 58 * grad);
        b = Math.round(115 - 64 * grad);
      }

      // Central ember flame jewel inside crown
      const fdx = (x - cx) / (0.075 * s);
      const fdy = (y - (oy + 0.53 * s)) / (0.105 * s);
      if (fdx * fdx + fdy * fdy <= 1) {
        r = 242;
        g = Math.round(128 - 40 * fdy);
        b = 46;
      }

      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderIconPng(192, 0.96));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderIconPng(512, 0.96));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), renderIconPng(512, 0.72));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderIconPng(180, 0.9));
console.log('Generated PWA SVG and PNG icons in public/');

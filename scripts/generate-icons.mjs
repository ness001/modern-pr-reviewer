import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const root = resolve(import.meta.dirname, '..');
const outDir = resolve(root, 'public/icons');
mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function roundedRectSdf(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return out + inside - r;
}

function segmentDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function quarterArcDist(px, py, cx, cy, radius) {
  // Top-right quadrant arc: from (cx + radius, cy) to (cx, cy - radius)
  const dx = px - cx;
  const dy = py - cy;
  if (dx >= 0 && dy <= 0) {
    return Math.abs(Math.hypot(dx, dy) - radius);
  }
  const dRight = Math.hypot(px - (cx + radius), py - cy);
  const dTop = Math.hypot(px - cx, py - (cy - radius));
  return Math.min(dRight, dTop);
}

function ringDist(px, py, cx, cy, radius) {
  return Math.abs(Math.hypot(px - cx, py - cy) - radius);
}

function inFourPointStar(px, py, cx, cy, outerR, innerR) {
  const ax = Math.abs(px - cx);
  const ay = Math.abs(py - cy);
  const slope = (outerR - innerR) / innerR;
  return slope * ax + ay <= outerR || ax + slope * ay <= outerR;
}

function blend(dst, idx, r, g, b, a) {
  const alpha = Math.max(0, Math.min(1, a));
  const inv = 1 - alpha;
  const dstA = dst[idx + 3] / 255;
  const outA = alpha + dstA * inv;
  if (outA <= 0) return;
  dst[idx] = Math.round((r * alpha + dst[idx] * dstA * inv) / outA);
  dst[idx + 1] = Math.round((g * alpha + dst[idx + 1] * dstA * inv) / outA);
  dst[idx + 2] = Math.round((b * alpha + dst[idx + 2] * dstA * inv) / outA);
  dst[idx + 3] = Math.round(outA * 255);
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const samples = size <= 32 ? 8 : 4;
  const invSamples = 1 / (samples * samples);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          // Sample in 128x128 viewBox coordinates (matches public/icons/icon.svg)
          const px = ((x + (sx + 0.5) / samples) / size) * 128;
          const py = ((y + (sy + 0.5) / samples) / size) * 128;

          // Light paper squircle badge: x=6..122, y=6..122, rx=28, stroke=4 (#cbd5e1)
          const badgeSdf = roundedRectSdf(px, py, 64, 64, 58, 58, 28);
          if (badgeSdf > 2) continue;

          // Default badge fill (#ffffff) or border stroke (#cbd5e1)
          let r = 255;
          let g = 255;
          let b = 255;
          if (badgeSdf >= -2) {
            r = 203;
            g = 213;
            b = 225;
          }

          // Main branch (#0f172a): vertical line + top-left & bottom-left circles
          const mainLine = segmentDist(px, py, 40, 45, 40, 83) <= 4.75;
          const topNode = ringDist(px, py, 40, 34, 11) <= 4.25;
          const bottomLeftNode = ringDist(px, py, 40, 94, 11) <= 4.25;
          if (mainLine || topNode || bottomLeftNode) {
            r = 15;
            g = 23;
            b = 42;
          }

          // Merging PR branch (#2563eb): vertical stem, smooth curve, horizontal join, chevron, bottom-right node
          const mergeStem = segmentDist(px, py, 84, 82, 84, 56) <= 4.75;
          const mergeArc = quarterArcDist(px, py, 62, 56, 22) <= 4.75;
          const mergeJoin = segmentDist(px, py, 62, 34, 56, 34) <= 4.75;
          const arrowTop = segmentDist(px, py, 64, 23, 52, 34) <= 4.25;
          const arrowBot = segmentDist(px, py, 52, 34, 64, 45) <= 4.25;
          const bottomRightNode = ringDist(px, py, 84, 94, 11) <= 4.25;
          if (mergeStem || mergeArc || mergeJoin || arrowTop || arrowBot || bottomRightNode) {
            r = 37;
            g = 99;
            b = 235;
          }

          // Sky-blue 4-point AI sparkle (#0ea5e9) at top-right (97, 30)
          if (inFourPointStar(px, py, 97, 30, 12, 3)) {
            r = 14;
            g = 165;
            b = 233;
          }

          rAcc += r;
          gAcc += g;
          bAcc += b;
          aAcc += 1;
        }
      }

      if (aAcc > 0) {
        const idx = (y * size + x) * 4;
        const alpha = aAcc * invSamples;
        blend(buf, idx, rAcc / aAcc, gAcc / aAcc, bAcc / aAcc, alpha);
      }
    }
  }

  return encodePng(size, size, buf);
}

for (const size of SIZES) {
  const png = renderIcon(size);
  writeFileSync(resolve(outDir, `icon-${size}.png`), png);
}
console.log(`Generated icons (${SIZES.join(', ')}) in public/icons/`);

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

function crc32(data) {
  let c = 0xffffffff;
  for (const byte of data) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, crc]);
}
function insidePolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i],
      [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}
function makePng(size) {
  const pixels = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const polygons = [
    [
      [128, 286],
      [302, 286],
      [358, 220],
      [402, 220],
      [402, 340],
      [128, 340],
    ],
  ];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / scale,
        py = (y + 0.5) / scale;
      let color = [17, 17, 17, 255];
      const dist = Math.hypot(px - 256, py - 235);
      if (dist > 148 && dist < 169) color = [255, 75, 31, 255];
      if (polygons.some((poly) => insidePolygon(px, py, poly)))
        color = [241, 237, 226, 255];
      if (
        Math.hypot(px - 208, py - 340) < 29 ||
        Math.hypot(px - 346, py - 340) < 29
      )
        color = [255, 212, 0, 255];
      if (
        Math.hypot(px - 208, py - 340) < 12 ||
        Math.hypot(px - 346, py - 340) < 12
      )
        color = [17, 17, 17, 255];
      const at = (y * size + x) * 4;
      pixels.set(color, at);
    }
  const rows = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++)
    pixels.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
for (const size of [192, 512]) {
  const p = resolve(`web-app/public/icons/icon-${size}.png`);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, makePng(size));
}

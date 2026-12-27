/** Encodes RGBA pixels as an uncompressed 24-bit BMP (alpha is discarded). */
export function encodeBmp(rgba: Uint8ClampedArray, width: number, height: number): ArrayBuffer {
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const buffer = new ArrayBuffer(54 + rowSize * height);
  const view = new DataView(buffer);
  view.setUint16(0, 0x424d);
  view.setUint32(2, buffer.byteLength, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, rowSize * height, true);
  const out = new Uint8Array(buffer);
  for (let y = 0; y < height; y++) {
    let o = 54 + (height - 1 - y) * rowSize;
    for (let x = 0, i = y * width * 4; x < width; x++, i += 4) {
      out[o++] = rgba[i + 2]!;
      out[o++] = rgba[i + 1]!;
      out[o++] = rgba[i]!;
    }
  }
  return buffer;
}

export function targetSize(w: number, h: number, maxW: number, maxH: number, keepAspect: boolean) {
  if (!maxW && !maxH) return { width: w, height: h };
  if (!keepAspect) return { width: maxW || w, height: maxH || h };
  const scale = Math.min(maxW ? maxW / w : Infinity, maxH ? maxH / h : Infinity);
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

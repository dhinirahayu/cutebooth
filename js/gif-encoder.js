/**
 * Pure Client-Side Animated GIF89a Encoder
 * Uses 8x8x4 (256-color) palette with lightweight 2x2 ordered Bayer dithering
 * and standard GIF89a LZW compression. Zero Web Worker or CDN dependencies.
 */
window.GifEncoder = (() => {
  'use strict';

  const BAYER_2X2 = [
    [-0.375, 0.125],
    [0.375, -0.125],
  ];

  // Build fixed 256-color palette: 8 R x 8 G x 4 B = 256
  function buildGlobalPalette() {
    const palette = new Uint8Array(256 * 3);
    let idx = 0;
    for (let r = 0; r < 8; r += 1) {
      for (let g = 0; g < 8; g += 1) {
        for (let b = 0; b < 4; b += 1) {
          palette[idx++] = Math.round((r * 255) / 7);
          palette[idx++] = Math.round((g * 255) / 7);
          palette[idx++] = Math.round((b * 255) / 3);
        }
      }
    }
    return palette;
  }

  const GLOBAL_PALETTE = buildGlobalPalette();

  function quantizeRgba(rgba, width, height) {
    const out = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) {
      const bayerRow = BAYER_2X2[y & 1];
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        const dither = bayerRow[x & 1];
        const r = Math.max(0, Math.min(255, rgba[i] + dither * 36));
        const g = Math.max(0, Math.min(255, rgba[i + 1] + dither * 36));
        const b = Math.max(0, Math.min(255, rgba[i + 2] + dither * 72));

        const ri = Math.min(7, Math.floor((r * 7.99) / 256));
        const gi = Math.min(7, Math.floor((g * 7.99) / 256));
        const bi = Math.min(3, Math.floor((b * 3.99) / 256));
        out[y * width + x] = (ri << 5) | (gi << 2) | bi;
      }
    }
    return out;
  }

  function lzwEncode(pixels, minCodeSize) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    let maxCode = 1 << codeSize;

    const output = [];
    let curByte = 0;
    let curBits = 0;

    function writeBits(code, bits) {
      curByte |= code << curBits;
      curBits += bits;
      while (curBits >= 8) {
        output.push(curByte & 0xff);
        curByte >>= 8;
        curBits -= 8;
      }
    }

    let dict = new Map();
    function resetDict() {
      dict = new Map();
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
      maxCode = 1 << codeSize;
    }

    writeBits(clearCode, codeSize);
    if (pixels.length === 0) {
      writeBits(eoiCode, codeSize);
      if (curBits > 0) output.push(curByte & 0xff);
      return output;
    }

    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i += 1) {
      const k = pixels[i];
      const key = (prefix << 8) | k;
      const hit = dict.get(key);
      if (hit !== undefined) {
        prefix = hit;
      } else {
        writeBits(prefix, codeSize);
        if (nextCode < 4096) {
          dict.set(key, nextCode++);
          if (nextCode > maxCode && codeSize < 12) {
            codeSize += 1;
            maxCode = 1 << codeSize;
          }
        } else {
          writeBits(clearCode, codeSize);
          resetDict();
        }
        prefix = k;
      }
    }

    writeBits(prefix, codeSize);
    writeBits(eoiCode, codeSize);
    if (curBits > 0) {
      output.push(curByte & 0xff);
    }
    return output;
  }

  function pushUint16(arr, val) {
    arr.push(val & 0xff, (val >> 8) & 0xff);
  }

  function pushSubBlocks(arr, data) {
    for (let i = 0; i < data.length; i += 255) {
      const size = Math.min(255, data.length - i);
      arr.push(size);
      for (let j = 0; j < size; j += 1) {
        arr.push(data[i + j]);
      }
    }
    arr.push(0x00);
  }

  /**
   * Encode an array of ImageData frames into an animated GIF Blob.
   * @param {Array<{imageData: ImageData, delayMs: number}>} frames
   * @param {number} width
   * @param {number} height
   * @returns {Blob}
   */
  function encode(frames, width, height) {
    const bytes = [];

    // Header: GIF89a
    bytes.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

    // Logical Screen Descriptor
    pushUint16(bytes, width);
    pushUint16(bytes, height);
    // Global Color Table Flag (1), Color Res (7), Sort (0), Size of GCT (7 -> 256 colors)
    bytes.push(0xf7, 0x00, 0x00);

    // Global Color Table (256 * 3 bytes)
    for (let i = 0; i < GLOBAL_PALETTE.length; i += 1) {
      bytes.push(GLOBAL_PALETTE[i]);
    }

    // Netscape 2.0 Application Extension (infinite loop)
    bytes.push(
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00
    );

    const minCodeSize = 8;

    for (let f = 0; f < frames.length; f += 1) {
      const { imageData, delayMs } = frames[f];
      const delayCs = Math.max(2, Math.round((delayMs || 450) / 10));

      // Graphic Control Extension
      bytes.push(0x21, 0xf9, 0x04, 0x04);
      pushUint16(bytes, delayCs);
      bytes.push(0x00, 0x00);

      // Image Descriptor
      bytes.push(0x2c);
      pushUint16(bytes, 0);
      pushUint16(bytes, 0);
      pushUint16(bytes, width);
      pushUint16(bytes, height);
      bytes.push(0x00); // Use global color table

      // LZW Image Data
      bytes.push(minCodeSize);
      const indexed = quantizeRgba(imageData.data, width, height);
      const lzw = lzwEncode(indexed, minCodeSize);
      pushSubBlocks(bytes, lzw);
    }

    // GIF Trailer
    bytes.push(0x3b);

    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
  }

  return { encode };
})();


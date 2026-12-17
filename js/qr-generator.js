/**
 * Pure Client-Side ISO/IEC 18004 QR Code Generator (Byte Mode, ECC Level M, Versions 1-16)
 * Supports URLs up to ~450 UTF-8 bytes with crisp quiet zone margin and zero external dependencies.
 */
window.QrGenerator = (() => {
  'use strict';

  // GF(256) with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i += 1) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i += 1) {
      EXP[i] = EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i += 1) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEcc(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i += 1) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j += 1) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // Versions 1..16 at ECC Level M: [totalDataBytes, ecBytesPerBlock, g1Blocks, g1DataBytes, g2Blocks, g2DataBytes]
  const VERSION_M = [
    null,
    [16, 10, 1, 16, 0, 0],   // V1
    [28, 16, 1, 28, 0, 0],   // V2
    [44, 26, 1, 44, 0, 0],   // V3
    [64, 18, 2, 32, 0, 0],   // V4
    [86, 24, 2, 43, 0, 0],   // V5
    [108, 16, 4, 27, 0, 0],  // V6
    [124, 18, 4, 31, 0, 0],  // V7
    [154, 22, 2, 38, 2, 39], // V8
    [182, 22, 3, 36, 2, 37], // V9
    [216, 26, 4, 43, 1, 44], // V10
    [254, 30, 1, 50, 4, 51], // V11
    [290, 22, 6, 36, 2, 37], // V12
    [334, 22, 8, 37, 1, 38], // V13
    [365, 24, 4, 40, 5, 41], // V14
    [415, 24, 5, 41, 5, 42], // V15
    [453, 28, 7, 45, 3, 46], // V16
  ];

  const ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
  ];

  function encodeBytesUtf8(str) {
    return new TextEncoder().encode(str);
  }

  function selectVersion(byteLen) {
    for (let v = 1; v <= 16; v += 1) {
      const cap = VERSION_M[v][0];
      const ccBits = v <= 9 ? 8 : 16;
      const overheadBits = 4 + ccBits;
      if (Math.ceil((overheadBits + byteLen * 8) / 8) <= cap) {
        return v;
      }
    }
    return 16;
  }

  function buildCodewords(bytes, version) {
    const [totalData, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = VERSION_M[version];
    const ccBits = version <= 9 ? 8 : 16;
    const maxBytes = totalData - (version <= 9 ? 2 : 3);
    const payload = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;

    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i -= 1) {
        bits.push((val >> i) & 1);
      }
    }

    // Mode 0100 (Byte)
    pushBits(0b0100, 4);
    pushBits(payload.length, ccBits);
    for (let i = 0; i < payload.length; i += 1) {
      pushBits(payload[i], 8);
    }

    const totalBits = totalData * 8;
    const termLen = Math.min(4, totalBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    let padToggle = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }

    // Split blocks & compute RS ECC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i += 1) {
      const blk = Uint8Array.from(dataBytes.slice(offset, offset + g1Data));
      offset += g1Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEcc(blk, ecPerBlock));
    }
    for (let i = 0; i < g2Count; i += 1) {
      const blk = Uint8Array.from(dataBytes.slice(offset, offset + g2Data));
      offset += g2Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEcc(blk, ecPerBlock));
    }

    const interleaved = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i += 1) {
      for (let b = 0; b < dataBlocks.length; b += 1) {
        if (i < dataBlocks[b].length) interleaved.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i += 1) {
      for (let b = 0; b < ecBlocks.length; b += 1) {
        interleaved.push(ecBlocks[b][i]);
      }
    }
    return interleaved;
  }

  function createMatrix(version) {
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y][x] = dark ? 1 : 0;
      isFunc[y][x] = 1;
    }

    function drawFinder(cx, cy) {
      for (let dy = -4; dy <= 4; dy += 1) {
        for (let dx = -4; dx <= 4; dx += 1) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          const dark = dist !== 2 && dist !== 4;
          setFunc(cx + dx, cy + dy, dark);
        }
      }
    }

    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      setFunc(i, 6, i % 2 === 0);
      setFunc(6, i, i % 2 === 0);
    }

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (let i = 0; i < pos.length; i += 1) {
      for (let j = 0; j < pos.length; j += 1) {
        const ax = pos[i];
        const ay = pos[j];
        if ((ax === 6 && ay === 6) || (ax === 6 && ay === size - 7) || (ax === size - 7 && ay === 6)) {
          continue;
        }
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            setFunc(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }

    // Dark module & reserve format info
    setFunc(8, size - 8, true);
    for (let i = 0; i < 9; i += 1) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i += 1) {
      setFunc(size - 1 - i, 8, false);
      if (i < 7) setFunc(8, size - 1 - i, false);
    }

    // Reserve version info for V7+
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i += 1) {
        const dark = ((bits >> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, dark);
        setFunc(b, a, dark);
      }
    }

    return { size, modules, isFunc };
  }

  function placeData(matrix, codewords) {
    const { size, modules, isFunc } = matrix;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let up = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step += 1) {
        const y = up ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx += 1) {
          const x = right - dx;
          if (!isFunc[y][x]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx += 1;
            }
            modules[y][x] = bit;
          }
        }
      }
      up = !up;
    }
  }

  function applyMask(modules, isFunc, size, maskId) {
    const out = modules.map((row) => Uint8Array.from(row));
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (isFunc[y][x]) continue;
        let invert = false;
        if (maskId === 0) invert = (x + y) % 2 === 0;
        else if (maskId === 1) invert = y % 2 === 0;
        else if (maskId === 2) invert = x % 3 === 0;
        else if (maskId === 3) invert = (x + y) % 3 === 0;
        else if (maskId === 4) invert = (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
        else if (maskId === 5) invert = ((x * y) % 2) + ((x * y) % 3) === 0;
        else if (maskId === 6) invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
        else invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
        if (invert) out[y][x] ^= 1;
      }
    }

    // Format info for ECC M (00) + maskId
    const data = (0b00 << 3) | maskId;
    let rem = data;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const fmt = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i += 1) out[i][8] = (fmt >> i) & 1;
    out[7][8] = (fmt >> 6) & 1;
    out[8][8] = (fmt >> 7) & 1;
    out[8][7] = (fmt >> 8) & 1;
    for (let i = 9; i < 15; i += 1) out[8][14 - i] = (fmt >> i) & 1;

    for (let i = 0; i < 8; i += 1) out[8][size - 1 - i] = (fmt >> i) & 1;
    for (let i = 8; i < 15; i += 1) out[size - 15 + i][8] = (fmt >> i) & 1;

    return out;
  }

  function penaltyScore(grid, size) {
    let score = 0;
    // Run lengths
    for (let y = 0; y < size; y += 1) {
      let run = 1;
      for (let x = 1; x < size; x += 1) {
        if (grid[y][x] === grid[y][x - 1]) {
          run += 1;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let x = 0; x < size; x += 1) {
      let run = 1;
      for (let y = 1; y < size; y += 1) {
        if (grid[y][x] === grid[y - 1][x]) {
          run += 1;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // 2x2 blocks
    for (let y = 0; y < size - 1; y += 1) {
      for (let x = 0; x < size - 1; x += 1) {
        const c = grid[y][x];
        if (c === grid[y][x + 1] && c === grid[y + 1][x] && c === grid[y + 1][x + 1]) {
          score += 3;
        }
      }
    }
    return score;
  }

  function generateMatrix(text) {
    const bytes = encodeBytesUtf8(text);
    const version = selectVersion(bytes.length);
    const codewords = buildCodewords(bytes, version);
    const matrix = createMatrix(version);
    placeData(matrix, codewords);

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m += 1) {
      const candidate = applyMask(matrix.modules, matrix.isFunc, matrix.size, m);
      const sc = penaltyScore(candidate, matrix.size);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = candidate;
      }
    }
    return { grid: bestGrid, size: matrix.size };
  }

  function renderToCanvas(canvas, text, options = {}) {
    const darkColor = options.darkColor || '#2E1117';
    const lightColor = options.lightColor || '#FFFFFF';
    const { grid, size } = generateMatrix(text);
    const quiet = 4;
    const total = size + quiet * 2;
    const targetPx = options.pixelSize || 320;
    const scale = Math.max(4, Math.floor(targetPx / total));
    const pxSize = total * scale;

    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = lightColor;
    ctx.fillRect(0, 0, pxSize, pxSize);
    ctx.fillStyle = darkColor;

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (grid[y][x]) {
          ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
        }
      }
    }
  }

  return { renderToCanvas, generateMatrix };
})();


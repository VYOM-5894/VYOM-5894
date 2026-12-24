import sharp from "sharp";

function findBackgroundColor(pixels, w, h) {
  const samples = [
    [0, 0], [1, 0], [2, 0], [0, 1], [1, 1],
    [w - 1, 0], [w - 2, 0], [w - 3, 0], [w - 1, 1],
  ];
  const pts = samples.map(([x, y]) => pixels[y * w + x]);
  const r = pts.reduce((s, p) => s + p.r, 0) / pts.length;
  const g = pts.reduce((s, p) => s + p.g, 0) / pts.length;
  const b = pts.reduce((s, p) => s + p.b, 0) / pts.length;
  return { r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b };
}

function floodBackground(pixels, w, h, bg) {
  const total = w * h;
  const isBg = new Uint8Array(total);
  const queue = [];

  const isBgLike = (p) => {
    const dr = p.r - bg.r;
    const dg = p.g - bg.g;
    const db = p.b - bg.b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    return (
      (p.sat < 44 && p.lum > 140) ||
      (dist < 56 && p.sat < 42 && Math.abs(p.lum - bg.lum) < 64)
    );
  };

  const enqueue = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (isBg[idx]) return;
    if (isBgLike(pixels[idx])) {
      isBg[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < w; x += 1) enqueue(x, 0);
  for (let y = 0; y < h; y += 1) {
    enqueue(0, y);
    if (y < Math.floor(h * 0.85)) enqueue(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % w;
    const y = Math.floor(idx / w);
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Trim thin protruding horizontal fixtures touching the right wall (e.g. towel rail)
  for (let y = 1; y < Math.floor(h * 0.72); y += 1) {
    for (let x = w - 1; x >= Math.floor(w * 0.78); x -= 1) {
      const idx = y * w + x;
      if (isBg[idx]) break;
      const aboveBg = (y - 2 < 0 || isBg[(y - 2) * w + x]) && isBg[(y - 1) * w + x];
      const belowBg = (y + 2 >= h || isBg[(y + 2) * w + x]) && (y + 1 >= h || isBg[(y + 1) * w + x]);
      const thinBar =
        (isBg[(y - 1) * w + x] && (y + 2 >= h || isBg[(y + 2) * w + x])) ||
        (aboveBg && belowBg) ||
        (pixels[idx].lum > 114 && pixels[idx].sat < 42);
      if (thinBar) {
        isBg[idx] = 1;
      } else {
        break;
      }
    }
  }

  // Clean isolated 1-row slivers on the bottom row where row above is background
  for (let x = 0; x < w; x += 1) {
    const bottomIdx = (h - 1) * w + x;
    const aboveIdx = (h - 2) * w + x;
    if (!isBg[bottomIdx] && isBg[aboveIdx]) {
      isBg[bottomIdx] = 1;
    }
  }

  // Remove tiny disconnected foreground specks (< 8 pixels)
  const visited = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (isBg[i] || visited[i]) continue;
    const comp = [i];
    visited[i] = 1;
    let cHead = 0;
    while (cHead < comp.length) {
      const cur = comp[cHead++];
      const cx = cur % w;
      const cy = Math.floor(cur / w);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (!isBg[ni] && !visited[ni]) {
          visited[ni] = 1;
          comp.push(ni);
        }
      }
    }
    if (comp.length < 8) {
      for (const ci of comp) isBg[ci] = 1;
    }
  }

  return isBg;
}

function toPixels(data, count) {
  const pixels = new Array(count);
  for (let i = 0; i < count; i += 1) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    pixels[i] = { r, g, b, lum, sat };
  }
  return pixels;
}

export async function buildAvatarPhotoDataUri(avatarPath, outSize = 440) {
  const { left, top, width, height } = await computeFaceCrop(avatarPath);
  const buf = await sharp(avatarPath)
    .rotate()
    .extract({ left, top, width, height })
    .resize(outSize, outSize, { kernel: sharp.kernel.lanczos3 })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();

  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

async function computeFaceCrop(avatarPath) {
  const meta = await sharp(avatarPath).rotate().metadata();
  const width = meta.width ?? 400;
  const height = meta.height ?? 400;

  const scanW = 48;
  const scanH = Math.max(48, Math.round((height / width) * scanW));
  const scanRaw = await sharp(avatarPath)
    .rotate()
    .resize(scanW, scanH, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();

  const scanPixels = toPixels(scanRaw, scanW * scanH);
  const scanBg = findBackgroundColor(scanPixels, scanW, scanH);
  const scanIsBg = floodBackground(scanPixels, scanW, scanH, scanBg);

  const scanVisited = new Uint8Array(scanW * scanH);
  let mainComp = [];
  for (let i = 0; i < scanW * scanH; i += 1) {
    if (scanIsBg[i] || scanVisited[i]) continue;
    const comp = [i];
    scanVisited[i] = 1;
    let cHead = 0;
    while (cHead < comp.length) {
      const cur = comp[cHead++];
      const cx = cur % scanW;
      const cy = Math.floor(cur / scanW);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        if (nx < 0 || nx >= scanW || ny < 0 || ny >= scanH) continue;
        const ni = ny * scanW + nx;
        if (!scanIsBg[ni] && !scanVisited[ni]) {
          scanVisited[ni] = 1;
          comp.push(ni);
        }
      }
    }
    if (comp.length > mainComp.length) mainComp = comp;
  }

  let headTopRow = scanH;
  for (const idx of mainComp) {
    const y = Math.floor(idx / scanW);
    if (y < headTopRow) headTopRow = y;
  }

  let sumX = 0;
  let countHead = 0;
  for (const idx of mainComp) {
    const x = idx % scanW;
    const y = Math.floor(idx / scanW);
    if (y <= headTopRow + Math.round(scanH * 0.28)) {
      sumX += x;
      countHead += 1;
    }
  }

  const headTopPx = headTopRow < scanH ? (headTopRow / scanH) * height : height * 0.2;
  const headCenterX = countHead > 0 ? ((sumX / countHead) / scanW) * width : width * 0.56;

  const minDim = Math.min(width, height);
  const side = Math.round(minDim * 0.92);
  const left = Math.max(0, Math.min(width - side, Math.round(headCenterX - side / 2)));
  const top = Math.max(0, Math.min(height - side, Math.round(headTopPx - side * 0.04)));

  return { left, top, width: side, height: side };
}

/**
 * Reads the user's photo with sharp, detects the head top & horizontal center,
 * and crops tightly from right above the hair down to the collar (~92% of min dimension),
 * then draws as a 40x40 grid with empty background squares and 7 contrast-stretched shades.
 */
export async function buildAvatarGrid(avatarPath, gridSize = 40) {
  const { left, top, width: side } = await computeFaceCrop(avatarPath);

  const { data } = await sharp(avatarPath)
    .rotate()
    .extract({ left, top, width: side, height: side })
    .resize(120, 120, { kernel: sharp.kernel.lanczos3 })
    .sharpen({ sigma: 1.1, m1: 1.2, m2: 2.4 })
    .resize(gridSize, gridSize, { kernel: sharp.kernel.lanczos3 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = toPixels(data, gridSize * gridSize);
  const bg = findBackgroundColor(pixels, gridSize, gridSize);
  const isBg = floodBackground(pixels, gridSize, gridSize, bg);

  // Apply gentle local contrast (unsharp mask) on foreground luminance at 40x40 grid scale
  const enhancedLum = new Float64Array(pixels.length);
  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const idx = y * gridSize + x;
      if (isBg[idx]) continue;
      let sum = 0;
      let cnt = 0;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && !isBg[ny * gridSize + nx]) {
          sum += pixels[ny * gridSize + nx].lum;
          cnt += 1;
        }
      }
      const localAvg = cnt > 0 ? sum / cnt : pixels[idx].lum;
      enhancedLum[idx] = Math.max(0, Math.min(255, pixels[idx].lum + 0.35 * (pixels[idx].lum - localAvg)));
    }
  }

  const fgIndices = [];
  for (let i = 0; i < pixels.length; i += 1) {
    if (!isBg[i]) fgIndices.push(i);
  }
  fgIndices.sort((a, b) => enhancedLum[a] - enhancedLum[b]);

  const lowLum = enhancedLum[fgIndices[Math.floor(fgIndices.length * 0.04)]] ?? 20;
  const highLum = enhancedLum[fgIndices[Math.floor(fgIndices.length * 0.96)]] ?? 215;
  const span = Math.max(24, highLum - lowLum);

  const rankMap = new Float64Array(pixels.length);
  const denom = Math.max(1, fgIndices.length - 1);
  for (let r = 0; r < fgIndices.length; r += 1) {
    rankMap[fgIndices[r]] = r / denom;
  }

  const grid = new Array(gridSize);
  for (let y = 0; y < gridSize; y += 1) {
    const row = new Array(gridSize);
    for (let x = 0; x < gridSize; x += 1) {
      const idx = y * gridSize + x;
      if (isBg[idx]) {
        row[x] = 0;
      } else {
        const linear = Math.max(0, Math.min(1, (enhancedLum[idx] - lowLum) / span));
        // Blend linear luminance with rank equalization to reveal facial contours without blowing out skin
        const blended = 0.65 * Math.pow(linear, 0.88) + 0.35 * rankMap[idx];
        const shade = 1 + Math.min(6, Math.floor(blended * 7));
        row[x] = shade;
      }
    }
    grid[y] = row;
  }

  return grid;
}

import crypto from "node:crypto";
import { buildEmbeddedFontCss } from "./fonts.mjs";
import { renderLogoMarkup } from "./icons.mjs";
import { PIXEL_FONT_5X7 } from "./theme.mjs";

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text ?? "").trim().split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(0, maxChars - 3))}...`;
  }
  return lines;
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function formatDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function cardShell({ width, height, title, theme, css, fontCss, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .t-reg { font-family: 'JetBrains Mono', ui-monospace, monospace; font-weight: 400; }
    .t-bold { font-family: 'JetBrains Mono', ui-monospace, monospace; font-weight: 700; }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
      .resting-on { opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
      .resting-off { opacity: 0 !important; }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

function sampleBadge(theme, x, y, show) {
  if (!show) return { markup: "", text: "" };
  const label = "Sample data";
  return {
    text: label,
    markup: `<g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="96" height="22" rx="4" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="8" y="7" width="8" height="8" rx="1.5" fill="${theme.squares[3]}"/>
      <text x="21" y="15" class="t-reg" font-size="10.5" fill="${theme.secondaryText}">${label}</text>
    </g>`,
  };
}

function sectionHeader(theme, x, y, titleText, rightText = "") {
  return {
    text: `${titleText}${rightText}`,
    markup: `<rect x="${x}" y="${y - 10}" width="10" height="10" rx="2" fill="${theme.squares[3]}"/>
      <text x="${x + 18}" y="${y - 1}" class="t-bold" font-size="12" letter-spacing="1.2" fill="${theme.secondaryText}">${esc(titleText)}</text>
      ${rightText ? `<text x="1244" y="${y - 1}" text-anchor="end" class="t-reg" font-size="11.5" fill="${theme.secondaryText}">${esc(rightText)}</text>` : ""}`,
  };
}

// 1. HEADER CARD (1280 x 420)
export async function renderHeaderCard(config, theme, avatarDataUri) {
  const width = 1280;
  const height = 420;
  const avatarX = 38;
  const avatarY = 38;
  const avatarSize = 344;

  // Embedded original photo framed in a 3D layered card with diagonal sheen & square corner accents
  const avatarMarkup = `<defs>
      <clipPath id="avatar-clip">
        <rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" rx="12"/>
      </clipPath>
      <linearGradient id="photo-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.32"/>
        <stop offset="55%" stop-color="#ffffff" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect class="photo-shadow resting-on" x="${avatarX + 12}" y="${avatarY + 12}" width="${avatarSize}" height="${avatarSize}" rx="12" fill="${theme.squares[1]}" stroke="${theme.squares[2]}" stroke-width="1.5"/>
    <rect class="photo-mid resting-on" x="${avatarX + 6}" y="${avatarY + 6}" width="${avatarSize}" height="${avatarSize}" rx="12" fill="${theme.pillBg}" stroke="${theme.squares[3]}" stroke-width="1.5"/>
    <g class="photo-3d resting-on">
      <rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" rx="12" fill="${theme.pillBg}"/>
      <image href="${avatarDataUri}" x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-clip)"/>
      <g clip-path="url(#avatar-clip)">
        <rect class="photo-sheen resting-off" x="${avatarX - avatarSize}" y="${avatarY}" width="${avatarSize * 1.4}" height="${avatarSize}" fill="url(#photo-sheen)"/>
      </g>
      <rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" rx="12" fill="none" stroke="${theme.squares[theme.isDark ? 4 : 3]}" stroke-width="2"/>
      <rect x="${avatarX + 10}" y="${avatarY + 10}" width="10" height="10" rx="2" fill="${theme.squares[theme.isDark ? 4 : 3]}"/>
      <rect x="${avatarX + avatarSize - 20}" y="${avatarY + avatarSize - 20}" width="10" height="10" rx="2" fill="${theme.squares[theme.isDark ? 4 : 3]}"/>
    </g>`;

  // Pixel font grid on the right
  const nameUpper = config.shortName.toUpperCase().slice(0, 8);
  const colsPerChar = 5;
  const charGap = 1;
  const nameCols = nameUpper.length * colsPerChar + Math.max(0, nameUpper.length - 1) * charGap;
  const gridCols = Math.max(41, nameCols + 10);
  const gridRows = 11;
  const startCol = Math.floor((gridCols - nameCols) / 2);
  const startRow = 2;

  const letterCells = new Set();
  for (let i = 0; i < nameUpper.length; i += 1) {
    const glyph = PIXEL_FONT_5X7[nameUpper[i]] ?? PIXEL_FONT_5X7[" "];
    const baseCol = startCol + i * (colsPerChar + charGap);
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (glyph[r][c] === "1") {
          letterCells.add(`${baseCol + c},${startRow + r}`);
        }
      }
    }
  }

  const rand = seededRand(894);
  const nameOriginX = 430;
  const nameOriginY = 38;
  const pPitch = 19.2;
  const pSize = 15.2;

  const bgCells = [];
  const litCellsByCol = new Map();

  for (let c = 0; c < gridCols; c += 1) {
    for (let r = 0; r < gridRows; r += 1) {
      const x = nameOriginX + c * pPitch;
      const y = nameOriginY + r * pPitch;
      const rVal = rand();
      const randIdx = rVal > 0.68 ? 1 : 0;
      bgCells.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pSize}" height="${pSize}" rx="2.6" fill="${theme.squares[randIdx]}"/>`
      );
      if (letterCells.has(`${c},${r}`)) {
        if (!litCellsByCol.has(c)) litCellsByCol.set(c, []);
        litCellsByCol.get(c).push({ x, y, r });
      }
    }
  }

  const litColumnsMarkup = [...litCellsByCol.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([col, cells]) => {
      const relCol = col - startCol;
      const delay = (relCol * 0.045).toFixed(3);
      const litRects = cells
        .map(
          ({ x, y }) =>
            `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pSize}" height="${pSize}" rx="2.6" fill="${theme.squares[theme.isDark ? 4 : 3]}"/>`
        )
        .join("");
      const sweepRects = cells
        .map(
          ({ x, y }) =>
            `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pSize}" height="${pSize}" rx="2.6" fill="${theme.highlight}"/>`
        )
        .join("");
      return `<g class="name-col resting-on" style="animation-delay:${delay}s">${litRects}</g><g class="sweep-col resting-off" style="animation-delay:${delay}s">${sweepRects}</g>`;
    })
    .join("");

  const roleLines = wrapText(config.role, 58, 2);
  const roleStartY = 288;
  const roleMarkup = roleLines
    .map(
      (line, idx) =>
        `<text x="430" y="${roleStartY + idx * 28}" class="t-bold" font-size="19" fill="${theme.text}">${esc(line)}</text>`
    )
    .join("");

  const locY = roleStartY + roleLines.length * 28 + 20;
  const locationMarkup = `<g class="meta-fade resting-on">
    <rect x="430" y="${locY - 12}" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <rect x="434" y="${locY - 8}" width="4" height="4" rx="0.8" fill="${theme.card}"/>
    <text x="452" y="${locY - 1}" class="t-reg" font-size="15" fill="${theme.secondaryText}">${esc(config.location)}</text>
    <text x="1238" y="${locY - 1}" text-anchor="end" class="t-reg" font-size="14" fill="${theme.secondaryText}">@${esc(config.username)}</text>
  </g>`;

  const regularText = `${config.location}@${config.username}`;
  const boldText = roleLines.join(" ");
  const fontCss = await buildEmbeddedFontCss(regularText, boldText);

  const css = `
    .photo-3d { transform-box: fill-box; transform-origin: center; animation: photo3d 14s ease-in-out infinite; }
    .photo-shadow { transform-box: fill-box; transform-origin: center; animation: shadow3d 14s ease-in-out infinite; }
    .photo-mid { transform-box: fill-box; transform-origin: center; animation: mid3d 14s ease-in-out infinite; }
    .photo-sheen { opacity: 0; animation: sheenSweep 14s ease-in-out infinite; }
    .name-col { animation: nameLit 14s ease-in-out infinite; }
    .sweep-col { opacity: 0; animation: nameSweep 14s ease-in-out infinite; }
    .meta-fade { animation: metaPulse 14s ease-in-out infinite; }
    @keyframes photo3d {
      0%, 10% { opacity: 1; transform: perspective(750px) rotateY(0deg) rotateX(0deg) scale(1); }
      14%, 19% { opacity: 0; transform: perspective(750px) rotateY(-82deg) rotateX(8deg) scale(0.86); }
      25% { opacity: 1; transform: perspective(750px) rotateY(10deg) rotateX(-5deg) scale(1.02); }
      33% { opacity: 1; transform: perspective(750px) rotateY(-7deg) rotateX(4deg) scale(1.01); }
      41% { opacity: 1; transform: perspective(750px) rotateY(4deg) rotateX(-3deg) scale(1.01); }
      48%, 100% { opacity: 1; transform: perspective(750px) rotateY(0deg) rotateX(0deg) scale(1); }
    }
    @keyframes shadow3d {
      0%, 10% { opacity: 1; transform: translate(0px, 0px) scale(1); }
      14%, 19% { opacity: 0; transform: translate(-8px, 6px) scale(0.88); }
      25% { opacity: 1; transform: translate(6px, 4px) scale(1); }
      33% { opacity: 1; transform: translate(-5px, -3px) scale(1); }
      48%, 100% { opacity: 1; transform: translate(0px, 0px) scale(1); }
    }
    @keyframes mid3d {
      0%, 10% { opacity: 1; transform: translate(0px, 0px); }
      14%, 19% { opacity: 0; transform: translate(-4px, 3px); }
      25% { opacity: 1; transform: translate(3px, 2px); }
      33% { opacity: 1; transform: translate(-2px, -1px); }
      48%, 100% { opacity: 1; transform: translate(0px, 0px); }
    }
    @keyframes sheenSweep {
      0%, 24% { opacity: 0; transform: translateX(0px); }
      30% { opacity: 0.9; }
      40% { opacity: 0; transform: translateX(${avatarSize * 2.1}px); }
      100% { opacity: 0; transform: translateX(${avatarSize * 2.1}px); }
    }
    @keyframes nameLit {
      0%, 10% { opacity: 1; }
      13%, 23% { opacity: 0; }
      28%, 100% { opacity: 1; }
    }
    @keyframes nameSweep {
      0%, 28% { opacity: 0; }
      33% { opacity: 0.72; }
      40%, 100% { opacity: 0; }
    }
    @keyframes metaPulse {
      0%, 10% { opacity: 1; }
      14%, 24% { opacity: 0.15; }
      32%, 100% { opacity: 1; }
    }
  `;

  return cardShell({
    width,
    height,
    title: `${config.shortName} — ${config.username}`,
    theme,
    css,
    fontCss,
    body: `${avatarMarkup}<g>${bgCells.join("")}</g>${litColumnsMarkup}${roleMarkup}${locationMarkup}`,
  });
}

// 2. ABOUT CARD (1280 x 288)
export async function renderAboutCard(config, theme) {
  const width = 1280;
  const height = 288;
  const hdr = sectionHeader(theme, 32, 42, "ABOUT // GIT LOG", "$ git log --graph --oneline");
  const commits = config.about.slice(0, 4);

  const branchX = 52;
  const firstY = 92;
  const stepY = 48;
  const lastY = firstY + (commits.length - 1) * stepY;
  const lineLen = Math.max(10, lastY - firstY);

  const rows = commits
    .map((item, idx) => {
      const y = firstY + idx * stepY;
      const hash = shortHash(`${item.date}:${item.message}`);
      const isHead = idx === 0;
      const delay = (idx * 0.28).toFixed(2);
      const badge = isHead
        ? `<rect x="166" y="${y - 14}" width="128" height="22" rx="4" fill="${theme.pillBg}" stroke="${theme.squares[3]}" stroke-width="1"/>
           <text x="230" y="${y + 1}" text-anchor="middle" class="t-bold" font-size="11.5" fill="${theme.squares[isHead && theme.isDark ? 4 : 3]}">(HEAD -&gt; main)</text>`
        : "";
      const msgX = isHead ? 308 : 166;
      const nodeFill = isHead ? theme.squares[4] : theme.squares[2];
      const nodeStroke = isHead ? theme.highlight : theme.squares[3];
      return `<g class="c-row resting-on" style="animation-delay:${delay}s">
        <rect x="${branchX - 6}" y="${y - 6}" width="12" height="12" rx="2.2" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="1.5"/>
        <text x="80" y="${y + 4}" class="t-bold" font-size="14" fill="${theme.squares[theme.isDark ? 4 : 3]}">${hash}</text>
        ${badge}
        <text x="${msgX}" y="${y + 4}" class="t-reg" font-size="14.5" fill="${theme.text}">${esc(item.message)}</text>
        <text x="1244" y="${y + 4}" text-anchor="end" class="t-reg" font-size="13" fill="${theme.secondaryText}">${esc(item.date)}</text>
      </g>`;
    })
    .join("");

  const regularText =
    hdr.text +
    commits.map((c) => `${c.date} ${c.message} ${shortHash(`${c.date}:${c.message}`)}`).join(" ");
  const boldText =
    "ABOUT // GIT LOG (HEAD -> main) " +
    commits.map((c) => shortHash(`${c.date}:${c.message}`)).join(" ");
  const fontCss = await buildEmbeddedFontCss(regularText, boldText);

  const css = `
    .b-line { stroke-dasharray: ${lineLen}; stroke-dashoffset: 0; animation: drawLine 12s ease-in-out infinite; }
    .c-row { transform-box: fill-box; transform-origin: left center; animation: rowPop 12s ease-in-out infinite; }
    @keyframes drawLine {
      0%, 10% { stroke-dashoffset: 0; }
      14%, 20% { stroke-dashoffset: ${lineLen}; }
      38%, 100% { stroke-dashoffset: 0; }
    }
    @keyframes rowPop {
      0%, 10% { opacity: 1; transform: translateX(0); }
      14%, 20% { opacity: 0; transform: translateX(-10px); }
      26%, 100% { opacity: 1; transform: translateX(0); }
    }
  `;

  return cardShell({
    width,
    height,
    title: "About — git log",
    theme,
    css,
    fontCss,
    body: `${hdr.markup}
      <line x1="${branchX}" y1="${firstY}" x2="${branchX}" y2="${lastY}" stroke="${theme.squares[2]}" stroke-width="2.5" class="b-line resting-on"/>
      ${rows}`,
  });
}

// 3. STACK CARD (1280 x 336)
export async function renderStackCard(config, theme) {
  const width = 1280;
  const height = 336;
  const tools = config.stack.slice(0, 16);
  const hdr = sectionHeader(theme, 32, 42, "STACK // TOOLBOX", `${tools.length} tools`);

  const cols = 8;
  const tileW = 140;
  const tileH = 112;
  const gap = 12;
  const startX = 38;
  const startY = 72;

  const tilesMarkup = tools
    .map((tool, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (tileW + gap);
      const y = startY + row * (tileH + gap);
      const delay = (i * 0.085).toFixed(3);
      const logo = renderLogoMarkup(tool, {
        x: x + tileW / 2 - 18,
        y: y + 20,
        size: 36,
        color: i % 3 === 0 ? theme.squares[theme.isDark ? 4 : 3] : theme.text,
      });
      const fontSize = tool.length > 12 ? 11.5 : 13;
      return `<g class="tile resting-on" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="8" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${x + 8}" y="${y + 8}" width="6" height="6" rx="1.2" fill="${theme.squares[2]}"/>
        ${logo}
        <text x="${x + tileW / 2}" y="${y + 88}" text-anchor="middle" class="t-bold" font-size="${fontSize}" fill="${theme.text}">${esc(tool)}</text>
      </g>`;
    })
    .join("");

  const fontCss = await buildEmbeddedFontCss(hdr.text, `STACK // TOOLBOX ${tools.join(" ")}`);
  const css = `
    .tile { transform-box: fill-box; transform-origin: center; animation: flipIn 12s ease-in-out infinite; }
    @keyframes flipIn {
      0%, 10% { opacity: 1; transform: scaleX(1); }
      14%, 20% { opacity: 0; transform: scaleX(0); }
      25%, 100% { opacity: 1; transform: scaleX(1); }
    }
  `;

  return cardShell({
    width,
    height,
    title: "Tech Stack",
    theme,
    css,
    fontCss,
    body: `${hdr.markup}${tilesMarkup}`,
  });
}

// 4. STATS CARD (630 x 360)
export async function renderStatsCard(data, theme) {
  const width = 630;
  const height = 360;
  const hdr = sectionHeader(theme, 28, 42, "STATS // ACTIVITY");
  const badge = sampleBadge(theme, 508, 22, data.sample);

  const metrics = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.pullRequests },
    { label: "Issues", value: data.stats.issues },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxBlocks = 11;
  const blockW = 46;
  const blockH = 14;
  const blockGap = 4;
  const baselineY = 294;
  const colPositions = [78, 196, 315, 434, 552];

  const towersMarkup = metrics
    .map((m, colIdx) => {
      const cx = colPositions[colIdx];
      // Log scale so small counts still remain visible
      const blocks =
        m.value <= 0
          ? 1
          : Math.max(2, Math.min(maxBlocks, Math.round(Math.log10(m.value + 1) * 3.8)));

      const blocksXml = [];
      for (let b = 0; b < blocks; b += 1) {
        const y = baselineY - (b + 1) * (blockH + blockGap);
        const shadeIdx =
          m.value === 0
            ? 0
            : Math.min(4, 1 + Math.floor((b / Math.max(1, blocks - 1)) * 3.5));
        const delay = (colIdx * 0.14 + b * 0.055).toFixed(3);
        blocksXml.push(
          `<rect class="drop-b resting-on" style="animation-delay:${delay}s" x="${cx - blockW / 2}" y="${y}" width="${blockW}" height="${blockH}" rx="2.5" fill="${theme.squares[shadeIdx]}"/>`
        );
      }

      const topY = baselineY - blocks * (blockH + blockGap) - 10;
      const numDelay = (colIdx * 0.14 + blocks * 0.055 + 0.05).toFixed(3);

      return `${blocksXml.join("")}
        <text class="t-bold drop-n resting-on" style="animation-delay:${numDelay}s" x="${cx}" y="${topY}" text-anchor="middle" font-size="16" fill="${theme.text}">${m.value}</text>
        <text class="t-reg" x="${cx}" y="324" text-anchor="middle" font-size="12.5" fill="${theme.secondaryText}">${m.label}</text>`;
    })
    .join("");

  const regularText = hdr.text + badge.text + metrics.map((m) => m.label).join(" ");
  const boldText = `STATS // ACTIVITY ${metrics.map((m) => String(m.value)).join(" ")}`;
  const fontCss = await buildEmbeddedFontCss(regularText, boldText);

  const css = `
    .drop-b { transform-box: fill-box; transform-origin: center; animation: dropBlock 12s ease-in-out infinite; }
    .drop-n { animation: fadeNum 12s ease-in-out infinite; }
    @keyframes dropBlock {
      0%, 10% { opacity: 1; transform: translateY(0); }
      14%, 20% { opacity: 0; transform: translateY(-22px); }
      25%, 100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeNum {
      0%, 10% { opacity: 1; }
      14%, 22% { opacity: 0; }
      27%, 100% { opacity: 1; }
    }
  `;

  return cardShell({
    width,
    height,
    title: "GitHub Stats",
    theme,
    css,
    fontCss,
    body: `${hdr.markup}${badge.markup}
      <line x1="28" y1="${baselineY}" x2="${width - 28}" y2="${baselineY}" stroke="${theme.border}" stroke-width="1.2"/>
      ${towersMarkup}`,
  });
}

// 5. LANGUAGES CARD (630 x 360)
export async function renderLanguagesCard(data, theme) {
  const width = 630;
  const height = 360;
  const hdr = sectionHeader(theme, 28, 42, "LANGUAGES // 100%");
  const badge = sampleBadge(theme, 508, 22, data.sample);

  const raw = data.languages.length ? data.languages : [{ name: "None", percent: 100 }];
  const top = raw.slice(0, 4);
  const restPct = raw.slice(4).reduce((s, item) => s + item.percent, 0);
  const items = restPct > 0.5 ? [...top, { name: "Other", percent: restPct }] : top;

  const totalPct = items.reduce((s, item) => s + item.percent, 0) || 100;
  // Allocate exact integer squares summing to 100 via largest remainder
  const quotas = items.map((item, idx) => {
    const exact = (item.percent / totalPct) * 100;
    return {
      idx,
      name: item.name,
      exact,
      count: Math.floor(exact),
      rem: exact - Math.floor(exact),
      color: theme.langPalette[idx % theme.langPalette.length],
    };
  });
  let assigned = quotas.reduce((s, q) => s + q.count, 0);
  const byRem = [...quotas].sort((a, b) => b.rem - a.rem);
  for (let i = 0; assigned < 100 && i < byRem.length; i += 1) {
    byRem[i].count += 1;
    assigned += 1;
  }

  const cells = [];
  for (const q of quotas) {
    for (let k = 0; k < q.count; k += 1) {
      cells.push(q.color);
    }
  }
  while (cells.length < 100) cells.push(theme.squares[0]);

  const gridX = 34;
  const gridY = 86;
  const pitch = 22.5;
  const size = 18.5;

  const gridMarkup = cells
    .slice(0, 100)
    .map((fill, i) => {
      const r = Math.floor(i / 10);
      const c = i % 10;
      const x = gridX + c * pitch;
      const y = gridY + r * pitch;
      const delay = (i * 0.02).toFixed(3);
      return `<rect class="cell resting-on" style="animation-delay:${delay}s" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size}" height="${size}" rx="2.8" fill="${fill}"/>`;
    })
    .join("");

  const legendMarkup = quotas
    .map((q, idx) => {
      const y = 98 + idx * 42;
      const delay = (idx * 0.14).toFixed(2);
      return `<g class="leg resting-on" style="animation-delay:${delay}s">
        <rect x="292" y="${y - 12}" width="14" height="14" rx="2.8" fill="${q.color}"/>
        <text x="316" y="${y - 1}" class="t-bold" font-size="14" fill="${theme.text}">${esc(q.name)}</text>
        <text x="594" y="${y - 1}" text-anchor="end" class="t-reg" font-size="13.5" fill="${theme.secondaryText}">${q.count}%</text>
        <rect x="292" y="${y + 8}" width="302" height="6" rx="2" fill="${theme.squares[0]}"/>
        <rect x="292" y="${y + 8}" width="${Math.max(4, Math.round((q.count / 100) * 302))}" height="6" rx="2" fill="${q.color}"/>
      </g>`;
    })
    .join("");

  const regularText = hdr.text + badge.text + quotas.map((q) => `${q.count}%`).join(" ");
  const boldText = `LANGUAGES // 100% ${quotas.map((q) => q.name).join(" ")}`;
  const fontCss = await buildEmbeddedFontCss(regularText, boldText);

  const css = `
    .cell { transform-box: fill-box; transform-origin: center; animation: cellPop 12s ease-in-out infinite; }
    .leg { animation: legFade 12s ease-in-out infinite; }
    @keyframes cellPop {
      0%, 10% { opacity: 1; transform: scale(1); }
      14%, 20% { opacity: 0; transform: scale(0.35); }
      25%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes legFade {
      0%, 10% { opacity: 1; }
      14%, 21% { opacity: 0.2; }
      27%, 100% { opacity: 1; }
    }
  `;

  return cardShell({
    width,
    height,
    title: "Top Languages",
    theme,
    css,
    fontCss,
    body: `${hdr.markup}${badge.markup}${gridMarkup}${legendMarkup}`,
  });
}

// 6. STREAK CARD (1280 x 288)
export async function renderStreakCard(data, theme) {
  const width = 1280;
  const height = 288;
  const hdr = sectionHeader(theme, 32, 42, "STREAK // FULL YEAR");
  const badge = sampleBadge(theme, 1152, 22, data.sample);

  const weeks = data.calendar.weeks.slice(-53);
  const longest = data.calendar.streaks.longest;
  const current = data.calendar.streaks.current;
  const total = data.calendar.totalContributions;

  const graphX = 32;
  const graphY = 96;
  const pitch = 13.5;
  const size = 10.5;

  const counts = weeks.flat().map((d) => d.count).filter((c) => c > 0);
  const maxC = counts.length ? Math.max(...counts) : 4;

  const levelFor = (c) => {
    if (c <= 0) return 0;
    const ratio = c / maxC;
    if (ratio > 0.72) return 4;
    if (ratio > 0.45) return 3;
    if (ratio > 0.2) return 2;
    return 1;
  };

  // Month labels (ensure at least 3 columns between labels to avoid crowding)
  const monthLabels = [];
  let lastMonth = "";
  let lastLabelCol = -4;
  weeks.forEach((week, wIdx) => {
    const first = week[0];
    if (!first?.date) return;
    const month = new Date(`${first.date}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      timeZone: "UTC",
    });
    if (month !== lastMonth) {
      lastMonth = month;
      if (wIdx - lastLabelCol >= 3) {
        // Skip partial starting month if next month starts immediately at col 1 or 2
        const nextWeekMonth = weeks[wIdx + 1]?.[0]?.date
          ? new Date(`${weeks[wIdx + 1][0].date}T00:00:00Z`).toLocaleDateString("en-US", {
              month: "short",
              timeZone: "UTC",
            })
          : month;
        if (wIdx === 0 && nextWeekMonth !== month) return;
        lastLabelCol = wIdx;
        monthLabels.push(
          `<text x="${(graphX + wIdx * pitch).toFixed(1)}" y="${graphY - 12}" class="t-reg" font-size="10.5" fill="${theme.secondaryText}">${month}</text>`
        );
      }
    }
  });

  // Group normal squares by week column + collect longest streak days in order
  const streakDays = [];
  const weekColsMarkup = weeks
    .map((week, wIdx) => {
      const colDelay = (wIdx * 0.028).toFixed(3);
      const rects = week
        .map((day) => {
          const x = graphX + wIdx * pitch;
          const y = graphY + day.weekday * pitch;
          const lvl = levelFor(day.count);
          const inLongest =
            longest.start && longest.end && day.date >= longest.start && day.date <= longest.end;
          if (inLongest) {
            streakDays.push({ x, y, date: day.date });
          }
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size}" height="${size}" rx="2" fill="${theme.squares[lvl]}"/>`;
        })
        .join("");
      return `<g class="cal-col resting-on" style="animation-delay:${colDelay}s">${rects}</g>`;
    })
    .join("");

  const streakOverlayMarkup = streakDays
    .map((d, idx) => {
      const delay = (1.6 + idx * 0.075).toFixed(3);
      return `<rect class="streak-day resting-on" style="animation-delay:${delay}s" x="${(d.x - 0.8).toFixed(1)}" y="${(d.y - 0.8).toFixed(1)}" width="${(size + 1.6).toFixed(1)}" height="${(size + 1.6).toFixed(1)}" rx="2.4" fill="${theme.squares[4]}" stroke="${theme.highlight}" stroke-width="1.3"/>`;
    })
    .join("");

  const firstDate = data.calendar.days[0]?.date ?? "";
  const lastDate = data.calendar.days[data.calendar.days.length - 1]?.date ?? "";
  const panels = [
    {
      title: "TOTAL CONTRIBUTIONS",
      val: String(total),
      sub: firstDate && lastDate ? `${formatDateShort(firstDate)} – ${formatDateShort(lastDate)}` : "Past year",
    },
    {
      title: "CURRENT STREAK",
      val: `${current.count} ${current.count === 1 ? "day" : "days"}`,
      sub: current.start ? `${formatDateShort(current.start)} – ${formatDateShort(current.end)}` : "No active streak",
    },
    {
      title: "LONGEST STREAK",
      val: `${longest.count} ${longest.count === 1 ? "day" : "days"}`,
      sub: longest.start ? `${formatDateShort(longest.start)} – ${formatDateShort(longest.end)}` : "—",
    },
  ];

  const panelsMarkup = panels
    .map((p, idx) => {
      const y = 70 + idx * 66;
      return `<g>
        <rect x="782" y="${y}" width="466" height="56" rx="8" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1.2"/>
        <text x="800" y="${y + 22}" class="t-bold" font-size="11" letter-spacing="0.8" fill="${theme.secondaryText}">${p.title}</text>
        <text x="800" y="${y + 43}" class="t-reg" font-size="11.5" fill="${theme.secondaryText}">${esc(p.sub)}</text>
        <text x="1230" y="${y + 36}" text-anchor="end" class="t-bold" font-size="22" fill="${idx === 2 ? theme.squares[theme.isDark ? 4 : 3] : theme.text}">${esc(p.val)}</text>
      </g>`;
    })
    .join("");

  const legendX = graphX;
  const legendY = 218;
  const scaleLegend = `<text x="${legendX}" y="${legendY + 10}" class="t-reg" font-size="11" fill="${theme.secondaryText}">Less</text>
    ${theme.squares
      .map(
        (c, i) =>
          `<rect x="${legendX + 36 + i * 15}" y="${legendY}" width="11" height="11" rx="2" fill="${c}"/>`
      )
      .join("")}
    <text x="${legendX + 116}" y="${legendY + 10}" class="t-reg" font-size="11" fill="${theme.secondaryText}">More</text>
    <rect x="${legendX + 178}" y="${legendY}" width="11" height="11" rx="2" fill="${theme.squares[4]}" stroke="${theme.highlight}" stroke-width="1.2"/>
    <text x="${legendX + 196}" y="${legendY + 10}" class="t-reg" font-size="11" fill="${theme.secondaryText}">Longest streak</text>`;

  const regularText =
    hdr.text +
    badge.text +
    "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec Less More Longest streak " +
    panels.map((p) => p.sub).join(" ");
  const boldText =
    "STREAK // FULL YEAR " + panels.map((p) => `${p.title} ${p.val}`).join(" ");
  const fontCss = await buildEmbeddedFontCss(regularText, boldText);

  const css = `
    .cal-col { transform-box: fill-box; transform-origin: center; animation: calBuild 14s ease-in-out infinite; }
    .streak-day { transform-box: fill-box; transform-origin: center; animation: streakLit 14s ease-in-out infinite; }
    @keyframes calBuild {
      0%, 10% { opacity: 1; transform: scale(1); }
      14%, 19% { opacity: 0; transform: scale(0.4); }
      24%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes streakLit {
      0%, 10% { opacity: 1; transform: scale(1); }
      14%, 25% { opacity: 0; transform: scale(0.4); }
      30%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  return cardShell({
    width,
    height,
    title: "Contribution Streak",
    theme,
    css,
    fontCss,
    body: `${hdr.markup}${badge.markup}${monthLabels.join("")}${weekColsMarkup}${streakOverlayMarkup}${scaleLegend}${panelsMarkup}`,
  });
}

// 7A. PROJECTS HEADING CARD (1280 x 68)
export async function renderProjectsHeadingCard(config, theme) {
  const width = 1280;
  const height = 68;
  const hdr = sectionHeader(
    theme,
    32,
    40,
    "PROJECTS // SELECTED REPOSITORIES",
    `${config.projects.length} repositories`
  );
  const squares = [0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<rect class="h-sq resting-on" style="animation-delay:${(i * 0.1).toFixed(2)}s" x="${1040 + i * 16}" y="28" width="11" height="11" rx="2" fill="${theme.squares[i]}"/>`
    )
    .join("");

  const fontCss = await buildEmbeddedFontCss(hdr.text, "PROJECTS // SELECTED REPOSITORIES");
  const css = `
    .h-sq { transform-box: fill-box; transform-origin: center; animation: hPop 10s ease-in-out infinite; }
    @keyframes hPop {
      0%, 10% { opacity: 1; transform: scale(1); }
      15%, 22% { opacity: 0; transform: scale(0.3); }
      28%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  return cardShell({
    width,
    height,
    title: "Projects",
    theme,
    css,
    fontCss,
    body: `${hdr.markup}${squares}`,
  });
}

// 7B. PROJECT CARD (630 x 220)
export async function renderProjectCard(project, index, theme) {
  const width = 630;
  const height = 220;
  const descLines = wrapText(project.description, 58, 2);
  const tags = (project.tags ?? []).slice(0, 3);

  const cornerSquares = [0, 1, 2, 3]
    .map(
      (i) =>
        `<rect class="p-sq resting-on" style="animation-delay:${(index * 0.15 + i * 0.08).toFixed(2)}s" x="${544 + i * 15}" y="26" width="10" height="10" rx="2" fill="${theme.squares[i + 1]}"/>`
    )
    .join("");

  const descMarkup = descLines
    .map(
      (line, i) =>
        `<text x="28" y="${84 + i * 24}" class="t-reg" font-size="14" fill="${theme.secondaryText}">${esc(line)}</text>`
    )
    .join("");

  let tagX = 166;
  const tagsMarkup = tags
    .map((tag) => {
      const w = Math.max(54, tag.length * 8 + 20);
      const markup = `<g>
        <rect x="${tagX}" y="156" width="${w}" height="28" rx="5" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${tagX + w / 2}" y="174" text-anchor="middle" class="t-reg" font-size="12" fill="${theme.text}">${esc(tag)}</text>
      </g>`;
      tagX += w + 10;
      return markup;
    })
    .join("");

  const regularText = `${descLines.join(" ")} ${project.language} ${tags.join(" ")}`;
  const boldText = project.name;
  const fontCss = await buildEmbeddedFontCss(regularText, boldText);
  const css = `
    .p-sq { transform-box: fill-box; transform-origin: center; animation: pPop 11s ease-in-out infinite; }
    .p-body { animation: pFade 11s ease-in-out infinite; }
    @keyframes pPop {
      0%, 10% { opacity: 1; transform: scale(1); }
      15%, 22% { opacity: 0; transform: scale(0.35); }
      28%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes pFade {
      0%, 10% { opacity: 1; }
      15%, 21% { opacity: 0.25; }
      28%, 100% { opacity: 1; }
    }
  `;

  return cardShell({
    width,
    height,
    title: `${project.name} — ${project.language}`,
    theme,
    css,
    fontCss,
    body: `<g class="p-body resting-on">
        <rect x="28" y="26" width="14" height="14" rx="3" fill="${theme.squares[3]}"/>
        <text x="52" y="39" class="t-bold" font-size="18.5" fill="${theme.text}">${esc(project.name)}</text>
        ${cornerSquares}
        ${descMarkup}
        <line x1="28" y1="138" x2="602" y2="138" stroke="${theme.border}" stroke-width="1"/>
        <rect x="28" y="164" width="12" height="12" rx="2.5" fill="${theme.squares[theme.isDark ? 4 : 3]}"/>
        <text x="48" y="175" class="t-reg" font-size="13.5" fill="${theme.text}">${esc(project.language)}</text>
        ${tagsMarkup}
      </g>`,
  });
}

// 8. LINK BUTTON CARD (300 x 84)
export async function renderLinkCard(link, index, theme) {
  const width = 300;
  const height = 84;
  const logo = renderLogoMarkup(link.id || link.label, {
    x: 24,
    y: 26,
    size: 30,
    color: theme.squares[theme.isDark ? 4 : 3],
  });
  const handleFontSize = link.handle.length > 22 ? 10.5 : link.handle.length > 18 ? 11.5 : 12.5;
  const dots = [0, 1, 2]
    .map(
      (i) =>
        `<rect class="l-sq resting-on" style="animation-delay:${(index * 0.14 + i * 0.08).toFixed(2)}s" x="${248 + i * 12}" y="18" width="8" height="8" rx="1.5" fill="${theme.squares[i + 2]}"/>`
    )
    .join("");

  const fontCss = await buildEmbeddedFontCss(link.handle, link.label);
  const css = `
    .l-sq { transform-box: fill-box; transform-origin: center; animation: lPop 10s ease-in-out infinite; }
    @keyframes lPop {
      0%, 10% { opacity: 1; transform: scale(1); }
      15%, 22% { opacity: 0; transform: scale(0.3); }
      28%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  return cardShell({
    width,
    height,
    title: `${link.label}: ${link.handle}`,
    theme,
    css,
    fontCss,
    body: `${logo}${dots}
      <text x="64" y="37" class="t-bold" font-size="16" fill="${theme.text}">${esc(link.label)}</text>
      <text x="64" y="59" class="t-reg" font-size="${handleFontSize}" fill="${theme.secondaryText}">${esc(link.handle)}</text>`,
  });
}

// 9. FOOTER CARD (1280 x 92)
export async function renderFooterCard(theme) {
  const width = 1280;
  const height = 92;
  const cmd = "$ git push origin main";
  const status = "Everything up-to-date";

  const barCount = 34;
  const barStartX = 334;
  const pitch = 18;
  const size = 13;

  const track = Array.from({ length: barCount }, (_, i) => {
    const x = barStartX + i * pitch;
    return `<rect x="${x}" y="39" width="${size}" height="${size}" rx="2.5" fill="${theme.squares[0]}"/>`;
  }).join("");

  const fillBars = Array.from({ length: barCount }, (_, i) => {
    const x = barStartX + i * pitch;
    const shade = i === barCount - 1 ? 4 : i > barCount * 0.65 ? 3 : 2;
    const delay = (i * 0.045).toFixed(3);
    return `<rect class="f-sq resting-on" style="animation-delay:${delay}s" x="${x}" y="39" width="${size}" height="${size}" rx="2.5" fill="${theme.squares[shade]}"/>`;
  }).join("");

  const fontCss = await buildEmbeddedFontCss(cmd, status);
  const css = `
    .f-sq { transform-box: fill-box; transform-origin: center; animation: fFill 11s ease-in-out infinite; }
    .f-done { animation: fDone 11s ease-in-out infinite; }
    @keyframes fFill {
      0%, 10% { opacity: 1; transform: scale(1); }
      14%, 20% { opacity: 0; transform: scale(0.35); }
      25%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes fDone {
      0%, 10% { opacity: 1; }
      14%, 36% { opacity: 0; }
      41%, 100% { opacity: 1; }
    }
  `;

  return cardShell({
    width,
    height,
    title: "git push origin main — Everything up-to-date",
    theme,
    css,
    fontCss,
    body: `<rect x="32" y="40" width="10" height="10" rx="2" fill="${theme.squares[3]}"/>
      <text x="52" y="51" class="t-reg" font-size="15.5" fill="${theme.text}">${cmd}</text>
      ${track}${fillBars}
      <text x="1244" y="51" text-anchor="end" class="t-bold f-done resting-on" font-size="14.5" fill="${theme.squares[theme.isDark ? 4 : 3]}">${status}</text>`,
  });
}

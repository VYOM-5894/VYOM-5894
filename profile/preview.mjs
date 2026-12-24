import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const readmePath = path.join(rootDir, "README.md");
const port = Number(process.env.PORT || 4173);

function buildModeHtml(readmeHtml, mode) {
  // Rewrite <picture> blocks so this preview panel forces light or dark mode cleanly
  return readmeHtml.replace(
    /<picture>[\s\S]*?<img ([^>]*)src="([^"]+)"([^>]*)>[\s\S]*?<\/picture>/g,
    (_, before, src, after) => {
      const themedSrc = src.replace(/-(light|dark)\.svg$/, `-${mode}.svg`);
      return `<img ${before}src="/${themedSrc}"${after}>`;
    }
  );
}

function buildPreviewPage(readmeHtml) {
  const lightHtml = buildModeHtml(readmeHtml, "light");
  const darkHtml = buildModeHtml(readmeHtml, "dark");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>VYOM-5894 Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #101216;
      color: #e6edf3;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 24px;
      background: rgba(16, 18, 22, 0.94);
      border-bottom: 1px solid #30363d;
      backdrop-filter: blur(8px);
    }
    .toolbar h1 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.4px;
    }
    .controls { display: flex; gap: 8px; }
    button {
      cursor: pointer;
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid #30363d;
      background: #21262d;
      color: #e6edf3;
      font-size: 13px;
    }
    button.active {
      background: #e1141a;
      border-color: #ff5a5e;
      color: #fff;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 32px;
      padding: 28px 16px 48px;
      align-items: center;
    }
    .gh-frame {
      width: 100%;
      max-width: 896px; /* GitHub README column width */
      border-radius: 10px;
      padding: 24px;
      border: 1px solid;
    }
    .gh-frame.light {
      background: #ffffff;
      border-color: #d0d7de;
      color: #1f2328;
    }
    .gh-frame.dark {
      background: #0d1117;
      border-color: #30363d;
      color: #e6edf3;
    }
    .frame-label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin: 0 0 14px;
      opacity: 0.75;
    }
    .gh-frame p {
      margin: 0 0 10px;
      line-height: 1;
    }
    .gh-frame p:last-child { margin-bottom: 0; }
    .gh-frame a { text-decoration: none; }
    .gh-frame img { height: auto; vertical-align: middle; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="toolbar">
    <h1>VYOM-5894 / README.md Preview (896px GitHub width)</h1>
    <div class="controls">
      <button id="btn-both" class="active" onclick="setMode('both')">Light + Dark</button>
      <button id="btn-light" onclick="setMode('light')">Light Only</button>
      <button id="btn-dark" onclick="setMode('dark')">Dark Only</button>
    </div>
  </div>
  <main class="stack">
    <section id="panel-light" class="gh-frame light">
      <div class="frame-label">GitHub Light Mode</div>
      ${lightHtml}
    </section>
    <section id="panel-dark" class="gh-frame dark">
      <div class="frame-label">GitHub Dark Mode</div>
      ${darkHtml}
    </section>
  </main>
  <script>
    function setMode(mode) {
      document.getElementById('panel-light').classList.toggle('hidden', mode === 'dark');
      document.getElementById('panel-dark').classList.toggle('hidden', mode === 'light');
      for (const m of ['both', 'light', 'dark']) {
        document.getElementById('btn-' + m).classList.toggle('active', m === mode);
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath === "/" || reqPath === "/index.html") {
      const readme = await fs.readFile(readmePath, "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(buildPreviewPage(readme));
      return;
    }

    if (reqPath.startsWith("/profile/cards/") && reqPath.endsWith(".svg")) {
      const safeName = path.basename(reqPath);
      const svgPath = path.join(__dirname, "cards", safeName);
      const svg = await fs.readFile(svgPath, "utf8");
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8" });
      res.end(svg);
      return;
    }

    res.writeHead(404);
    res.end("Not found");
  } catch (err) {
    res.writeHead(500);
    res.end(err.message);
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Preview server running at http://127.0.0.1:${port}/`);
});

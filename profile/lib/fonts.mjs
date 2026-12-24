import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontsDir = path.resolve(
  __dirname,
  "../../node_modules/@fontsource/jetbrains-mono/files"
);

let regularFontPromise;
let boldFontPromise;

function loadRegularFont() {
  regularFontPromise ??= fs.readFile(
    path.join(fontsDir, "jetbrains-mono-latin-400-normal.woff2")
  );
  return regularFontPromise;
}

function loadBoldFont() {
  boldFontPromise ??= fs.readFile(
    path.join(fontsDir, "jetbrains-mono-latin-700-normal.woff2")
  );
  return boldFontPromise;
}

/**
 * Subset JetBrains Mono to only the unique characters used in a single SVG card
 * and return an embedded base64 @font-face CSS rule string.
 */
export async function buildEmbeddedFontCss(regularText, boldText = "") {
  const cleanRegular = [...new Set((regularText + " ").split(""))].join("");
  const regularBuf = await loadRegularFont();
  const regularSubset = await subsetFont(regularBuf, cleanRegular, {
    targetFormat: "woff2",
  });

  const rules = [
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url('data:font/woff2;base64,${regularSubset.toString("base64")}') format('woff2');}`,
  ];

  if (boldText && boldText.trim().length > 0) {
    const cleanBold = [...new Set((boldText + " ").split(""))].join("");
    const boldBuf = await loadBoldFont();
    const boldSubset = await subsetFont(boldBuf, cleanBold, {
      targetFormat: "woff2",
    });
    rules.push(
      `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url('data:font/woff2;base64,${boldSubset.toString("base64")}') format('woff2');}`
    );
  }

  return rules.join("\n");
}

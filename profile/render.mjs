import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAvatarPhotoDataUri } from "./lib/avatar.mjs";
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from "./lib/cards.mjs";
import { buildSampleData } from "./lib/sample-data.mjs";
import { getTheme } from "./lib/theme.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const cardsDir = path.join(__dirname, "cards");
const readmePath = path.join(rootDir, "README.md");

async function loadGitHubData(username) {
  try {
    const raw = await fs.readFile(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return { ...parsed, sample: Boolean(parsed.sample) };
  } catch (err) {
    if (err.code === "ENOENT") {
      return buildSampleData(username);
    }
    throw err;
  }
}

function validateSvg(name, svg) {
  const trimmed = svg.trim();
  if (!trimmed.startsWith("<svg ") || !trimmed.endsWith("</svg>")) {
    throw new Error(`${name}: invalid SVG root element`);
  }
  if (!trimmed.includes("viewBox=")) {
    throw new Error(`${name}: missing viewBox attribute`);
  }
  if (/<script[\s>]/i.test(trimmed)) {
    throw new Error(`${name}: disallowed <script> tag found`);
  }
  if (!trimmed.includes("data:font/woff2;base64,")) {
    throw new Error(`${name}: missing embedded base64 JetBrains Mono font`);
  }
  if (!trimmed.includes("@keyframes") || !trimmed.includes("prefers-reduced-motion")) {
    throw new Error(`${name}: missing CSS keyframes or prefers-reduced-motion rule`);
  }
  const openG = (trimmed.match(/<g[\s>]/g) ?? []).length;
  const closeG = (trimmed.match(/<\/g>/g) ?? []).length;
  if (openG !== closeG) {
    throw new Error(`${name}: unbalanced <g> tags (${openG} open vs ${closeG} close)`);
  }
  const openText = (trimmed.match(/<text[\s>]/g) ?? []).length;
  const closeText = (trimmed.match(/<\/text>/g) ?? []).length;
  if (openText !== closeText) {
    throw new Error(`${name}: unbalanced <text> tags (${openText} open vs ${closeText} close)`);
  }
}

function pictureBlock({ baseName, alt, width, href = null }) {
  const pic = [
    `<picture>`,
    `<source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg">`,
    `<source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg">`,
    `<img alt="${alt}" src="profile/cards/${baseName}-light.svg" width="${width}">`,
    `</picture>`,
  ].join("");

  if (href) {
    return `<a href="${href}">${pic}</a>`;
  }
  return pic;
}

function buildReadme(config) {
  const projects = config.projects.slice(0, 4);
  const links = config.links.slice(0, 4);

  return [
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "header",
      alt: `${config.shortName} (${config.username}) — ${config.role}`,
      width: "100%",
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "about",
      alt: `About ${config.shortName} — git log timeline`,
      width: "100%",
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "stack",
      alt: `Tech Stack: ${config.stack.join(", ")}`,
      width: "100%",
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "stats",
      alt: `${config.username} GitHub Activity Stats`,
      width: "49%",
    })}`,
    `  ${pictureBlock({
      baseName: "languages",
      alt: `${config.username} Top Languages`,
      width: "49%",
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "streak",
      alt: `${config.username} Full Year Contribution Streak`,
      width: "100%",
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "projects-heading",
      alt: "Selected Projects",
      width: "100%",
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "project-1",
      alt: `${projects[0].name} — ${projects[0].description}`,
      width: "49%",
      href: projects[0].url,
    })}`,
    `  ${pictureBlock({
      baseName: "project-2",
      alt: `${projects[1].name} — ${projects[1].description}`,
      width: "49%",
      href: projects[1].url,
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "project-3",
      alt: `${projects[2].name} — ${projects[2].description}`,
      width: "49%",
      href: projects[2].url,
    })}`,
    `  ${pictureBlock({
      baseName: "project-4",
      alt: `${projects[3].name} — ${projects[3].description}`,
      width: "49%",
      href: projects[3].url,
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    ...links.map(
      (link) =>
        `  ${pictureBlock({
          baseName: `link-${link.id}`,
          alt: `${link.label}: ${link.handle}`,
          width: "23%",
          href: link.url,
        })}`
    ),
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureBlock({
      baseName: "footer",
      alt: "git push origin main — Everything up-to-date",
      width: "100%",
    })}`,
    `</p>`,
    ``,
  ].join("\n");
}

async function main() {
  const config = JSON.parse(await fs.readFile(configPath, "utf8"));
  const data = await loadGitHubData(config.username);
  const avatarPath = path.resolve(rootDir, config.avatar || "profile/avatar.jpg");
  const avatarDataUri = await buildAvatarPhotoDataUri(avatarPath, 440);

  await fs.mkdir(cardsDir, { recursive: true });

  const outputs = [];
  for (const mode of ["light", "dark"]) {
    const theme = getTheme(config, mode);
    outputs.push([`header-${mode}.svg`, await renderHeaderCard(config, theme, avatarDataUri)]);
    outputs.push([`about-${mode}.svg`, await renderAboutCard(config, theme)]);
    outputs.push([`stack-${mode}.svg`, await renderStackCard(config, theme)]);
    outputs.push([`stats-${mode}.svg`, await renderStatsCard(data, theme)]);
    outputs.push([`languages-${mode}.svg`, await renderLanguagesCard(data, theme)]);
    outputs.push([`streak-${mode}.svg`, await renderStreakCard(data, theme)]);
    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeadingCard(config, theme)]);

    for (let i = 0; i < Math.min(4, config.projects.length); i += 1) {
      outputs.push([
        `project-${i + 1}-${mode}.svg`,
        await renderProjectCard(config.projects[i], i, theme),
      ]);
    }
    for (let i = 0; i < Math.min(4, config.links.length); i += 1) {
      outputs.push([
        `link-${config.links[i].id}-${mode}.svg`,
        await renderLinkCard(config.links[i], i, theme),
      ]);
    }
    outputs.push([`footer-${mode}.svg`, await renderFooterCard(theme)]);
  }

  for (const [filename, svg] of outputs) {
    validateSvg(filename, svg);
    await fs.writeFile(path.join(cardsDir, filename), svg, "utf8");
  }

  const readme = buildReadme(config);
  await fs.writeFile(readmePath, readme, "utf8");

  console.log(
    `Rendered and validated ${outputs.length} SVG cards (${data.sample ? "sample data" : "live GitHub data"}) and updated README.md.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

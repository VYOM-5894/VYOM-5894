import * as simpleIcons from "simple-icons";

const SIMPLE_ICON_MAP = {
  python: "siPython",
  typescript: "siTypescript",
  javascript: "siJavascript",
  react: "siReact",
  "next.js": "siNextdotjs",
  nextjs: "siNextdotjs",
  "node.js": "siNodedotjs",
  nodejs: "siNodedotjs",
  fastapi: "siFastapi",
  pytorch: "siPytorch",
  onnx: "siOnnx",
  streamlit: "siStreamlit",
  docker: "siDocker",
  "tailwind css": "siTailwindcss",
  tailwindcss: "siTailwindcss",
  sqlite: "siSqlite",
  git: "siGit",
  instagram: "siInstagram",
  github: "siGithub",
  email: "siGmail",
  gmail: "siGmail",
  html: "siHtml5",
  css: "siCss",
  postgresql: "siPostgresql",
  postgres: "siPostgresql",
  redis: "siRedis",
  linux: "siLinux",
  vercel: "siVercel",
  go: "siGo",
  rust: "siRust",
};

// Simple crisp line icons (24x24 viewBox) for logos not present in simple-icons
const LINE_ICON_MARKUP = {
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="COLOR" stroke-width="1.9"/><line x1="7.5" y1="10.5" x2="7.5" y2="16.5" stroke="COLOR" stroke-width="1.9" stroke-linecap="square"/><rect x="6.55" y="6.6" width="1.9" height="1.9" fill="COLOR"/><path d="M11.5 16.5V10.5M11.5 12.6C11.5 11.1 12.7 10.3 14.1 10.3C15.6 10.3 16.5 11.2 16.5 12.9V16.5" fill="none" stroke="COLOR" stroke-width="1.9" stroke-linecap="square"/>`,
  langgraph: `<rect x="3" y="4" width="6" height="6" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="15" y="4" width="6" height="6" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="9" y="15" width="6" height="6" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><path d="M9 7H15M6 10V13.5L9 17.5M18 10V13.5L15 17.5" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="square"/>`,
  faiss: `<rect x="3.5" y="3.5" width="7" height="7" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="14.5" y="14.5" width="5" height="5" fill="COLOR"/><path d="M10.5 7H13.5M7 10.5V13.5" stroke="COLOR" stroke-width="1.8"/>`,
  fallback: `<rect x="4" y="4" width="7" height="7" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="13" y="4" width="7" height="7" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="4" y="13" width="7" height="7" rx="1" fill="none" stroke="COLOR" stroke-width="1.8"/><rect x="13" y="13" width="7" height="7" rx="1" fill="COLOR"/>`,
};

export function renderLogoMarkup(name, { x, y, size, color }) {
  const key = name.trim().toLowerCase();
  const exportName = SIMPLE_ICON_MAP[key];
  const icon = exportName ? simpleIcons[exportName] : null;

  if (icon?.path) {
    const scale = size / 24;
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }

  const lineTemplate = LINE_ICON_MARKUP[key] ?? LINE_ICON_MARKUP.fallback;
  const scale = size / 24;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${lineTemplate.replaceAll("COLOR", color)}</g>`;
}

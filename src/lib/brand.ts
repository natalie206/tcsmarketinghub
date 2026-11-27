import type { BrandKit, FontRef } from "./types";

export const SYSTEM_FONTS = ["Georgia", "Helvetica", "Arial", "Times New Roman", "system-ui"];

/** Curated Google Fonts that suit editorial travel sites. */
export const GOOGLE_FONTS = [
  "Playfair Display",
  "Cormorant Garamond",
  "DM Serif Display",
  "Fraunces",
  "Libre Baskerville",
  "Bodoni Moda",
  "Inter",
  "DM Sans",
  "Manrope",
  "Work Sans",
  "Jost",
  "Montserrat",
  "Lora",
  "Karla",
];

const RADIUS = { sharp: "0px", soft: "10px", round: "24px" } as const;

function fontStack(f: FontRef, fallback: "serif" | "sans-serif") {
  return `"${f.family}", ${fallback}`;
}

export function googleFontsHref(brand: BrandKit): string | null {
  const families = [brand.headingFont, brand.bodyFont]
    .filter((f) => f.source === "google")
    .map((f) => `family=${encodeURIComponent(f.family).replace(/%20/g, "+")}:ital,wght@0,400;0,600;0,700;1,400`);
  if (!families.length) return null;
  return `https://fonts.googleapis.com/css2?${Array.from(new Set(families)).join("&")}&display=swap`;
}

/** @font-face rules for uploaded fonts plus the CSS variables every site component reads. */
export function brandCss(brand: BrandKit, scope = ".brand-scope"): string {
  const faces = brand.customFonts
    .map(
      (f) =>
        `@font-face{font-family:"${f.family}";src:url("${f.url}") format("${f.format}");font-weight:${f.weight};font-style:${f.style};font-display:swap;}`,
    )
    .join("\n");
  const c = brand.colors;
  return `${faces}
${scope}{
  --b-primary:${c.primary};
  --b-secondary:${c.secondary};
  --b-accent:${c.accent};
  --b-bg:${c.background};
  --b-surface:${c.surface};
  --b-text:${c.text};
  --b-muted:${c.muted};
  --b-radius:${RADIUS[brand.radius]};
  --b-heading:${fontStack(brand.headingFont, "serif")};
  --b-body:${fontStack(brand.bodyFont, "sans-serif")};
  background:var(--b-bg);color:var(--b-text);font-family:var(--b-body);
}`;
}

/** Readable text color on top of a hex background. */
export function contrastOn(hex: string): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return "#111111";
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.6 ? "#111111" : "#ffffff";
}

export const DEFAULT_BRAND: BrandKit = {
  name: "Default",
  colors: {
    primary: "#1f3a34",
    secondary: "#c9a227",
    accent: "#d9643a",
    background: "#fbf8f3",
    surface: "#f1ebe1",
    text: "#1d1d1b",
    muted: "#6b665e",
  },
  headingFont: { family: "Playfair Display", source: "google" },
  bodyFont: { family: "DM Sans", source: "google" },
  customFonts: [],
  radius: "soft",
  voice: {
    tone: "Warm, curious, practical",
    description: "Writes like a well-travelled friend: sensory detail first, then the useful stuff.",
    dos: "Use specific places and details. Keep sentences short. Speak directly to the reader.",
    donts: "No clichés like 'hidden gem' or 'wanderlust'. Never invent experiences or statistics.",
  },
};

import type { Data } from "@puckeditor/core";
import { DEFAULT_BRAND } from "@/lib/brand";
import type { BrandKit, ContentLibrary } from "@/lib/types";
import { uid } from "@/lib/utils";
import { buildConfig, type SiteComponents } from "./components";

// Used to fill every section with its full default props, so the editor panel and the live site agree.
const DEFAULTS = buildConfig("studio").components;

type Section = { [K in keyof SiteComponents]: { type: K; props: Partial<SiteComponents[K]> } }[keyof SiteComponents];

export function page(title: string, description: string, sections: Section[]): Data {
  return {
    root: { props: { title, description } as Record<string, string> },
    content: sections.map((s) => ({
      type: s.type,
      props: { ...(DEFAULTS[s.type]?.defaultProps ?? {}), ...s.props, id: `${s.type}-${uid()}` },
    })) as Data["content"],
  };
}

export interface TemplatePage {
  title: string;
  slug: string;
  data: () => Data;
}

export interface SiteTemplate {
  id: string;
  name: string;
  tagline: string;
  bestFor: string;
  price: "included" | number;
  thumbnail: string;
  /** The template's own brand kit. Users keep it or swap in their own on install. */
  brand: BrandKit;
  pages: TemplatePage[];
}

const nav = (siteName: string) => ({ type: "Navigation" as const, props: { siteName } });
const footer = { type: "Footer" as const, props: {} };

const standardPages = (siteName: string): TemplatePage[] => [
  {
    title: "Destinations",
    slug: "destinations",
    data: () =>
      page("Destinations", "Every place I've written about.", [
        nav(siteName),
        { type: "TextBlock", props: { eyebrow: "The map", heading: "Destinations", body: "Guides, itineraries and notes, organised by place.", align: "center" } },
        { type: "DestinationGrid", props: { eyebrow: "", heading: "All destinations", show: "all", limit: 24, columns: "3" } },
        footer,
      ]),
  },
  {
    title: "Journal",
    slug: "journal",
    data: () =>
      page("Journal", "Stories and guides.", [
        nav(siteName),
        { type: "FeaturedArticles", props: { eyebrow: "Journal", heading: "All stories", limit: 12, background: "plain" } },
        footer,
      ]),
  },
  {
    title: "Work with me",
    slug: "work-with-me",
    data: () =>
      page("Work with me", "Partnerships and media kit.", [
        nav(siteName),
        { type: "MediaKit", props: {} },
        { type: "TextBlock", props: { eyebrow: "Services", heading: "How we can work together", body: "Sponsored stories\nDestination campaigns\nPhotography licensing\nHosted group trips" } },
        footer,
      ]),
  },
];

export const TEMPLATES: SiteTemplate[] = [
  {
    id: "coastal-editorial",
    name: "Coastal Editorial",
    tagline: "Magazine-style storytelling with big photography.",
    bestFor: "Writers and photographers with long-form guides",
    price: "included",
    thumbnail: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&q=70",
    brand: { ...DEFAULT_BRAND, name: "Coastal Editorial" },
    pages: [
      {
        title: "Home",
        slug: "",
        data: () =>
          page("Home", "Travel stories and guides.", [
            nav("Coastal Editorial"),
            { type: "Hero", props: { layout: "split" } },
            { type: "DestinationGrid", props: {} },
            { type: "FeaturedArticles", props: {} },
            { type: "About", props: {} },
            { type: "AffiliatePicks", props: {} },
            { type: "Newsletter", props: {} },
            footer,
          ]),
      },
      ...standardPages("Coastal Editorial"),
    ],
  },
  {
    id: "golden-hour",
    name: "Golden Hour",
    tagline: "Full-bleed imagery, bold type and a warm palette.",
    bestFor: "Visual creators coming from Instagram and TikTok",
    price: 149,
    thumbnail: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&q=70",
    brand: {
      ...DEFAULT_BRAND,
      name: "Golden Hour",
      colors: { primary: "#2b1d14", secondary: "#e7b35a", accent: "#c4532d", background: "#fffaf2", surface: "#f6e9d6", text: "#22170f", muted: "#7a6552" },
      headingFont: { family: "DM Serif Display", source: "google" },
      bodyFont: { family: "Manrope", source: "google" },
      radius: "round",
    },
    pages: [
      {
        title: "Home",
        slug: "",
        data: () =>
          page("Home", "Travel, slowly.", [
            nav("Golden Hour"),
            { type: "Hero", props: { layout: "full", headline: "Chasing light in places worth slowing down for" } },
            { type: "Gallery", props: {} },
            { type: "DestinationGrid", props: { columns: "3", limit: 3 } },
            { type: "About", props: { layout: "image-right" } },
            { type: "FeaturedArticles", props: {} },
            { type: "Newsletter", props: {} },
            footer,
          ]),
      },
      ...standardPages("Golden Hour"),
    ],
  },
  {
    id: "field-notes",
    name: "Field Notes",
    tagline: "Clean, minimal and built around useful guides.",
    bestFor: "Bloggers who earn from SEO and affiliate links",
    price: 99,
    thumbnail: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=900&q=70",
    brand: {
      ...DEFAULT_BRAND,
      name: "Field Notes",
      colors: { primary: "#1e2a3a", secondary: "#8fb3c9", accent: "#2f7d6d", background: "#ffffff", surface: "#f2f5f7", text: "#141b24", muted: "#5b6875" },
      headingFont: { family: "Fraunces", source: "google" },
      bodyFont: { family: "Inter", source: "google" },
      radius: "sharp",
    },
    pages: [
      {
        title: "Home",
        slug: "",
        data: () =>
          page("Home", "Practical travel guides.", [
            nav("Field Notes"),
            { type: "Hero", props: { layout: "centered", eyebrow: "Practical travel guides", headline: "Plan better trips with guides that respect your time" } },
            { type: "FeaturedArticles", props: { background: "plain", limit: 6 } },
            { type: "AffiliatePicks", props: {} },
            { type: "DestinationGrid", props: { show: "all" } },
            { type: "Newsletter", props: {} },
            footer,
          ]),
      },
      ...standardPages("Field Notes"),
    ],
  },
];

/** "Start from scratch": a navigation, a blank canvas and a footer. */
export const BLANK_PAGES = (siteName: string): TemplatePage[] => [
  { title: "Home", slug: "", data: () => page("Home", "", [nav(siteName), { type: "TextBlock", props: { heading: "Start building", body: "Drag sections in from the left." } }, footer]) },
];

/** Starter content so a new site doesn't look empty. Clearly sample data; users replace it. */
export function sampleContent(): ContentLibrary {
  const t = new Date().toISOString();
  const lisbon = uid("dst_"),
    kyoto = uid("dst_"),
    oaxaca = uid("dst_"),
    dolomites = uid("dst_");
  return {
    destinations: [
      { id: lisbon, name: "Lisbon", country: "Portugal", region: "Europe", summary: "Tiled streets, long lunches and Atlantic light.", bestTime: "April–June, September–October", imageUrl: "https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=900&q=70", featured: true, updatedAt: t },
      { id: kyoto, name: "Kyoto", country: "Japan", region: "Asia", summary: "Temples at dawn and quiet back streets.", bestTime: "Late March–April, November", imageUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=900&q=70", featured: true, updatedAt: t },
      { id: oaxaca, name: "Oaxaca", country: "Mexico", region: "Americas", summary: "Markets, mezcal and the best food city I know.", bestTime: "October–March", imageUrl: "https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?w=900&q=70", featured: true, updatedAt: t },
      { id: dolomites, name: "Dolomites", country: "Italy", region: "Europe", summary: "Hut-to-hut hiking under limestone peaks.", bestTime: "Late June–September", imageUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&q=70", featured: true, updatedAt: t },
    ],
    articles: [
      { id: uid("art_"), title: "Sample: 3 slow days in Lisbon", excerpt: "Replace this sample with your own guide.", body: "", category: "Itineraries", destinationId: lisbon, imageUrl: "https://images.unsplash.com/photo-1585208798174-6cedd86e019a?w=900&q=70", status: "published", disclosure: "", publishDate: t, updatedAt: t },
      { id: uid("art_"), title: "Sample: what I pack for a month away", excerpt: "Replace this sample with your own packing list.", body: "", category: "Packing", imageUrl: "https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=900&q=70", status: "published", disclosure: "This post contains affiliate links.", publishDate: t, updatedAt: t },
      { id: uid("art_"), title: "Sample: eating my way through Oaxaca", excerpt: "Replace this sample with your own story.", body: "", category: "Food", destinationId: oaxaca, imageUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&q=70", status: "published", disclosure: "", publishDate: t, updatedAt: t },
    ],
    affiliates: [
      { id: uid("aff_"), title: "Carry-on backpack", merchant: "Sample brand", url: "https://example.com", imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=70", category: "Gear", blurb: "Replace with a product you genuinely use." },
      { id: uid("aff_"), title: "Travel camera", merchant: "Sample brand", url: "https://example.com", imageUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=70", category: "Gear", blurb: "Replace with a product you genuinely use." },
    ],
    social: [],
  };
}

export function emptyContent(): ContentLibrary {
  return { destinations: [], articles: [], affiliates: [], social: [] };
}

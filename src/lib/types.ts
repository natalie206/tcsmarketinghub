import type { Data } from "@puckeditor/core";

/** Roles from the scope doc. Studio designers build; owners manage everything; editors edit content. */
export type Role = "studio" | "owner" | "editor";

export type FontSource = "system" | "google" | "custom";

export interface FontRef {
  family: string;
  source: FontSource;
}

export interface CustomFont {
  id: string;
  family: string;
  /** Base64 data URL in demo mode; a storage URL once Supabase Storage is connected. */
  url: string;
  format: "woff2" | "woff" | "truetype" | "opentype";
  weight: string;
  style: "normal" | "italic";
}

export interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
}

export interface BrandVoice {
  tone: string;
  description: string;
  dos: string;
  donts: string;
}

export interface BrandKit {
  name: string;
  colors: BrandColors;
  headingFont: FontRef;
  bodyFont: FontRef;
  customFonts: CustomFont[];
  logoUrl?: string;
  radius: "sharp" | "soft" | "round";
  voice: BrandVoice;
}

export interface SitePage {
  id: string;
  title: string;
  slug: string; // "" = home
  draft: Data;
  updatedAt: string;
}

/** An immutable snapshot of the whole site. Publishing creates one; rollback re-points the site at an older one. */
export interface Release {
  id: string;
  createdAt: string;
  createdBy: string;
  note: string;
  brand: BrandKit;
  pages: { slug: string; title: string; data: Data }[];
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  region: string;
  summary: string;
  bestTime: string;
  imageUrl: string;
  featured: boolean;
  updatedAt: string;
}

export type ContentStatus = "idea" | "draft" | "ready" | "published";

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  destinationId?: string;
  imageUrl: string;
  status: ContentStatus;
  disclosure: string;
  publishDate?: string;
  updatedAt: string;
}

export interface AffiliatePick {
  id: string;
  title: string;
  merchant: string;
  url: string;
  imageUrl: string;
  category: string;
  blurb: string;
  destinationId?: string;
}

export type SocialChannel = "instagram" | "tiktok" | "pinterest" | "youtube" | "newsletter";

export interface SocialPost {
  id: string;
  channel: SocialChannel;
  caption: string;
  date?: string;
  status: ContentStatus;
  linkedArticleId?: string;
  updatedAt: string;
}

export interface ContentLibrary {
  destinations: Destination[];
  articles: Article[];
  affiliates: AffiliatePick[];
  social: SocialPost[];
}

export type SiteOrigin = "custom" | "template" | "blank";

export interface Workspace {
  id: string;
  name: string;
  /** Platform subdomain, e.g. "wanderco" → wanderco.yourplatform.com */
  subdomain: string;
  customDomain?: string;
  origin: SiteOrigin;
  templateId?: string;
  members: Member[];
  brand: BrandKit;
  pages: SitePage[];
  releases: Release[];
  liveReleaseId?: string;
  content: ContentLibrary;
  createdAt: string;
}

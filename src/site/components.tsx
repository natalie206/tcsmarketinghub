import type { ComponentConfig, Config, CustomField, DefaultComponentProps, Fields } from "@puckeditor/core";
import type { ReactNode } from "react";
import { brandCss, contrastOn, googleFontsHref } from "@/lib/brand";
import type { BrandKit, ContentLibrary, Role } from "@/lib/types";
import { readFileAsDataUrl } from "@/lib/utils";

/** Passed to every section via Puck metadata, so sections can read the brand kit and Content Studio. */
export interface SiteMeta {
  brand: BrandKit;
  content: ContentLibrary;
  mode: "edit" | "live";
  role: Role;
  /** Base path used to build internal links, e.g. "/s/wanderco". */
  basePath: string;
}

/* ---------- Fields ---------- */

const imageField = (label: string): CustomField<string> => ({
  type: "custom",
  label,
  render: ({ value, onChange, readOnly }) => (
    <div style={{ display: "grid", gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
      {value ? (
        <img src={value} alt="" style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 6 }} />
      ) : null}
      <input
        type="text"
        placeholder="Paste an image URL"
        value={value?.startsWith("data:") ? "(uploaded image)" : value || ""}
        readOnly={readOnly}
        onChange={(e) => onChange(e.target.value)}
        style={{ padding: "8px 10px", border: "1px solid #ddd", borderRadius: 6, fontSize: 13 }}
      />
      {!readOnly && (
        <label style={{ fontSize: 12, color: "#555", cursor: "pointer" }}>
          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 1_500_000) {
                alert("In demo mode, images must be under 1.5 MB. Media uploads go to cloud storage once Supabase is connected.");
                return;
              }
              onChange(await readFileAsDataUrl(file));
            }}
          />
          <u>Upload from computer</u>
        </label>
      )}
    </div>
  ),
});

const linkList = (label: string) =>
  ({
    type: "array",
    label,
    arrayFields: { label: { type: "text", label: "Label" }, href: { type: "text", label: "Link" } },
    getItemSummary: (item: { label?: string }) => item.label || "Link",
    defaultItemProps: { label: "New link", href: "/" },
  }) as const;

const lockField = {
  type: "radio",
  label: "Design lock (studio only)",
  options: [
    { label: "Unlocked", value: "no" },
    { label: "Locked", value: "yes" },
  ],
} as const;

/* ---------- Helpers ---------- */

function meta(puck: { metadata?: unknown } | undefined): SiteMeta {
  return (puck?.metadata || {}) as SiteMeta;
}

function href(m: SiteMeta, link: string) {
  if (!link) return "#";
  if (/^(https?:|mailto:|#)/.test(link)) return link;
  const clean = link.replace(/^\/+/, "");
  return `${m.basePath || ""}/${clean}`.replace(/\/+$/, "") || "/";
}

function Empty({ m, children }: { m: SiteMeta; children: ReactNode }) {
  // Visitors never see empty-state hints; only people editing the site do.
  if (m.mode !== "edit") return null;
  return <div className="tcs-empty">{children}</div>;
}

/* ---------- Section props ---------- */

type Lockable = { locked?: "yes" | "no" };
type Link = { label: string; href: string };

export type NavigationProps = Lockable & { siteName: string; showLogo: "yes" | "no"; links: Link[]; ctaLabel: string; ctaHref: string };
export type HeroProps = Lockable & {
  layout: "split" | "full" | "centered";
  eyebrow: string;
  headline: string;
  subheadline: string;
  imageUrl: string;
  imageAlt: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
};
export type DestinationGridProps = Lockable & { eyebrow: string; heading: string; intro: string; show: "featured" | "all"; limit: number; columns: "3" | "4" };
export type FeaturedArticlesProps = Lockable & { eyebrow: string; heading: string; category: string; limit: number; background: "plain" | "surface" };
export type AboutProps = Lockable & { layout: "image-left" | "image-right"; eyebrow: string; heading: string; body: string; imageUrl: string; imageAlt: string; signature: string };
export type TextBlockProps = Lockable & { eyebrow: string; heading: string; body: string; align: "left" | "center"; background: "plain" | "surface" };
export type GalleryProps = Lockable & { heading: string; images: { url: string; caption: string; alt: string }[] };
export type AffiliatePicksProps = Lockable & { eyebrow: string; heading: string; category: string; disclosure: string; limit: number };
export type MediaKitProps = Lockable & { eyebrow: string; heading: string; intro: string; stats: { value: string; label: string }[]; partners: string; ctaLabel: string; ctaHref: string };
export type NewsletterProps = Lockable & { heading: string; body: string; buttonLabel: string; formAction: string; finePrint: string; background: "plain" | "surface" };
export type FooterProps = Lockable & { tagline: string; links: Link[]; social: Link[]; legal: string };

export type SiteComponents = {
  Navigation: NavigationProps;
  Hero: HeroProps;
  DestinationGrid: DestinationGridProps;
  FeaturedArticles: FeaturedArticlesProps;
  About: AboutProps;
  TextBlock: TextBlockProps;
  Gallery: GalleryProps;
  AffiliatePicks: AffiliatePicksProps;
  MediaKit: MediaKitProps;
  Newsletter: NewsletterProps;
  Footer: FooterProps;
};

type RootProps = { title: string; description: string };

/** The concrete Puck config type for one of our sections. */
type SectionConfig<K extends keyof SiteComponents> = Config<SiteComponents, RootProps>["components"][K];

/**
 * Which props the AI assistant may rewrite for each section. Only plain text, never layout,
 * links or images, so an AI edit can't break the design.
 */
export const AI_EDITABLE: Record<keyof SiteComponents, string[]> = {
  Navigation: ["siteName", "ctaLabel"],
  Hero: ["eyebrow", "headline", "subheadline", "ctaLabel", "secondaryLabel", "imageAlt"],
  DestinationGrid: ["eyebrow", "heading", "intro"],
  FeaturedArticles: ["eyebrow", "heading"],
  About: ["eyebrow", "heading", "body", "signature", "imageAlt"],
  TextBlock: ["eyebrow", "heading", "body"],
  Gallery: ["heading"],
  AffiliatePicks: ["eyebrow", "heading", "disclosure"],
  MediaKit: ["eyebrow", "heading", "intro", "ctaLabel"],
  Newsletter: ["heading", "body", "buttonLabel", "finePrint"],
  Footer: ["tagline", "legal"],
};

/** Fields that change the design rather than the words; hidden from clients on locked sections. */
const DESIGN_FIELDS = ["layout", "columns", "background", "show", "showLogo"];

/* ---------- Config ---------- */

export function buildConfig(role: Role): Config<SiteComponents, RootProps> {
  const isStudio = role === "studio";

  /** Adds the studio-only lock field and enforces locks for everyone else. */
  function lockable<K extends keyof SiteComponents>(c: SectionConfig<K>): SectionConfig<K> {
    // Puck's generics can't follow a generic K here, so the wrapper works on a loose shape internally.
    const cfg = c as unknown as ComponentConfig<Lockable & DefaultComponentProps>;
    const fields = { ...(cfg.fields || {}) } as Record<string, unknown>;
    if (isStudio) fields.locked = lockField;
    const wrapped: ComponentConfig<Lockable & DefaultComponentProps> = {
      ...cfg,
      fields: fields as Fields<Lockable & DefaultComponentProps>,
      defaultProps: { ...(cfg.defaultProps || {}), locked: "no" },
      resolvePermissions: (data) =>
        !isStudio && data.props.locked === "yes" ? { drag: false, delete: false, duplicate: false, insert: true, edit: true } : {},
      resolveFields: (data, { fields: current }) => {
        if (isStudio || data.props.locked !== "yes") return current;
        const out = { ...current } as Record<string, unknown>;
        for (const key of DESIGN_FIELDS) delete out[key];
        return out as Fields<Lockable & DefaultComponentProps>;
      },
    };
    return wrapped as unknown as SectionConfig<K>;
  }

  return {
    categories: {
      structure: { title: "Structure", components: ["Navigation", "Footer"] },
      story: { title: "Story", components: ["Hero", "About", "TextBlock", "Gallery"] },
      travel: { title: "Travel content", components: ["DestinationGrid", "FeaturedArticles", "AffiliatePicks"] },
      grow: { title: "Grow & monetize", components: ["MediaKit", "Newsletter"] },
    },
    root: {
      fields: {
        title: { type: "text", label: "Page title (SEO)" },
        description: { type: "textarea", label: "Page description (SEO)" },
      },
      defaultProps: { title: "", description: "" },
      render: ({ children, puck }) => <BrandProvider m={meta(puck)}>{children}</BrandProvider>,
    },
    components: {
      Navigation: lockable<"Navigation">({
        label: "Navigation",
        fields: {
          siteName: { type: "text", label: "Site name" },
          showLogo: { type: "radio", label: "Use logo from brand kit", options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }] },
          links: linkList("Menu links"),
          ctaLabel: { type: "text", label: "Button label" },
          ctaHref: { type: "text", label: "Button link" },
        },
        defaultProps: {
          siteName: "Your Name",
          showLogo: "yes",
          links: [
            { label: "Destinations", href: "destinations" },
            { label: "Journal", href: "journal" },
            { label: "Work with me", href: "work-with-me" },
          ],
          ctaLabel: "Newsletter",
          ctaHref: "#newsletter",
        },
        render: ({ siteName, showLogo, links, ctaLabel, ctaHref, puck }) => {
          const m = meta(puck);
          return (
            <header className="tcs-nav">
              <div className="tcs-wrap tcs-nav__inner">
                <a className="tcs-nav__brand" href={href(m, "")}>
                  {showLogo === "yes" && m.brand?.logoUrl ? <img src={m.brand.logoUrl} alt={siteName} /> : siteName}
                </a>
                <nav aria-label="Main">
                  <ul className="tcs-nav__links">
                    {(links || []).map((l, i) => (
                      <li key={i}>
                        <a href={href(m, l.href)}>{l.label}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
                {ctaLabel ? (
                  <a className="tcs-btn" href={href(m, ctaHref)} style={{ padding: "10px 18px", fontSize: 14 }}>
                    {ctaLabel}
                  </a>
                ) : null}
              </div>
            </header>
          );
        },
      }),

      Hero: lockable<"Hero">({
        label: "Hero",
        fields: {
          layout: {
            type: "select",
            label: "Layout",
            options: [
              { label: "Split (text + photo)", value: "split" },
              { label: "Full-bleed photo", value: "full" },
              { label: "Centered text", value: "centered" },
            ],
          },
          eyebrow: { type: "text", label: "Eyebrow" },
          headline: { type: "textarea", label: "Headline" },
          subheadline: { type: "textarea", label: "Supporting text" },
          imageUrl: imageField("Photo"),
          imageAlt: { type: "text", label: "Photo description (alt text)" },
          ctaLabel: { type: "text", label: "Main button" },
          ctaHref: { type: "text", label: "Main button link" },
          secondaryLabel: { type: "text", label: "Second button" },
          secondaryHref: { type: "text", label: "Second button link" },
        },
        defaultProps: {
          layout: "split",
          eyebrow: "Slow travel, well told",
          headline: "Stories and guides for travelling with intention",
          subheadline: "Field-tested itineraries, honest recommendations and the places I keep going back to.",
          imageUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1400&q=80",
          imageAlt: "Winding coastal road at sunset",
          ctaLabel: "Explore destinations",
          ctaHref: "destinations",
          secondaryLabel: "About me",
          secondaryHref: "about",
        },
        render: (p) => {
          const m = meta(p.puck);
          const actions = (
            <div className="tcs-hero__actions">
              {p.ctaLabel ? <a className="tcs-btn" href={href(m, p.ctaHref)}>{p.ctaLabel}</a> : null}
              {p.secondaryLabel ? <a className="tcs-btn tcs-btn--ghost" href={href(m, p.secondaryHref)}>{p.secondaryLabel}</a> : null}
            </div>
          );
          if (p.layout === "full")
            return (
              <section className="tcs-hero tcs-hero--full">
                {p.imageUrl ? <img className="tcs-hero__bg" src={p.imageUrl} alt={p.imageAlt} /> : null}
                <div className="tcs-wrap">
                  {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                  <h1 className="tcs-h1" style={{ maxWidth: 880 }}>{p.headline}</h1>
                  {p.subheadline ? <p className="tcs-lead">{p.subheadline}</p> : null}
                  {actions}
                </div>
              </section>
            );
          if (p.layout === "centered")
            return (
              <section className="tcs-hero tcs-hero--centered">
                <div className="tcs-wrap">
                  {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                  <h1 className="tcs-h1" style={{ maxWidth: 900, margin: "0 auto" }}>{p.headline}</h1>
                  {p.subheadline ? <p className="tcs-lead">{p.subheadline}</p> : null}
                  {actions}
                </div>
              </section>
            );
          return (
            <section className="tcs-hero tcs-hero--split">
              <div className="tcs-wrap tcs-hero__grid">
                <div>
                  {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                  <h1 className="tcs-h1">{p.headline}</h1>
                  {p.subheadline ? <p className="tcs-lead">{p.subheadline}</p> : null}
                  {actions}
                </div>
                {p.imageUrl ? <img className="tcs-hero__img" src={p.imageUrl} alt={p.imageAlt} /> : null}
              </div>
            </section>
          );
        },
      }),

      DestinationGrid: lockable<"DestinationGrid">({
        label: "Destination grid",
        fields: {
          eyebrow: { type: "text", label: "Eyebrow" },
          heading: { type: "text", label: "Heading" },
          intro: { type: "textarea", label: "Intro" },
          show: { type: "radio", label: "Show", options: [{ label: "Featured only", value: "featured" }, { label: "All", value: "all" }] },
          limit: { type: "number", label: "How many", min: 1, max: 24 },
          columns: { type: "radio", label: "Columns", options: [{ label: "3", value: "3" }, { label: "4", value: "4" }] },
        },
        defaultProps: { eyebrow: "Where to next", heading: "Destinations", intro: "", show: "featured", limit: 4, columns: "4" },
        render: (p) => {
          const m = meta(p.puck);
          const all = m.content?.destinations || [];
          const list = (p.show === "featured" ? all.filter((d) => d.featured) : all).slice(0, p.limit || 4);
          return (
            <section className="tcs-section">
              <div className="tcs-wrap">
                <div className="tcs-head">
                  <div>
                    {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                    <h2 className="tcs-h2">{p.heading}</h2>
                    {p.intro ? <p className="tcs-lead">{p.intro}</p> : null}
                  </div>
                </div>
                {list.length ? (
                  <div className={`tcs-grid tcs-grid--${p.columns}`}>
                    {list.map((d) => (
                      <a key={d.id} className="tcs-dest" href={href(m, `destinations#${d.id}`)}>
                        {d.imageUrl ? <img src={d.imageUrl} alt={`${d.name}, ${d.country}`} /> : null}
                        <div className="tcs-dest__label">
                          <small>{d.country}</small>
                          <span>{d.name}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <Empty m={m}>
                    No {p.show === "featured" ? "featured " : ""}destinations yet. Add them in <strong>Content Studio → Destinations</strong> and they
                    appear here automatically.
                  </Empty>
                )}
              </div>
            </section>
          );
        },
      }),

      FeaturedArticles: lockable<"FeaturedArticles">({
        label: "Featured articles",
        fields: {
          eyebrow: { type: "text", label: "Eyebrow" },
          heading: { type: "text", label: "Heading" },
          category: { type: "text", label: "Only this category (optional)" },
          limit: { type: "number", label: "How many", min: 1, max: 12 },
          background: { type: "radio", label: "Background", options: [{ label: "Plain", value: "plain" }, { label: "Tinted", value: "surface" }] },
        },
        defaultProps: { eyebrow: "From the journal", heading: "Latest stories", category: "", limit: 3, background: "surface" },
        render: (p) => {
          const m = meta(p.puck);
          const list = (m.content?.articles || [])
            .filter((a) => a.status === "published")
            .filter((a) => !p.category || a.category.toLowerCase() === p.category.toLowerCase())
            .sort((a, b) => (b.publishDate || b.updatedAt).localeCompare(a.publishDate || a.updatedAt))
            .slice(0, p.limit || 3);
          return (
            <section className={`tcs-section ${p.background === "surface" ? "tcs-section--surface" : ""}`}>
              <div className="tcs-wrap">
                <div className="tcs-head">
                  <div>
                    {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                    <h2 className="tcs-h2">{p.heading}</h2>
                  </div>
                  <a className="tcs-btn tcs-btn--ghost" href={href(m, "journal")}>All stories</a>
                </div>
                {list.length ? (
                  <div className="tcs-grid tcs-grid--3">
                    {list.map((a) => (
                      <a key={a.id} className="tcs-card" href={href(m, `journal#${a.id}`)}>
                        {a.imageUrl ? <img className="tcs-card__img tcs-card__img--wide" src={a.imageUrl} alt="" /> : null}
                        <div className="tcs-card__meta">{a.category}</div>
                        <h3 className="tcs-h3">{a.title}</h3>
                        <p>{a.excerpt}</p>
                      </a>
                    ))}
                  </div>
                ) : (
                  <Empty m={m}>
                    No published articles yet. Write one in <strong>Content Studio → Articles</strong> and set it to “Published”.
                  </Empty>
                )}
              </div>
            </section>
          );
        },
      }),

      About: lockable<"About">({
        label: "About the creator",
        fields: {
          layout: { type: "radio", label: "Layout", options: [{ label: "Photo left", value: "image-left" }, { label: "Photo right", value: "image-right" }] },
          eyebrow: { type: "text", label: "Eyebrow" },
          heading: { type: "text", label: "Heading" },
          body: { type: "textarea", label: "Story" },
          imageUrl: imageField("Portrait"),
          imageAlt: { type: "text", label: "Photo description (alt text)" },
          signature: { type: "text", label: "Signature" },
        },
        defaultProps: {
          layout: "image-left",
          eyebrow: "Hello",
          heading: "I’m the person behind the passport stamps",
          body: "Tell your story here: how you started travelling, what you look for in a place, and what readers can expect from you.",
          imageUrl: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1000&q=80",
          imageAlt: "Creator portrait",
          signature: "See you out there",
        },
        render: (p) => (
          <section className="tcs-section">
            <div className={`tcs-wrap tcs-about ${p.layout === "image-right" ? "tcs-about--reverse" : ""}`}>
              <div className="tcs-about__media">{p.imageUrl ? <img src={p.imageUrl} alt={p.imageAlt} /> : null}</div>
              <div>
                {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                <h2 className="tcs-h2">{p.heading}</h2>
                <div className="tcs-about__body">{p.body}</div>
                {p.signature ? <div className="tcs-about__sig">{p.signature}</div> : null}
              </div>
            </div>
          </section>
        ),
      }),

      TextBlock: lockable<"TextBlock">({
        label: "Text block",
        fields: {
          eyebrow: { type: "text", label: "Eyebrow" },
          heading: { type: "text", label: "Heading" },
          body: { type: "textarea", label: "Text" },
          align: { type: "radio", label: "Align", options: [{ label: "Left", value: "left" }, { label: "Center", value: "center" }] },
          background: { type: "radio", label: "Background", options: [{ label: "Plain", value: "plain" }, { label: "Tinted", value: "surface" }] },
        },
        defaultProps: { eyebrow: "", heading: "A heading", body: "Write something here.", align: "left", background: "plain" },
        render: (p) => (
          <section className={`tcs-section tcs-section--tight ${p.background === "surface" ? "tcs-section--surface" : ""}`}>
            <div className="tcs-wrap">
              <div className={`tcs-text ${p.align === "center" ? "tcs-text--center" : ""}`}>
                {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                {p.heading ? <h2 className="tcs-h2">{p.heading}</h2> : null}
                {p.body ? <div className="tcs-text__body">{p.body}</div> : null}
              </div>
            </div>
          </section>
        ),
      }),

      Gallery: lockable<"Gallery">({
        label: "Photo gallery",
        fields: {
          heading: { type: "text", label: "Heading" },
          images: {
            type: "array",
            label: "Photos",
            arrayFields: { url: imageField("Photo"), caption: { type: "text", label: "Caption" }, alt: { type: "text", label: "Alt text" } },
            getItemSummary: (item: { caption?: string }, i?: number) => item.caption || `Photo ${(i ?? 0) + 1}`,
            defaultItemProps: { url: "", caption: "", alt: "" },
          },
        },
        defaultProps: {
          heading: "",
          images: [
            { url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80", caption: "", alt: "Beach at golden hour" },
            { url: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1000&q=80", caption: "", alt: "Lake between mountains" },
            { url: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1000&q=80", caption: "", alt: "Road trip van" },
          ],
        },
        render: (p) => {
          const m = meta(p.puck);
          const imgs = (p.images || []).filter((i) => i.url);
          return (
            <section className="tcs-section tcs-section--tight">
              <div className="tcs-wrap">
                {p.heading ? <h2 className="tcs-h2" style={{ marginBottom: 32 }}>{p.heading}</h2> : null}
                {imgs.length ? (
                  <div className="tcs-gallery">
                    {imgs.map((img, i) => (
                      <figure key={i}>
                        <img src={img.url} alt={img.alt} />
                        {img.caption ? <figcaption>{img.caption}</figcaption> : null}
                      </figure>
                    ))}
                  </div>
                ) : (
                  <Empty m={m}>Add photos in the panel on the right.</Empty>
                )}
              </div>
            </section>
          );
        },
      }),

      AffiliatePicks: lockable<"AffiliatePicks">({
        label: "Affiliate picks",
        fields: {
          eyebrow: { type: "text", label: "Eyebrow" },
          heading: { type: "text", label: "Heading" },
          category: { type: "text", label: "Only this category (optional)" },
          disclosure: { type: "textarea", label: "Disclosure (shown above the picks)" },
          limit: { type: "number", label: "How many", min: 1, max: 12 },
        },
        defaultProps: {
          eyebrow: "What’s in my bag",
          heading: "Gear I actually travel with",
          category: "",
          disclosure: "Some links here are affiliate links. If you buy through them I may earn a commission at no extra cost to you.",
          limit: 4,
        },
        render: (p) => {
          const m = meta(p.puck);
          const list = (m.content?.affiliates || [])
            .filter((a) => !p.category || a.category.toLowerCase() === p.category.toLowerCase())
            .slice(0, p.limit || 4);
          return (
            <section className="tcs-section tcs-section--surface">
              <div className="tcs-wrap">
                {p.eyebrow ? <p className="tcs-eyebrow">{p.eyebrow}</p> : null}
                <h2 className="tcs-h2" style={{ marginBottom: 20 }}>{p.heading}</h2>
                {p.disclosure ? <p className="tcs-disclosure">{p.disclosure}</p> : null}
                {list.length ? (
                  <div className="tcs-grid tcs-grid--4">
                    {list.map((a) => (
                      <a key={a.id} className="tcs-pick" href={a.url} target="_blank" rel="sponsored noopener noreferrer">
                        {a.imageUrl ? <img src={a.imageUrl} alt="" /> : null}
                        <small>{a.merchant}</small>
                        <strong>{a.title}</strong>
                        {a.blurb ? <p>{a.blurb}</p> : null}
                        <em>Shop now →</em>
                      </a>
                    ))}
                  </div>
                ) : (
                  <Empty m={m}>
                    No affiliate picks yet. Add them in <strong>Content Studio → Affiliate links</strong>.
                  </Empty>
                )}
              </div>
            </section>
          );
        },
      }),

      MediaKit: lockable<"MediaKit">({
        label: "Media kit / stats",
        fields: {
          eyebrow: { type: "text", label: "Eyebrow" },
          heading: { type: "text", label: "Heading" },
          intro: { type: "textarea", label: "Intro" },
          stats: {
            type: "array",
            label: "Numbers (use your real figures)",
            arrayFields: { value: { type: "text", label: "Number" }, label: { type: "text", label: "Label" } },
            getItemSummary: (item: { value?: string; label?: string }) => `${item.value || ""} ${item.label || ""}`.trim() || "Stat",
            defaultItemProps: { value: "0", label: "Label" },
          },
          partners: { type: "text", label: "Past partners (comma separated)" },
          ctaLabel: { type: "text", label: "Button" },
          ctaHref: { type: "text", label: "Button link" },
        },
        defaultProps: {
          eyebrow: "Partnerships",
          heading: "Work with me",
          intro: "I partner with tourism boards, hotels and travel brands on campaigns my audience genuinely cares about.",
          stats: [
            { value: "—", label: "Instagram followers" },
            { value: "—", label: "Monthly site readers" },
            { value: "—", label: "Newsletter subscribers" },
          ],
          partners: "",
          ctaLabel: "Request media kit",
          ctaHref: "mailto:hello@example.com",
        },
        render: (p) => {
          const m = meta(p.puck);
          return (
            <section className="tcs-section tcs-section--primary">
              <div className="tcs-wrap">
                {p.eyebrow ? <p className="tcs-eyebrow" style={{ color: "inherit", opacity: 0.8 }}>{p.eyebrow}</p> : null}
                <h2 className="tcs-h2">{p.heading}</h2>
                {p.intro ? <p className="tcs-lead" style={{ color: "inherit", opacity: 0.85 }}>{p.intro}</p> : null}
                <div className="tcs-stats">
                  {(p.stats || []).map((s, i) => (
                    <div key={i} className="tcs-stat">
                      <strong>{s.value}</strong>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
                {p.partners ? <p className="tcs-partners">Trusted by {p.partners}</p> : null}
                {p.ctaLabel ? (
                  <div style={{ marginTop: 32 }}>
                    <a className="tcs-btn tcs-btn--accent" href={href(m, p.ctaHref)}>{p.ctaLabel}</a>
                  </div>
                ) : null}
              </div>
            </section>
          );
        },
      }),

      Newsletter: lockable<"Newsletter">({
        label: "Newsletter signup",
        fields: {
          heading: { type: "text", label: "Heading" },
          body: { type: "textarea", label: "Text" },
          buttonLabel: { type: "text", label: "Button" },
          formAction: { type: "text", label: "Form URL from your email provider (Flodesk, Kit, Mailchimp…)" },
          finePrint: { type: "text", label: "Fine print" },
          background: { type: "radio", label: "Background", options: [{ label: "Plain", value: "plain" }, { label: "Tinted", value: "surface" }] },
        },
        defaultProps: {
          heading: "Letters from the road",
          body: "One thoughtful email a month: new guides, honest recommendations and where I’m headed next.",
          buttonLabel: "Subscribe",
          formAction: "",
          finePrint: "No spam. Unsubscribe anytime.",
          background: "surface",
        },
        render: (p) => {
          const m = meta(p.puck);
          const connected = Boolean(p.formAction);
          return (
            <section id="newsletter" className={`tcs-section ${p.background === "surface" ? "tcs-section--surface" : ""}`}>
              <div className="tcs-wrap tcs-news">
                <h2 className="tcs-h2">{p.heading}</h2>
                {p.body ? <p className="tcs-lead" style={{ margin: "16px auto 0" }}>{p.body}</p> : null}
                <form action={connected ? p.formAction : undefined} method="post" target="_blank" onSubmit={(e) => !connected && e.preventDefault()}>
                  <label htmlFor="tcs-email" style={{ position: "absolute", left: -9999 }}>Email address</label>
                  <input id="tcs-email" type="email" name="email" placeholder="you@example.com" required />
                  <button className="tcs-btn" type="submit" disabled={!connected}>{p.buttonLabel}</button>
                </form>
                {p.finePrint ? <small>{p.finePrint}</small> : null}
                {!connected ? <Empty m={m}>Paste your email provider’s form URL in the panel so signups reach your list.</Empty> : null}
              </div>
            </section>
          );
        },
      }),

      Footer: lockable<"Footer">({
        label: "Footer",
        fields: {
          tagline: { type: "textarea", label: "Tagline" },
          links: linkList("Links"),
          social: linkList("Social profiles"),
          legal: { type: "text", label: "Copyright line" },
        },
        defaultProps: {
          tagline: "Travel stories, guides and honest recommendations.",
          links: [
            { label: "Privacy", href: "privacy" },
            { label: "Disclosures", href: "disclosures" },
            { label: "Contact", href: "mailto:hello@example.com" },
          ],
          social: [
            { label: "Instagram", href: "https://instagram.com/" },
            { label: "Pinterest", href: "https://pinterest.com/" },
          ],
          legal: `© ${new Date().getFullYear()} All rights reserved.`,
        },
        render: (p) => {
          const m = meta(p.puck);
          return (
            <footer className="tcs-footer">
              <div className="tcs-wrap">
                <div className="tcs-footer__top">
                  <div style={{ maxWidth: 380 }}>
                    <div className="tcs-footer__brand">{m.brand?.name}</div>
                    <p style={{ opacity: 0.75, marginTop: 10 }}>{p.tagline}</p>
                  </div>
                  <ul className="tcs-footer__links">
                    {[...(p.social || []), ...(p.links || [])].map((l, i) => (
                      <li key={i}><a href={href(m, l.href)}>{l.label}</a></li>
                    ))}
                  </ul>
                </div>
                <div className="tcs-footer__bottom"><span>{p.legal}</span></div>
              </div>
            </footer>
          );
        },
      }),
    },
  };
}

/** Injects brand fonts + colors as CSS variables around the page. Works inside the editor iframe too. */
export function BrandProvider({ m, children }: { m: SiteMeta; children: ReactNode }) {
  if (!m?.brand) return <>{children}</>;
  const gf = googleFontsHref(m.brand);
  const extra = `.brand-scope{--b-on-primary:${contrastOn(m.brand.colors.primary)};--b-on-accent:${contrastOn(m.brand.colors.accent)};}`;
  return (
    <div className="brand-scope">
      {gf ? <link rel="stylesheet" href={gf} /> : null}
      <style dangerouslySetInnerHTML={{ __html: brandCss(m.brand) + extra }} />
      {children}
    </div>
  );
}

/** Puck's <Render> doesn't apply defaultProps, so fill any missing props before rendering a stored page. */
export function withDefaults<D extends { content: { type: string; props: Record<string, unknown> }[] }>(config: Config<SiteComponents, RootProps>, data: D): D {
  return {
    ...data,
    content: data.content.map((c) => {
      const defaults = (config.components as Record<string, { defaultProps?: Record<string, unknown> }>)[c.type]?.defaultProps ?? {};
      return { ...c, props: { ...defaults, ...c.props } };
    }),
  };
}

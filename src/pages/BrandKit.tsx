import { useSearchParams, Link } from "react-router-dom";
import { Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { GOOGLE_FONTS, SYSTEM_FONTS } from "@/lib/brand";
import { can, useStore } from "@/lib/store";
import type { BrandColors, BrandKit, CustomFont, FontRef } from "@/lib/types";
import { readFileAsDataUrl, uid } from "@/lib/utils";
import { BrandProvider, type SiteMeta } from "@/site/components";

const COLOR_LABELS: Record<keyof BrandColors, string> = {
  primary: "Primary",
  secondary: "Secondary",
  accent: "Accent",
  background: "Background",
  surface: "Tinted sections",
  text: "Text",
  muted: "Soft text",
};

const FONT_FORMATS: Record<string, CustomFont["format"]> = { woff2: "woff2", woff: "woff", ttf: "truetype", otf: "opentype" };

export default function BrandKitPage() {
  const { current: w, state, updateBrand } = useStore();
  const [params] = useSearchParams();
  if (!w) return null;
  const b = w.brand;
  const editable = can(state.session.viewAs).editBrand;
  const set = (fn: (b: BrandKit) => BrandKit) => editable && updateBrand(fn);

  async function uploadFonts(files: FileList | null) {
    if (!files?.length) return;
    const added: CustomFont[] = [];
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const format = FONT_FORMATS[ext];
      if (!format) {
        alert(`${file.name}: please upload .woff2, .woff, .ttf or .otf files.`);
        continue;
      }
      if (file.size > 800_000) {
        alert(`${file.name} is over 800 KB. Use a .woff2 version. They're much smaller.`);
        continue;
      }
      const base = file.name.replace(/\.[^.]+$/, "");
      const family = base.replace(/[-_](regular|bold|italic|light|medium|semibold|black|thin|\d{3})+$/i, "").replace(/[-_]/g, " ").trim() || base;
      const weight = /bold/i.test(base) ? "700" : /semibold/i.test(base) ? "600" : /medium/i.test(base) ? "500" : /light/i.test(base) ? "300" : "400";
      added.push({ id: uid("font_"), family, url: await readFileAsDataUrl(file), format, weight, style: /italic/i.test(base) ? "italic" : "normal" });
    }
    set((prev) => ({ ...prev, customFonts: [...prev.customFonts, ...added] }));
  }

  async function uploadLogo(file?: File) {
    if (!file) return;
    if (file.size > 500_000) return alert("Logo must be under 500 KB in demo mode (SVG or PNG works best).");
    const url = await readFileAsDataUrl(file);
    set((prev) => ({ ...prev, logoUrl: url }));
  }

  const customFamilies = Array.from(new Set(b.customFonts.map((f) => f.family)));

  function FontPicker({ label, value, onChange }: { label: string; value: FontRef; onChange: (f: FontRef) => void }) {
    const key = `${value.source}:${value.family}`;
    return (
      <Field label={label}>
        <Select
          value={key}
          disabled={!editable}
          onChange={(e) => {
            const [source, ...rest] = e.target.value.split(":");
            onChange({ source: source as FontRef["source"], family: rest.join(":") });
          }}
        >
          {customFamilies.length ? (
            <optgroup label="Your uploaded fonts">
              {customFamilies.map((f) => <option key={f} value={`custom:${f}`}>{f}</option>)}
            </optgroup>
          ) : null}
          <optgroup label="Google Fonts">
            {GOOGLE_FONTS.map((f) => <option key={f} value={`google:${f}`}>{f}</option>)}
          </optgroup>
          <optgroup label="System fonts">
            {SYSTEM_FONTS.map((f) => <option key={f} value={`system:${f}`}>{f}</option>)}
          </optgroup>
        </Select>
      </Field>
    );
  }

  const meta: SiteMeta = { brand: b, content: w.content, mode: "live", role: "owner", basePath: "#" };

  return (
    <div className="mx-auto max-w-6xl">
      {params.get("welcome") ? (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          Your site is ready. Start by setting the brand kit: everything on the website and in Content Studio uses it. Then head to{" "}
          <Link className="font-medium underline" to="/website">Website</Link> to edit pages.
        </div>
      ) : null}
      <PageHeader
        title="Brand Kit"
        description="Fonts, colors, logo and voice. Every website section reads from here, and the AI assistant writes in this voice."
      />
      {!editable ? <p className="mb-6 rounded-md bg-muted p-3 text-sm">Only the site owner or studio can change the brand kit.</p> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Colors</CardTitle>
              <CardDescription>Your palette. Text on buttons automatically switches to light or dark for readability.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {(Object.keys(COLOR_LABELS) as (keyof BrandColors)[]).map((k) => (
                <div key={k} className="flex items-center gap-3">
                  <input
                    type="color"
                    value={b.colors[k]}
                    disabled={!editable}
                    onChange={(e) => set((prev) => ({ ...prev, colors: { ...prev.colors, [k]: e.target.value } }))}
                    className="h-10 w-12 cursor-pointer rounded border bg-transparent"
                    aria-label={COLOR_LABELS[k]}
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{COLOR_LABELS[k]}</div>
                    <Input
                      value={b.colors[k]}
                      disabled={!editable}
                      onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && set((prev) => ({ ...prev, colors: { ...prev.colors, [k]: e.target.value } }))}
                      className="mt-1 h-8 font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Typography</CardTitle>
              <CardDescription>Choose from Google Fonts or upload your licensed brand fonts. Check your font license allows web use.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FontPicker label="Headings" value={b.headingFont} onChange={(f) => set((prev) => ({ ...prev, headingFont: f }))} />
                <FontPicker label="Body text" value={b.bodyFont} onChange={(f) => set((prev) => ({ ...prev, bodyFont: f }))} />
              </div>
              <div className="rounded-md border border-dashed p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">Custom font files</div>
                    <div className="text-xs text-muted-foreground">.woff2 recommended · upload each weight/style you use</div>
                  </div>
                  <label className={editable ? "cursor-pointer" : "pointer-events-none opacity-50"}>
                    <input type="file" multiple accept=".woff2,.woff,.ttf,.otf" className="hidden" onChange={(e) => uploadFonts(e.target.files)} />
                    <span className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"><Upload className="h-4 w-4" /> Upload fonts</span>
                  </label>
                </div>
                {b.customFonts.length ? (
                  <ul className="mt-3 divide-y text-sm">
                    {b.customFonts.map((f) => (
                      <li key={f.id} className="flex items-center gap-3 py-2">
                        <Input
                          value={f.family}
                          disabled={!editable}
                          onChange={(e) => set((prev) => ({ ...prev, customFonts: prev.customFonts.map((x) => (x.id === f.id ? { ...x, family: e.target.value } : x)) }))}
                          className="h-8 max-w-[200px]"
                          aria-label="Font family name"
                        />
                        <span className="text-xs text-muted-foreground">{f.weight} {f.style} · {f.format}</span>
                        {editable ? (
                          <Button size="icon" variant="ghost" className="ml-auto" aria-label="Remove font" onClick={() => set((prev) => ({ ...prev, customFonts: prev.customFonts.filter((x) => x.id !== f.id) }))}>
                            <Trash2 />
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Logo & shape</CardTitle></CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="text-sm font-medium">Logo</div>
                <div className="flex h-24 items-center justify-center rounded-md border bg-muted/50">
                  {b.logoUrl ? <img src={b.logoUrl} alt="Logo" className="max-h-16 max-w-[80%]" /> : <span className="text-xs text-muted-foreground">No logo. The site name is shown instead.</span>}
                </div>
                {editable ? (
                  <div className="flex gap-2">
                    <label className="cursor-pointer">
                      <input type="file" accept="image/svg+xml,image/png,image/webp,image/jpeg" className="hidden" onChange={(e) => uploadLogo(e.target.files?.[0])} />
                      <span className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"><Upload className="h-4 w-4" /> Upload</span>
                    </label>
                    {b.logoUrl ? <Button variant="ghost" size="sm" onClick={() => set((prev) => ({ ...prev, logoUrl: undefined }))}>Remove</Button> : null}
                  </div>
                ) : null}
              </div>
              <Field label="Corners">
                <Select value={b.radius} disabled={!editable} onChange={(e) => set((prev) => ({ ...prev, radius: e.target.value as BrandKit["radius"] }))}>
                  <option value="sharp">Sharp: editorial, architectural</option>
                  <option value="soft">Soft: friendly, modern</option>
                  <option value="round">Round: playful, warm</option>
                </Select>
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Brand voice</CardTitle>
              <CardDescription>The AI assistant follows this when it rewrites pages, drafts articles and writes captions.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <Field label="Tone in a few words"><Input disabled={!editable} value={b.voice.tone} onChange={(e) => set((p) => ({ ...p, voice: { ...p.voice, tone: e.target.value } }))} /></Field>
              <Field label="How you sound"><Textarea disabled={!editable} value={b.voice.description} onChange={(e) => set((p) => ({ ...p, voice: { ...p.voice, description: e.target.value } }))} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Always"><Textarea disabled={!editable} value={b.voice.dos} onChange={(e) => set((p) => ({ ...p, voice: { ...p.voice, dos: e.target.value } }))} /></Field>
                <Field label="Never"><Textarea disabled={!editable} value={b.voice.donts} onChange={(e) => set((p) => ({ ...p, voice: { ...p.voice, donts: e.target.value } }))} /></Field>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:sticky lg:top-8 lg:self-start">
          <div className="mb-2 text-sm font-medium text-muted-foreground">Live preview</div>
          <div className="overflow-hidden rounded-lg border shadow-sm">
            <BrandProvider m={meta}>
              <div style={{ padding: 28 }}>
                {b.logoUrl ? <img src={b.logoUrl} alt="" style={{ height: 36, marginBottom: 20 }} /> : null}
                <p className="tcs-eyebrow">Eyebrow text</p>
                <h2 className="tcs-h2" style={{ fontSize: 36 }}>Stories from the slow road</h2>
                <p style={{ marginTop: 14, color: "var(--b-muted)" }}>
                  Body text in {b.bodyFont.family}. This is how paragraphs on your site will read.
                </p>
                <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
                  <span className="tcs-btn">Primary</span>
                  <span className="tcs-btn tcs-btn--accent">Accent</span>
                </div>
              </div>
              <div style={{ background: "var(--b-surface)", padding: 28 }}>
                <h3 className="tcs-h3">Tinted section</h3>
                <p style={{ marginTop: 8, color: "var(--b-muted)", fontSize: 14 }}>Used for newsletter, articles and affiliate sections.</p>
              </div>
              <div style={{ background: "var(--b-primary)", color: "var(--b-on-primary)", padding: 28 }}>
                <h3 className="tcs-h3">Primary section</h3>
                <p style={{ marginTop: 8, opacity: 0.85, fontSize: 14 }}>Used for the media kit.</p>
              </div>
            </BrandProvider>
          </div>
        </div>
      </div>
    </div>
  );
}

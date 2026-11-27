import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Render } from "@puckeditor/core";
import { Eye, X } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buildConfig, type SiteMeta } from "@/site/components";
import { TEMPLATES, sampleContent, type SiteTemplate } from "@/site/templates";

export function priceLabel(t: SiteTemplate) {
  return t.price === "included" ? "Included with plan" : `$${t.price}`;
}

export function TemplatePreview({ template, onClose }: { template: SiteTemplate; onClose: () => void }) {
  const config = useMemo(() => buildConfig("owner"), []);
  const content = useMemo(() => sampleContent(), []);
  const [pageIdx, setPageIdx] = useState(0);
  const data = useMemo(() => template.pages[pageIdx].data(), [template, pageIdx]);
  const metadata: SiteMeta = { brand: template.brand, content, mode: "live", role: "owner", basePath: "#" };
  return (
    <div className="fixed inset-0 z-[1000] flex flex-col bg-background">
      <div className="flex items-center justify-between gap-4 border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <strong>{template.name}</strong>
          <div className="flex gap-1">
            {template.pages.map((p, i) => (
              <button
                key={p.slug}
                onClick={() => setPageIdx(i)}
                className={`rounded px-2 py-1 text-xs ${i === pageIdx ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-muted"}`}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close preview"><X /></Button>
      </div>
      <div className="flex-1 overflow-y-auto" onClickCapture={(e) => (e.target as HTMLElement).closest("a") && e.preventDefault()}>
        <Render config={config} data={data} metadata={metadata} />
      </div>
    </div>
  );
}

export function TemplateCard({ t, onPreview, action }: { t: SiteTemplate; onPreview: () => void; action: React.ReactNode }) {
  return (
    <div className="group overflow-hidden rounded-lg border bg-card">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img src={t.thumbnail} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-3 bottom-3 flex gap-1.5">
          {Object.values(t.brand.colors).slice(0, 5).map((c, i) => (
            <span key={i} className="h-5 w-5 rounded-full border border-white/70 shadow" style={{ background: c }} />
          ))}
        </div>
      </div>
      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold">{t.name}</h3>
            <p className="text-sm text-muted-foreground">{t.tagline}</p>
          </div>
          <Badge variant={t.price === "included" ? "success" : "secondary"}>{priceLabel(t)}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Best for: {t.bestFor} · {t.brand.headingFont.family} / {t.brand.bodyFont.family} · {t.pages.length} pages
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onPreview}><Eye /> Preview</Button>
          {action}
        </div>
      </div>
    </div>
  );
}

export default function TemplateShop() {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<SiteTemplate | null>(null);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Template Shop"
        description="Designer-made starting points. Every template uses your brand kit, so your fonts and colors apply the moment you install it, and every section stays editable."
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => (
          <TemplateCard
            key={t.id}
            t={t}
            onPreview={() => setPreview(t)}
            action={<Button size="sm" onClick={() => navigate(`/new?path=template&template=${t.id}`)}>Use template</Button>}
          />
        ))}
        <div className="flex flex-col justify-between rounded-lg border border-dashed p-6">
          <div>
            <h3 className="font-semibold">Want something one-of-a-kind?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Start a custom build: the studio designs your site in this hub, then hands it over so you can edit it yourself, with AI.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate("/new?path=custom")}>Custom build</Button>
            <Button size="sm" variant="ghost" onClick={() => navigate("/new?path=blank")}>Start from scratch</Button>
          </div>
        </div>
      </div>
      <p className="mt-8 text-xs text-muted-foreground">
        Paid template checkout (Stripe) is planned for V1.5. For now, premium templates can be installed directly.
      </p>
      {preview ? <TemplatePreview template={preview} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}

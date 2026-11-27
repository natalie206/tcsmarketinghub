import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Brush, LayoutTemplate, Sparkles, Check } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import type { SiteOrigin } from "@/lib/types";
import { cn, slugify } from "@/lib/utils";
import { TEMPLATES, type SiteTemplate } from "@/site/templates";
import { TemplateCard, TemplatePreview } from "./TemplateShop";

const PATHS: { id: SiteOrigin; title: string; text: string; icon: typeof Brush }[] = [
  { id: "custom", title: "Custom build", text: "The studio designs it here, then hands it over to the client.", icon: Brush },
  { id: "template", title: "Start from a template", text: "Pick a design, apply your brand kit, make it yours.", icon: LayoutTemplate },
  { id: "blank", title: "Start from scratch", text: "A blank canvas with the full section library.", icon: Sparkles },
];

export default function NewSite() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { createWorkspace, state } = useStore();
  const [path, setPath] = useState<SiteOrigin>((params.get("path") as SiteOrigin) || "template");
  const [templateId, setTemplateId] = useState(params.get("template") || TEMPLATES[0].id);
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [sample, setSample] = useState(true);
  const [preview, setPreview] = useState<SiteTemplate | null>(null);

  const canCreate = name.trim().length > 1 && (path !== "custom" || clientEmail.includes("@") || clientEmail === "");

  function create() {
    createWorkspace({
      name: name.trim(),
      subdomain: subdomain || name,
      origin: path,
      templateId: path === "blank" ? undefined : templateId,
      clientName,
      clientEmail,
      withSampleContent: sample,
    });
    navigate("/brand?welcome=1");
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={state.workspaces.length ? "Create a new site" : "Welcome! Let’s create the first site"}
        description="Every site gets its own private workspace: website, Content Studio, brand kit and team."
      />

      <div className="grid gap-3 md:grid-cols-3">
        {PATHS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPath(p.id)}
            className={cn("rounded-lg border bg-card p-5 text-left transition-colors", path === p.id ? "border-primary ring-2 ring-primary/20" : "hover:border-foreground/30")}
          >
            <p.icon className="mb-3 h-5 w-5 text-primary" />
            <div className="font-semibold">{p.title}</div>
            <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
          </button>
        ))}
      </div>

      {path !== "blank" && (
        <section className="mt-10">
          <h2 className="mb-1 font-semibold">{path === "custom" ? "Starting layout for the custom build" : "Choose a template"}</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {path === "custom" ? "Pick the closest starting point. You'll restyle and rebuild it in the editor." : "You can change everything after installing."}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.map((t) => (
              <div key={t.id} className={cn("rounded-lg", templateId === t.id && "ring-2 ring-primary ring-offset-2")}>
                <TemplateCard
                  t={t}
                  onPreview={() => setPreview(t)}
                  action={
                    <Button size="sm" variant={templateId === t.id ? "default" : "secondary"} onClick={() => setTemplateId(t.id)}>
                      {templateId === t.id ? <><Check /> Selected</> : "Select"}
                    </Button>
                  }
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 grid gap-5 rounded-lg border bg-card p-6 md:grid-cols-2">
        <Field label="Site / brand name">
          <Input value={name} onChange={(e) => { setName(e.target.value); if (!subdomain) setSubdomain(""); }} placeholder="e.g. Salt & Stone Travels" />
        </Field>
        <Field label="Site address" hint={`Free address: ${slugify(subdomain || name) || "yourname"}.yourplatform.com. Connect your own domain later in Settings.`}>
          <Input value={subdomain} onChange={(e) => setSubdomain(slugify(e.target.value))} placeholder={slugify(name) || "yourname"} />
        </Field>
        {path === "custom" ? (
          <>
            <Field label="Client name">
              <Input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Who the site is for" />
            </Field>
            <Field label="Client email" hint="They'll be the site owner. You stay on as studio designer until you hand it over.">
              <Input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="client@example.com" />
            </Field>
          </>
        ) : null}
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={sample} onChange={(e) => setSample(e.target.checked)} />
          Add sample destinations and articles so the design isn't empty (clearly labelled, easy to delete)
        </label>
        <div className="md:col-span-2">
          <Button size="lg" disabled={!canCreate} onClick={create}>Create site</Button>
        </div>
      </section>

      {preview ? <TemplatePreview template={preview} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}

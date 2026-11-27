import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Globe, PenLine, Palette, Rocket } from "lucide-react";
import { PageHeader, ROLE_LABEL } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export default function Overview() {
  const { current: w, state } = useStore();
  if (!w) return null;
  const live = w.releases.find((r) => r.id === w.liveReleaseId);
  const lastEdit = w.pages.map((p) => p.updatedAt).sort().at(-1);
  const unpublished = live ? w.pages.some((p) => p.updatedAt > live.createdAt) : true;
  const c = w.content;

  const checklist = [
    { done: w.brand.colors.primary !== "" && w.brand.voice.description.length > 0, label: "Set brand colors and voice", to: "/brand" },
    { done: w.brand.customFonts.length > 0 || w.brand.headingFont.source === "google", label: "Choose or upload brand fonts", to: "/brand" },
    { done: c.destinations.length > 0, label: "Add destinations", to: "/content?tab=destinations" },
    { done: c.articles.some((a) => a.status === "published" && !a.title.startsWith("Sample")), label: "Publish your first real article", to: "/content" },
    { done: Boolean(live), label: "Publish the website", to: "/website" },
    { done: Boolean(w.customDomain), label: "Connect your domain", to: "/settings" },
    ...(w.origin === "custom" ? [{ done: !w.members.some((m) => m.role === "studio") || w.members.some((m) => m.role === "owner"), label: "Hand the site over to the client", to: "/settings" }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={w.name}
        description={`${w.origin === "custom" ? "Custom build" : w.origin === "template" ? "Template site" : "Built from scratch"} · You’re viewing as ${ROLE_LABEL[state.session.viewAs]}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.open(`/preview/${w.subdomain}`, "_blank")}>Preview draft</Button>
            <Link to="/website"><Button><Rocket /> Publish</Button></Link>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardDescription>Website</CardDescription></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {live ? <Badge variant="success">Live</Badge> : <Badge variant="warning">Not published</Badge>}
              {live && unpublished ? <Badge variant="outline">Unpublished changes</Badge> : null}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {w.customDomain || `${w.subdomain}.yourplatform.com`}
              <br />
              {live ? `Last published ${formatDate(live.createdAt)}` : `Last edited ${formatDate(lastEdit)}`}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>Content Studio</CardDescription></CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{c.articles.length} <span className="text-sm font-normal text-muted-foreground">articles</span></div>
            <p className="mt-1 text-sm text-muted-foreground">
              {c.articles.filter((a) => a.status === "draft").length} drafts · {c.destinations.length} destinations · {c.affiliates.length} affiliate links · {c.social.length} social posts
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardDescription>Brand kit</CardDescription></CardHeader>
          <CardContent>
            <div className="flex gap-1.5">
              {Object.values(w.brand.colors).map((col, i) => (
                <span key={i} className="h-7 w-7 rounded-full border" style={{ background: col }} />
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {w.brand.headingFont.family} / {w.brand.bodyFont.family}
              {w.brand.customFonts.length ? ` · ${w.brand.customFonts.length} uploaded font file(s)` : ""}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Launch checklist</CardTitle>
            <CardDescription>{checklist.filter((x) => x.done).length} of {checklist.length} done</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {checklist.map((item) => (
              <Link key={item.label} to={item.to} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted">
                {item.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                <span className={item.done ? "text-muted-foreground line-through" : ""}>{item.label}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Jump back in</CardTitle></CardHeader>
          <CardContent className="grid gap-2">
            <Link to="/website"><Button variant="outline" className="w-full justify-start"><Globe /> Edit website pages</Button></Link>
            <Link to="/content"><Button variant="outline" className="w-full justify-start"><PenLine /> Write in Content Studio</Button></Link>
            <Link to="/brand"><Button variant="outline" className="w-full justify-start"><Palette /> Update brand kit</Button></Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Copy, ExternalLink, Eye, FilePlus2, History, Pencil, Rocket, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { can, useStore } from "@/lib/store";
import { formatDate, slugify } from "@/lib/utils";
import { BLANK_PAGES, TEMPLATES, page as makePage } from "@/site/templates";
import type { SitePage } from "@/lib/types";

export default function Website() {
  const store = useStore();
  const { current: w, state } = store;
  const navigate = useNavigate();
  const perms = can(state.session.viewAs);
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<SitePage | null>(null);
  if (!w) return null;

  const live = w.releases.find((r) => r.id === w.liveReleaseId);
  const changedSinceLive = (p: SitePage) => !live || p.updatedAt > live.createdAt;
  const sorted = [...w.pages].sort((a, b) => (a.slug === "" ? -1 : b.slug === "" ? 1 : a.title.localeCompare(b.title)));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Website"
        description="Your pages, publishing and version history. Edits save as drafts; visitors only see what you publish."
        actions={
          <>
            <Button variant="outline" onClick={() => window.open(`/preview/${w.subdomain}`, "_blank")}><Eye /> Preview draft</Button>
            {live ? <Button variant="outline" onClick={() => window.open(`/s/${w.subdomain}`, "_blank")}><ExternalLink /> Live site</Button> : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Pages</CardTitle>
              <CardDescription>{w.pages.length} pages</CardDescription>
            </div>
            {perms.managePages ? <Button size="sm" onClick={() => setAdding(true)}><FilePlus2 /> Add page</Button> : null}
          </CardHeader>
          <CardContent className="divide-y p-0">
            {sorted.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-medium">
                    {p.title}
                    {changedSinceLive(p) ? <Badge variant="outline" className="font-normal">Draft changes</Badge> : null}
                  </div>
                  <div className="text-xs text-muted-foreground">/{p.slug} · edited {formatDate(p.updatedAt)}</div>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" onClick={() => navigate(`/website/edit/${p.id}`)}><Pencil /> Edit</Button>
                  {perms.managePages ? (
                    <>
                      <Button size="icon" variant="ghost" title="Rename" aria-label="Rename" onClick={() => setRenaming(p)}><Pencil className="opacity-60" /></Button>
                      <Button size="icon" variant="ghost" title="Duplicate" aria-label="Duplicate" onClick={() => store.duplicatePage(p.id)}><Copy /></Button>
                      {p.slug !== "" ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Delete"
                          aria-label="Delete"
                          onClick={() => confirm(`Delete “${p.title}”? Published versions are kept in history.`) && store.deletePage(p.id)}
                        >
                          <Trash2 />
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Rocket className="h-4 w-4" /> Publish</CardTitle>
              <CardDescription>
                Publishing saves a snapshot of every page plus your brand kit. You can roll back to any snapshot.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {perms.publish ? (
                <>
                  <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed? (optional)" />
                  <Button
                    className="w-full"
                    onClick={() => {
                      store.publish(note);
                      setNote("");
                    }}
                  >
                    Publish site
                  </Button>
                </>
              ) : (
                <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
                  Editors can save drafts. The site owner publishes them.
                </p>
              )}
              <p className="text-xs text-muted-foreground">Address: {w.customDomain || `${w.subdomain}.yourplatform.com`}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><History className="h-4 w-4" /> Version history</CardTitle>
              <CardDescription>The last 15 published versions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {w.releases.length === 0 ? <p className="text-sm text-muted-foreground">Nothing published yet.</p> : null}
              {w.releases.map((r) => (
                <div key={r.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-medium">{r.note}</div>
                    {r.id === w.liveReleaseId ? <Badge variant="success">Live</Badge> : null}
                  </div>
                  <div className="text-xs text-muted-foreground">{formatDate(r.createdAt)} · {r.createdBy} · {r.pages.length} pages</div>
                  {perms.publish ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.id !== w.liveReleaseId ? (
                        <Button size="sm" variant="outline" onClick={() => store.rollback(r.id)}><RotateCcw /> Make live</Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => confirm("Replace your current drafts and brand kit with this version?") && store.restoreDrafts(r.id)}
                      >
                        <Undo2 /> Restore to drafts
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
              {live && perms.publish ? (
                <button className="text-xs text-muted-foreground underline" onClick={() => confirm("Take the site offline?") && store.unpublish()}>
                  Unpublish site
                </button>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <AddPageDialog open={adding} onClose={() => setAdding(false)} />
      {renaming ? (
        <RenameDialog page={renaming} onClose={() => setRenaming(null)} onSave={(t, s) => { store.renamePage(renaming.id, t, s); setRenaming(null); }} />
      ) : null}
      <p className="mt-6 text-xs text-muted-foreground">
        Tip: sections like the destination grid and articles fill themselves from <Link className="underline" to="/content">Content Studio</Link>.
      </p>
    </div>
  );
}

function AddPageDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useStore();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("blank");
  const w = store.current!;
  const options = TEMPLATES.flatMap((t) => t.pages.map((p) => ({ key: `${t.id}:${p.slug}`, label: `${t.name}: ${p.title}`, page: p })));

  function create() {
    const slug = slugify(title) || "new-page";
    if (w.pages.some((p) => p.slug === slug)) return alert("A page with that address already exists.");
    const fromTemplate = options.find((o) => o.key === source);
    const data = fromTemplate ? fromTemplate.page.data() : BLANK_PAGES(w.name)[0].data();
    data.root.props = { ...(data.root.props || {}), title };
    data.content.forEach((c) => c.type === "Navigation" && ((c.props as Record<string, unknown>).siteName = w.name));
    const pg = store.addPage(title, slug, data ?? makePage(title, "", []));
    onClose();
    navigate(`/website/edit/${pg.id}`);
  }

  return (
    <Dialog open={open} onClose={onClose} title="Add a page">
      <div className="grid gap-4">
        <Field label="Page name" hint={`Address: /${slugify(title) || "page-name"}`}>
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Itineraries" />
        </Field>
        <Field label="Start from">
          <Select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="blank">Blank page</option>
            {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </Select>
        </Field>
        <Button disabled={!title.trim()} onClick={create}>Create and edit</Button>
      </div>
    </Dialog>
  );
}

function RenameDialog({ page, onClose, onSave }: { page: SitePage; onClose: () => void; onSave: (title: string, slug: string) => void }) {
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const isHome = page.slug === "";
  return (
    <Dialog open onClose={onClose} title="Page settings">
      <div className="grid gap-4">
        <Field label="Page name"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Address" hint={isHome ? "The home page address can't change." : "Changing this breaks old links. Redirects come in a later version."}>
          <Input value={slug} disabled={isHome} onChange={(e) => setSlug(slugify(e.target.value))} />
        </Field>
        <Button onClick={() => onSave(title, isHome ? "" : slug)}>Save</Button>
      </div>
    </Dialog>
  );
}

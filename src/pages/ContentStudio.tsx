import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Sparkles, Star, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { AiNotConfiguredError, aiConfigured, aiDraftArticle, aiSocialCaptions } from "@/lib/ai";
import { useStore } from "@/lib/store";
import type { AffiliatePick, Article, ContentStatus, Destination, SocialChannel, SocialPost } from "@/lib/types";
import { formatDate, now, readFileAsDataUrl, uid } from "@/lib/utils";

type Tab = "articles" | "destinations" | "affiliates" | "social";

const STATUS: { value: ContentStatus; label: string }[] = [
  { value: "idea", label: "Idea" },
  { value: "draft", label: "Draft" },
  { value: "ready", label: "Ready" },
  { value: "published", label: "Published" },
];

const statusVariant = (s: ContentStatus) => (s === "published" ? "success" : s === "ready" ? "default" : s === "draft" ? "warning" : "outline");

export default function ContentStudio() {
  const { current: w } = useStore();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "articles";
  if (!w) return null;
  const c = w.content;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Content Studio"
        description="Write once, use everywhere. Published articles, destinations and affiliate picks flow into your website sections automatically, no page editing needed."
      />
      <Tabs
        value={tab}
        onChange={(v) => setParams({ tab: v })}
        items={[
          { value: "articles", label: "Articles & guides", count: c.articles.length },
          { value: "destinations", label: "Destinations", count: c.destinations.length },
          { value: "affiliates", label: "Affiliate links", count: c.affiliates.length },
          { value: "social", label: "Social planner", count: c.social.length },
        ]}
        className="mb-6"
      />
      {tab === "articles" && <Articles />}
      {tab === "destinations" && <Destinations />}
      {tab === "affiliates" && <Affiliates />}
      {tab === "social" && <Social />}
    </div>
  );
}

function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2">
      <Input value={value.startsWith("data:") ? "(uploaded image)" : value} onChange={(e) => onChange(e.target.value)} placeholder="Image URL" />
      <label className="cursor-pointer">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 1_500_000) return alert("In demo mode, images must be under 1.5 MB.");
            onChange(await readFileAsDataUrl(f));
          }}
        />
        <span className="inline-flex h-10 items-center rounded-md border px-3 text-sm hover:bg-muted">Upload</span>
      </label>
    </div>
  );
}

/* ---------- Articles ---------- */

function Articles() {
  const { current: w, updateContent } = useStore();
  const [filter, setFilter] = useState<ContentStatus | "all">("all");
  const [editing, setEditing] = useState<Article | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const list = w!.content.articles.filter((a) => filter === "all" || a.status === filter).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const blank = (): Article => ({ id: uid("art_"), title: "", excerpt: "", body: "", category: "", imageUrl: "", status: "draft", disclosure: "", updatedAt: now() });

  function save(a: Article) {
    const item = { ...a, updatedAt: now(), publishDate: a.status === "published" ? a.publishDate || now() : a.publishDate };
    updateContent((c) => ({ ...c, articles: c.articles.some((x) => x.id === a.id) ? c.articles.map((x) => (x.id === a.id ? item : x)) : [item, ...c.articles] }));
    setEditing(null);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          {[{ value: "all", label: "All" }, ...STATUS].map((s) => (
            <button
              key={s.value}
              onClick={() => setFilter(s.value as ContentStatus | "all")}
              className={`rounded-full border px-3 py-1 text-xs ${filter === s.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setAiOpen(true)}><Sparkles /> Draft with AI</Button>
          <Button onClick={() => setEditing(blank())}><Plus /> New article</Button>
        </div>
      </div>

      <div className="divide-y rounded-lg border bg-card">
        {list.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Nothing here yet.</p> : null}
        {list.map((a) => (
          <button key={a.id} onClick={() => setEditing(a)} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-muted/50">
            {a.imageUrl ? <img src={a.imageUrl} alt="" className="h-12 w-16 rounded object-cover" /> : <div className="h-12 w-16 rounded bg-muted" />}
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{a.title || "Untitled"}</div>
              <div className="truncate text-xs text-muted-foreground">
                {[a.category, w!.content.destinations.find((d) => d.id === a.destinationId)?.name, `edited ${formatDate(a.updatedAt)}`].filter(Boolean).join(" · ")}
              </div>
            </div>
            <Badge variant={statusVariant(a.status)}>{STATUS.find((s) => s.value === a.status)?.label}</Badge>
          </button>
        ))}
      </div>

      {editing ? (
        <ArticleEditor
          article={editing}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={() => {
            updateContent((c) => ({ ...c, articles: c.articles.filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      ) : null}
      {aiOpen ? (
        <AiArticleDialog
          onClose={() => setAiOpen(false)}
          onDraft={(d) => {
            setAiOpen(false);
            setEditing({ ...blank(), ...d });
          }}
        />
      ) : null}
    </>
  );
}

function ArticleEditor({ article, onClose, onSave, onDelete }: { article: Article; onClose: () => void; onSave: (a: Article) => void; onDelete: () => void }) {
  const { current: w } = useStore();
  const [a, setA] = useState(article);
  const isNew = !w!.content.articles.some((x) => x.id === article.id);
  const set = (patch: Partial<Article>) => setA((p) => ({ ...p, ...patch }));
  return (
    <Dialog open onClose={onClose} title={isNew ? "New article" : "Edit article"} className="max-w-3xl">
      <div className="grid gap-4">
        <Field label="Title"><Input value={a.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status">
            <Select value={a.status} onChange={(e) => set({ status: e.target.value as ContentStatus })}>
              {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </Field>
          <Field label="Category"><Input value={a.category} onChange={(e) => set({ category: e.target.value })} placeholder="Itineraries, Food…" /></Field>
          <Field label="Destination">
            <Select value={a.destinationId || ""} onChange={(e) => set({ destinationId: e.target.value || undefined })}>
              <option value="">None</option>
              {w!.content.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Cover image"><ImageInput value={a.imageUrl} onChange={(v) => set({ imageUrl: v })} /></Field>
        <Field label="Excerpt" hint="Shown on cards across your site."><Textarea value={a.excerpt} onChange={(e) => set({ excerpt: e.target.value })} className="min-h-[60px]" /></Field>
        <Field label="Article"><Textarea value={a.body} onChange={(e) => set({ body: e.target.value })} className="min-h-[220px]" /></Field>
        <Field label="Disclosure" hint="Required if the post has affiliate links or is sponsored. Shown at the top of the article, near the links (FTC guidance).">
          <Input value={a.disclosure} onChange={(e) => set({ disclosure: e.target.value })} placeholder="e.g. This post contains affiliate links." />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!isNew ? <Button variant="ghost" onClick={() => confirm("Delete this article?") && onDelete()}><Trash2 /> Delete</Button> : <span />}
          <Button disabled={!a.title.trim()} onClick={() => onSave(a)}>Save</Button>
        </div>
      </div>
    </Dialog>
  );
}

function AiArticleDialog({ onClose, onDraft }: { onClose: () => void; onDraft: (a: Partial<Article>) => void }) {
  const { current: w } = useStore();
  const [brief, setBrief] = useState("");
  const [notes, setNotes] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const dest = w!.content.destinations.find((d) => d.id === destinationId);
      const res = await aiDraftArticle({ brief, notes, destination: dest ? `${dest.name}, ${dest.country}` : undefined, voice: w!.brand.voice, siteName: w!.name });
      if (res.questions?.length && !res.body) setQuestions(res.questions);
      else onDraft({ title: res.title, excerpt: res.excerpt, body: res.body, destinationId: destinationId || undefined, status: "draft" });
    } catch (e) {
      setError(e instanceof AiNotConfiguredError ? e.message : `Something went wrong: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onClose={onClose} title="Draft an article with AI" description="Give it your real notes. It writes in your brand voice and asks rather than inventing places, prices or experiences." className="max-w-2xl">
      <div className="grid gap-4">
        {!aiConfigured ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">AI isn't connected in this demo yet (see docs/SETUP.md).</p>
        ) : null}
        <Field label="What's the piece?"><Input value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="e.g. A 3-day Lisbon itinerary for first-timers" /></Field>
        <Field label="Destination">
          <Select value={destinationId} onChange={(e) => setDestinationId(e.target.value)}>
            <option value="">None</option>
            {w!.content.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="Your notes" hint="Places you went, what you loved, prices you paid, tips. The more real detail, the better.">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[160px]" />
        </Field>
        {questions.length ? (
          <div className="rounded-md bg-muted p-3 text-sm">
            <strong>Add these to your notes, then try again:</strong>
            <ul className="ml-5 list-disc">{questions.map((q) => <li key={q}>{q}</li>)}</ul>
          </div>
        ) : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button disabled={busy || !brief.trim()} onClick={run}>{busy ? "Writing…" : "Write draft"}</Button>
      </div>
    </Dialog>
  );
}

/* ---------- Destinations ---------- */

function Destinations() {
  const { current: w, updateContent } = useStore();
  const [editing, setEditing] = useState<Destination | null>(null);
  const blank = (): Destination => ({ id: uid("dst_"), name: "", country: "", region: "", summary: "", bestTime: "", imageUrl: "", featured: false, updatedAt: now() });
  const save = (d: Destination) => {
    const item = { ...d, updatedAt: now() };
    updateContent((c) => ({ ...c, destinations: c.destinations.some((x) => x.id === d.id) ? c.destinations.map((x) => (x.id === d.id ? item : x)) : [...c.destinations, item] }));
    setEditing(null);
  };
  return (
    <>
      <div className="mb-4 flex justify-end"><Button onClick={() => setEditing(blank())}><Plus /> New destination</Button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {w!.content.destinations.map((d) => {
          const count = w!.content.articles.filter((a) => a.destinationId === d.id).length;
          return (
            <button key={d.id} onClick={() => setEditing(d)} className="overflow-hidden rounded-lg border bg-card text-left hover:shadow">
              {d.imageUrl ? <img src={d.imageUrl} alt="" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-muted" />}
              <div className="p-3">
                <div className="flex items-center gap-1 font-medium">{d.name}{d.featured ? <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> : null}</div>
                <div className="text-xs text-muted-foreground">{d.country} · {count} article{count === 1 ? "" : "s"}</div>
              </div>
            </button>
          );
        })}
      </div>
      {w!.content.destinations.length === 0 ? <p className="text-sm text-muted-foreground">No destinations yet.</p> : null}
      {editing ? (
        <Dialog open onClose={() => setEditing(null)} title={editing.name || "New destination"} className="max-w-2xl">
          <DestinationForm
            d={editing}
            onSave={save}
            onDelete={() => {
              updateContent((c) => ({ ...c, destinations: c.destinations.filter((x) => x.id !== editing.id) }));
              setEditing(null);
            }}
          />
        </Dialog>
      ) : null}
    </>
  );
}

function DestinationForm({ d: initial, onSave, onDelete }: { d: Destination; onSave: (d: Destination) => void; onDelete: () => void }) {
  const [d, setD] = useState(initial);
  const set = (p: Partial<Destination>) => setD((x) => ({ ...x, ...p }));
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name"><Input value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Country"><Input value={d.country} onChange={(e) => set({ country: e.target.value })} /></Field>
        <Field label="Region"><Input value={d.region} onChange={(e) => set({ region: e.target.value })} placeholder="Europe, Asia…" /></Field>
      </div>
      <Field label="Photo"><ImageInput value={d.imageUrl} onChange={(v) => set({ imageUrl: v })} /></Field>
      <Field label="Short summary"><Textarea value={d.summary} onChange={(e) => set({ summary: e.target.value })} className="min-h-[60px]" /></Field>
      <Field label="Best time to visit"><Input value={d.bestTime} onChange={(e) => set({ bestTime: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.featured} onChange={(e) => set({ featured: e.target.checked })} /> Feature on the home page</label>
      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => confirm("Delete this destination?") && onDelete()}><Trash2 /> Delete</Button>
        <Button disabled={!d.name.trim()} onClick={() => onSave(d)}>Save</Button>
      </div>
    </div>
  );
}

/* ---------- Affiliates ---------- */

function Affiliates() {
  const { current: w, updateContent } = useStore();
  const [editing, setEditing] = useState<AffiliatePick | null>(null);
  const blank = (): AffiliatePick => ({ id: uid("aff_"), title: "", merchant: "", url: "", imageUrl: "", category: "", blurb: "" });
  const save = (a: AffiliatePick) => {
    if (!/^https?:\/\//.test(a.url)) return alert("Links must start with https://");
    updateContent((c) => ({ ...c, affiliates: c.affiliates.some((x) => x.id === a.id) ? c.affiliates.map((x) => (x.id === a.id ? a : x)) : [...c.affiliates, a] }));
    setEditing(null);
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Your recommendation library. Use the “Affiliate picks” section to show them, with a disclosure built in.</p>
        <Button onClick={() => setEditing(blank())}><Plus /> New link</Button>
      </div>
      <div className="divide-y rounded-lg border bg-card">
        {w!.content.affiliates.length === 0 ? <p className="p-6 text-sm text-muted-foreground">No links yet.</p> : null}
        {w!.content.affiliates.map((a) => (
          <button key={a.id} onClick={() => setEditing(a)} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-muted/50">
            {a.imageUrl ? <img src={a.imageUrl} alt="" className="h-12 w-12 rounded object-cover" /> : <div className="h-12 w-12 rounded bg-muted" />}
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{a.title}</div>
              <div className="truncate text-xs text-muted-foreground">{a.merchant} · {a.category} · {a.url}</div>
            </div>
          </button>
        ))}
      </div>
      {editing ? (
        <Dialog open onClose={() => setEditing(null)} title={editing.title || "New affiliate link"}>
          <AffiliateForm
            a={editing}
            onSave={save}
            onDelete={() => {
              updateContent((c) => ({ ...c, affiliates: c.affiliates.filter((x) => x.id !== editing.id) }));
              setEditing(null);
            }}
          />
        </Dialog>
      ) : null}
    </>
  );
}

function AffiliateForm({ a: initial, onSave, onDelete }: { a: AffiliatePick; onSave: (a: AffiliatePick) => void; onDelete: () => void }) {
  const { current: w } = useStore();
  const [a, setA] = useState(initial);
  const set = (p: Partial<AffiliatePick>) => setA((x) => ({ ...x, ...p }));
  return (
    <div className="grid gap-4">
      <Field label="Product / service"><Input value={a.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Merchant"><Input value={a.merchant} onChange={(e) => set({ merchant: e.target.value })} /></Field>
        <Field label="Category"><Input value={a.category} onChange={(e) => set({ category: e.target.value })} placeholder="Gear, Hotels…" /></Field>
      </div>
      <Field label="Affiliate URL"><Input value={a.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://" /></Field>
      <Field label="Image"><ImageInput value={a.imageUrl} onChange={(v) => set({ imageUrl: v })} /></Field>
      <Field label="Why you recommend it"><Textarea value={a.blurb} onChange={(e) => set({ blurb: e.target.value })} className="min-h-[60px]" /></Field>
      <Field label="Destination (optional)">
        <Select value={a.destinationId || ""} onChange={(e) => set({ destinationId: e.target.value || undefined })}>
          <option value="">None</option>
          {w!.content.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
      </Field>
      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => confirm("Delete this link?") && onDelete()}><Trash2 /> Delete</Button>
        <Button disabled={!a.title.trim()} onClick={() => onSave(a)}>Save</Button>
      </div>
    </div>
  );
}

/* ---------- Social planner ---------- */

const CHANNELS: { value: SocialChannel; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "pinterest", label: "Pinterest" },
  { value: "youtube", label: "YouTube" },
  { value: "newsletter", label: "Newsletter" },
];

function Social() {
  const { current: w, updateContent } = useStore();
  const [editing, setEditing] = useState<SocialPost | null>(null);
  const blank = (): SocialPost => ({ id: uid("soc_"), channel: "instagram", caption: "", status: "idea", updatedAt: now() });
  const save = (p: SocialPost) => {
    const item = { ...p, updatedAt: now() };
    updateContent((c) => ({ ...c, social: c.social.some((x) => x.id === p.id) ? c.social.map((x) => (x.id === p.id ? item : x)) : [...c.social, item] }));
    setEditing(null);
  };
  const posts = [...w!.content.social].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Plan posts that point back to your site. This is a planner; it doesn't post to social networks for you.</p>
        <Button onClick={() => setEditing(blank())}><Plus /> New post</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {posts.length === 0 ? <p className="text-sm text-muted-foreground">No posts planned yet.</p> : null}
        {posts.map((p) => (
          <button key={p.id} onClick={() => setEditing(p)} className="rounded-lg border bg-card p-4 text-left hover:shadow">
            <div className="flex items-center justify-between">
              <Badge variant="outline">{CHANNELS.find((c) => c.value === p.channel)?.label}</Badge>
              <Badge variant={statusVariant(p.status)}>{STATUS.find((s) => s.value === p.status)?.label}</Badge>
            </div>
            <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm">{p.caption || <span className="text-muted-foreground">No caption yet</span>}</p>
            <div className="mt-3 text-xs text-muted-foreground">{p.date ? new Date(p.date).toLocaleDateString() : "Unscheduled"}</div>
          </button>
        ))}
      </div>
      {editing ? (
        <Dialog open onClose={() => setEditing(null)} title="Social post" className="max-w-2xl">
          <SocialForm
            p={editing}
            onSave={save}
            onDelete={() => {
              updateContent((c) => ({ ...c, social: c.social.filter((x) => x.id !== editing.id) }));
              setEditing(null);
            }}
          />
        </Dialog>
      ) : null}
    </>
  );
}

function SocialForm({ p: initial, onSave, onDelete }: { p: SocialPost; onSave: (p: SocialPost) => void; onDelete: () => void }) {
  const { current: w } = useStore();
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<SocialPost>) => setP((x) => ({ ...x, ...patch }));
  const article = w!.content.articles.find((a) => a.id === p.linkedArticleId);

  async function suggest() {
    setBusy(true);
    setError(null);
    try {
      const source = article ? `${article.title}\n${article.excerpt}\n${article.body.slice(0, 3000)}` : p.caption;
      setOptions(await aiSocialCaptions({ channel: p.channel, source, voice: w!.brand.voice, siteName: w!.name }));
    } catch (e) {
      setError(e instanceof AiNotConfiguredError ? e.message : `Something went wrong: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Channel">
          <Select value={p.channel} onChange={(e) => set({ channel: e.target.value as SocialChannel })}>
            {CHANNELS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={p.status} onChange={(e) => set({ status: e.target.value as ContentStatus })}>
            {STATUS.map((s) => <option key={s.value} value={s.value}>{s.value === "published" ? "Posted" : s.label}</option>)}
          </Select>
        </Field>
        <Field label="Date"><Input type="date" value={p.date?.slice(0, 10) || ""} onChange={(e) => set({ date: e.target.value || undefined })} /></Field>
      </div>
      <Field label="Promotes article">
        <Select value={p.linkedArticleId || ""} onChange={(e) => set({ linkedArticleId: e.target.value || undefined })}>
          <option value="">None</option>
          {w!.content.articles.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </Select>
      </Field>
      <Field label="Caption"><Textarea value={p.caption} onChange={(e) => set({ caption: e.target.value })} className="min-h-[140px]" /></Field>
      <div className="space-y-2">
        <Button variant="outline" size="sm" disabled={busy || (!article && !p.caption.trim())} onClick={suggest}>
          <Sparkles /> {busy ? "Writing…" : "Suggest captions"}
        </Button>
        {!aiConfigured ? <p className="text-xs text-muted-foreground">AI switches on once Supabase is connected.</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {options.map((o, i) => (
          <button key={i} onClick={() => set({ caption: o })} className="block w-full whitespace-pre-line rounded-md border p-3 text-left text-sm hover:bg-muted">{o}</button>
        ))}
      </div>
      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => confirm("Delete this post?") && onDelete()}><Trash2 /> Delete</Button>
        <Button onClick={() => onSave(p)}>Save</Button>
      </div>
    </div>
  );
}

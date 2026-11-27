import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Puck, createUsePuck, type Data } from "@puckeditor/core";
import { ArrowLeft, Check, Eye, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { AiNotConfiguredError, aiConfigured, aiEditSection, type SectionEditResult } from "@/lib/ai";
import { can, useStore } from "@/lib/store";
import { AI_EDITABLE, buildConfig, type SiteComponents, type SiteMeta } from "@/site/components";

const usePuck = createUsePuck();

export default function Editor() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const { current: w, state, saveDraft } = useStore();
  const role = state.session.viewAs;
  const page = w?.pages.find((p) => p.id === pageId);
  const config = useMemo(() => buildConfig(role), [role]);
  const [saved, setSaved] = useState<"saved" | "saving">("saved");
  const timer = useRef<number>();

  // Snapshot the draft once so Puck owns editing state; we save back on change.
  const initialData = useMemo(() => page?.draft, [page?.id, role]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!w || !page || !initialData) {
    return (
      <div className="p-10">
        Page not found. <Link className="underline" to="/website">Back to Website</Link>
      </div>
    );
  }

  const metadata: SiteMeta = { brand: w.brand, content: w.content, mode: "edit", role, basePath: "#" };
  const isEditor = role === "editor";

  return (
    <Puck
      key={`${page.id}-${role}`}
      config={config}
      data={initialData}
      metadata={metadata}
      headerTitle={`${w.name} · ${page.title}`}
      headerPath={`/${page.slug}`}
      permissions={isEditor ? { insert: false, delete: false, drag: false, duplicate: false } : undefined}
      viewports={[
        { width: 390, height: "auto", label: "Phone", icon: "Smartphone" },
        { width: 834, height: "auto", label: "Tablet", icon: "Tablet" },
        { width: 1280, height: "auto", label: "Desktop", icon: "Monitor" },
      ]}
      onChange={(data) => {
        setSaved("saving");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          saveDraft(page.id, data as Data);
          setSaved("saved");
        }, 500);
      }}
      overrides={{
        headerActions: () => (
          <div className="flex items-center gap-2">
            <span className="mr-1 flex items-center gap-1 text-xs text-muted-foreground">
              {saved === "saved" ? <><Check className="h-3 w-3" /> Draft saved</> : "Saving…"}
            </span>
            <AiButton siteName={w.name} />
            <Button size="sm" variant="outline" onClick={() => window.open(`/preview/${w.subdomain}/${page.slug}`, "_blank")}>
              <Eye /> Preview
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate("/website")}>
              <ArrowLeft /> Done
            </Button>
          </div>
        ),
      }}
    />
  );
}

/* ---------- AI assistant for the selected section ---------- */

const QUICK = ["Make it shorter and punchier", "Warmer and more personal", "Add a seasonal angle for spring", "Rewrite for SEO without keyword stuffing"];

function AiButton({ siteName }: { siteName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Sparkles /> AI edit
      </Button>
      {open ? <AiPanel siteName={siteName} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function AiPanel({ siteName, onClose }: { siteName: string; onClose: () => void }) {
  const selected = usePuck((s) => s.selectedItem);
  const dispatch = usePuck((s) => s.dispatch);
  const { current: w, state } = useStore();
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SectionEditResult | null>(null);

  const type = selected?.type as keyof SiteComponents | undefined;
  const editable = type ? AI_EDITABLE[type] : [];
  const current: Record<string, string> = {};
  if (selected) for (const k of editable) if (typeof selected.props[k] === "string") current[k] = selected.props[k] as string;
  const locked = selected?.props.locked === "yes" && !can(state.session.viewAs).editLocked;

  async function run() {
    if (!type || !w) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await aiEditSection({ component: type, current, instruction, voice: w.brand.voice, siteName }));
    } catch (e) {
      setError(e instanceof AiNotConfiguredError ? e.message : `Something went wrong: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  function apply() {
    if (!selected || !result) return;
    const id = selected.props.id;
    dispatch({
      type: "setData",
      data: (prev) => ({
        ...prev,
        content: prev.content.map((c) => (c.props.id === id ? { ...c, props: { ...c.props, ...result.props } } : c)),
      }),
    });
    onClose();
  }

  const changed = result ? Object.keys(result.props).filter((k) => result.props[k] !== current[k]) : [];

  return (
    <Dialog open onClose={onClose} title="AI edit" description="Rewrites the words in the selected section using your brand voice. Changes go into your draft; nothing is published until you publish." className="max-w-2xl">
      {!selected ? (
        <p className="rounded-md bg-muted p-4 text-sm">Click a section on the page first, then open AI edit again.</p>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center gap-2 text-sm">
            Editing: <strong>{type}</strong>
            {locked ? <span className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="h-3 w-3" /> Design locked. AI can change words only.</span> : null}
          </div>
          {!aiConfigured ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              AI isn't connected in this demo yet. It switches on once Supabase and the <code>ai-assist</code> function are set up (docs/SETUP.md).
            </p>
          ) : null}
          <Textarea value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="What should change? e.g. “Make the headline about my new Portugal guide”" />
          <div className="flex flex-wrap gap-1.5">
            {QUICK.map((q) => (
              <button key={q} className="rounded-full border px-3 py-1 text-xs hover:bg-muted" onClick={() => setInstruction(q)}>{q}</button>
            ))}
          </div>
          <Button disabled={busy || !instruction.trim()} onClick={run}>{busy ? "Thinking…" : "Suggest changes"}</Button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {result ? (
            <div className="space-y-3 rounded-md border p-4">
              {result.summary ? <p className="text-sm">{result.summary}</p> : null}
              {result.questions?.length ? (
                <div className="rounded-md bg-muted p-3 text-sm">
                  <strong>The assistant needs a few facts from you:</strong>
                  <ul className="ml-5 list-disc">{result.questions.map((q) => <li key={q}>{q}</li>)}</ul>
                </div>
              ) : null}
              {changed.map((k) => (
                <div key={k} className="text-sm">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{k}</div>
                  <div className="text-muted-foreground line-through">{current[k]}</div>
                  <div>{result.props[k]}</div>
                </div>
              ))}
              {changed.length ? <Button onClick={apply}>Apply to draft</Button> : <p className="text-sm text-muted-foreground">No changes suggested.</p>}
            </div>
          ) : null}
        </div>
      )}
    </Dialog>
  );
}

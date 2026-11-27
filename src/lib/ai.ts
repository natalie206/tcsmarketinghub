import type { BrandVoice } from "./types";

/**
 * Client side of the AI assistant.
 *
 * The browser never holds an AI API key. Requests go to the `ai-assist` Supabase Edge Function
 * (supabase/functions/ai-assist), which holds the key, checks the user's access and returns
 * structured JSON. The client then re-validates the result before anything touches a draft.
 * Nothing the AI returns is ever published automatically.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const aiConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export class AiNotConfiguredError extends Error {
  constructor() {
    super(
      "The AI assistant isn't connected yet. Connect Supabase and deploy the ai-assist function (see docs/SETUP.md), then try again.",
    );
  }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  if (!aiConfigured) throw new AiNotConfiguredError();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-assist`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}`, apikey: SUPABASE_ANON_KEY! },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `AI request failed (${res.status})`);
  return json as T;
}

const MAX_FIELD = 2000;

/** Keeps only allowed keys whose values are strings, trimmed to a sane length. */
export function sanitizeProps(proposed: unknown, allowed: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (!proposed || typeof proposed !== "object") return out;
  for (const key of allowed) {
    const v = (proposed as Record<string, unknown>)[key];
    if (typeof v === "string") out[key] = v.slice(0, MAX_FIELD);
  }
  return out;
}

export interface SectionEditResult {
  props: Record<string, string>;
  summary: string;
  questions?: string[];
}

export async function aiEditSection(args: {
  component: string;
  current: Record<string, string>;
  instruction: string;
  voice: BrandVoice;
  siteName: string;
}): Promise<SectionEditResult> {
  const allowed = Object.keys(args.current);
  const res = await call<SectionEditResult>({ task: "edit-section", ...args });
  return { props: sanitizeProps(res.props, allowed), summary: String(res.summary || ""), questions: res.questions };
}

export interface ArticleDraft {
  title: string;
  excerpt: string;
  body: string;
  questions?: string[];
}

export async function aiDraftArticle(args: { brief: string; notes: string; destination?: string; voice: BrandVoice; siteName: string }) {
  const res = await call<ArticleDraft>({ task: "draft-article", ...args });
  return {
    title: String(res.title || "").slice(0, 200),
    excerpt: String(res.excerpt || "").slice(0, 400),
    body: String(res.body || "").slice(0, 20000),
    questions: res.questions,
  } satisfies ArticleDraft;
}

export async function aiSocialCaptions(args: { channel: string; source: string; voice: BrandVoice; siteName: string }) {
  const res = await call<{ captions: string[] }>({ task: "social-captions", ...args });
  return (Array.isArray(res.captions) ? res.captions : []).filter((c) => typeof c === "string").slice(0, 3);
}

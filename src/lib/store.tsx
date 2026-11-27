import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Data } from "@puckeditor/core";
import { BLANK_PAGES, TEMPLATES, emptyContent, sampleContent } from "@/site/templates";
import { DEFAULT_BRAND } from "./brand";
import type { BrandKit, ContentLibrary, Member, Release, Role, SiteOrigin, SitePage, Workspace } from "./types";
import { clone, now, slugify, uid } from "./utils";

/**
 * Local demo data layer.
 *
 * Everything is saved in the browser so the hub works with no backend. The shape mirrors
 * supabase/migrations/0001_init.sql: when Supabase is connected, these functions become
 * database calls and Row Level Security keeps every workspace isolated.
 */

const STORAGE_KEY = "tcs-hub:v1";
const MAX_RELEASES = 15;

interface Session {
  name: string;
  email: string;
  /** Demo only: lets you preview the hub as a studio designer, site owner or editor. */
  viewAs: Role;
}

interface State {
  session: Session;
  workspaces: Workspace[];
  currentId?: string;
}

export interface NewSiteInput {
  name: string;
  subdomain: string;
  origin: SiteOrigin;
  templateId?: string;
  clientName?: string;
  clientEmail?: string;
  withSampleContent: boolean;
}

function initialState(): State {
  return {
    session: { name: "Studio", email: "studio@example.com", viewAs: "studio" },
    workspaces: [],
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* fall through */
  }
  return initialState();
}

function buildWorkspace(input: NewSiteInput, session: Session): Workspace {
  const template = TEMPLATES.find((t) => t.id === input.templateId);
  const brand: BrandKit = clone(template?.brand ?? DEFAULT_BRAND);
  brand.name = input.name;
  const sourcePages = template ? template.pages : BLANK_PAGES(input.name);
  const pages: SitePage[] = sourcePages.map((p) => {
    const data = p.data();
    // Put the new site's name into the navigation.
    data.content.forEach((c) => {
      if (c.type === "Navigation") (c.props as Record<string, unknown>).siteName = input.name;
    });
    return { id: uid("pg_"), title: p.title, slug: p.slug, draft: data, updatedAt: now() };
  });

  const members: Member[] = [];
  if (input.origin === "custom") {
    members.push({ id: uid("m_"), name: session.name, email: session.email, role: "studio" });
    if (input.clientEmail) members.push({ id: uid("m_"), name: input.clientName || input.clientEmail, email: input.clientEmail, role: "owner" });
  } else {
    members.push({ id: uid("m_"), name: input.clientName || session.name, email: input.clientEmail || session.email, role: "owner" });
  }

  return {
    id: uid("ws_"),
    name: input.name,
    subdomain: slugify(input.subdomain || input.name) || uid(),
    origin: input.origin,
    templateId: template?.id,
    members,
    brand,
    pages,
    releases: [],
    content: input.withSampleContent ? sampleContent() : emptyContent(),
    createdAt: now(),
  };
}

function useStoreValue() {
  const [state, setState] = useState<State>(load);
  const [saveError, setSaveError] = useState<string | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSaveError(null);
    } catch {
      setSaveError("Your browser's demo storage is full. Remove large uploaded images or fonts, or connect Supabase for real storage.");
    }
  }, [state]);

  const current = state.workspaces.find((w) => w.id === state.currentId) ?? state.workspaces[0];

  const updateWorkspace = useCallback((id: string, fn: (w: Workspace) => Workspace) => {
    setState((s) => ({ ...s, workspaces: s.workspaces.map((w) => (w.id === id ? fn(w) : w)) }));
  }, []);

  const updateCurrent = useCallback(
    (fn: (w: Workspace) => Workspace) => {
      if (current) updateWorkspace(current.id, fn);
    },
    [current, updateWorkspace],
  );

  const actions = useMemo(
    () => ({
      setViewAs: (viewAs: Role) => setState((s) => ({ ...s, session: { ...s.session, viewAs } })),
      setSession: (patch: Partial<Session>) => setState((s) => ({ ...s, session: { ...s.session, ...patch } })),
      selectWorkspace: (id: string) => setState((s) => ({ ...s, currentId: id })),

      createWorkspace: (input: NewSiteInput) => {
        const ws = buildWorkspace(input, state.session);
        if (state.workspaces.some((w) => w.subdomain === ws.subdomain)) ws.subdomain = `${ws.subdomain}-${uid().slice(0, 4)}`;
        setState((s) => ({ ...s, workspaces: [...s.workspaces, ws], currentId: ws.id }));
        return ws;
      },

      deleteWorkspace: (id: string) =>
        setState((s) => {
          const workspaces = s.workspaces.filter((w) => w.id !== id);
          return { ...s, workspaces, currentId: workspaces[0]?.id };
        }),

      /* ----- Brand ----- */
      updateBrand: (fn: (b: BrandKit) => BrandKit) => updateCurrent((w) => ({ ...w, brand: fn(w.brand) })),

      /* ----- Pages ----- */
      saveDraft: (pageId: string, data: Data) =>
        updateCurrent((w) => ({ ...w, pages: w.pages.map((p) => (p.id === pageId ? { ...p, draft: data, updatedAt: now() } : p)) })),

      addPage: (title: string, slug: string, data: Data) => {
        const pg: SitePage = { id: uid("pg_"), title, slug, draft: data, updatedAt: now() };
        updateCurrent((w) => ({ ...w, pages: [...w.pages, pg] }));
        return pg;
      },

      renamePage: (pageId: string, title: string, slug: string) =>
        updateCurrent((w) => ({ ...w, pages: w.pages.map((p) => (p.id === pageId ? { ...p, title, slug, updatedAt: now() } : p)) })),

      duplicatePage: (pageId: string) =>
        updateCurrent((w) => {
          const src = w.pages.find((p) => p.id === pageId);
          if (!src) return w;
          const copy: SitePage = { ...clone(src), id: uid("pg_"), title: `${src.title} (copy)`, slug: `${src.slug || "home"}-copy`, updatedAt: now() };
          return { ...w, pages: [...w.pages, copy] };
        }),

      deletePage: (pageId: string) => updateCurrent((w) => ({ ...w, pages: w.pages.filter((p) => p.id !== pageId) })),

      /* ----- Publishing ----- */
      publish: (note: string) =>
        updateCurrent((w) => {
          const release: Release = {
            id: uid("rel_"),
            createdAt: now(),
            createdBy: state.session.name,
            note: note || "Published changes",
            brand: clone(w.brand),
            pages: w.pages.map((p) => ({ slug: p.slug, title: p.title, data: clone(p.draft) })),
          };
          return { ...w, releases: [release, ...w.releases].slice(0, MAX_RELEASES), liveReleaseId: release.id };
        }),

      /** Points the live site at an older release. Drafts are untouched. */
      rollback: (releaseId: string) => updateCurrent((w) => ({ ...w, liveReleaseId: releaseId })),

      /** Copies an older release back into the drafts so it can be edited. */
      restoreDrafts: (releaseId: string) =>
        updateCurrent((w) => {
          const rel = w.releases.find((r) => r.id === releaseId);
          if (!rel) return w;
          const pages: SitePage[] = rel.pages.map((rp) => {
            const existing = w.pages.find((p) => p.slug === rp.slug);
            return { id: existing?.id ?? uid("pg_"), title: rp.title, slug: rp.slug, draft: clone(rp.data), updatedAt: now() };
          });
          return { ...w, pages, brand: clone(rel.brand) };
        }),

      unpublish: () => updateCurrent((w) => ({ ...w, liveReleaseId: undefined })),

      /* ----- Content ----- */
      updateContent: (fn: (c: ContentLibrary) => ContentLibrary) => updateCurrent((w) => ({ ...w, content: fn(w.content) })),

      /* ----- Settings & team ----- */
      updateSettings: (patch: Partial<Pick<Workspace, "name" | "subdomain" | "customDomain">>) => updateCurrent((w) => ({ ...w, ...patch })),

      inviteMember: (name: string, email: string, role: Role) =>
        updateCurrent((w) => ({ ...w, members: [...w.members, { id: uid("m_"), name: name || email, email, role }] })),

      changeRole: (memberId: string, role: Role) =>
        updateCurrent((w) => ({ ...w, members: w.members.map((m) => (m.id === memberId ? { ...m, role } : m)) })),

      removeMember: (memberId: string) => updateCurrent((w) => ({ ...w, members: w.members.filter((m) => m.id !== memberId) })),

      /** Handoff: the chosen member becomes the owner; any previous owner becomes an editor. */
      transferOwnership: (memberId: string) =>
        updateCurrent((w) => ({
          ...w,
          members: w.members.map((m) => (m.id === memberId ? { ...m, role: "owner" } : m.role === "owner" ? { ...m, role: "editor" } : m)),
        })),

      resetDemo: () => {
        localStorage.removeItem(STORAGE_KEY);
        setState(initialState());
      },
    }),
    [state.session, state.workspaces, updateCurrent],
  );

  return { state, current, saveError, ...actions };
}

type StoreValue = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/** Permission checks used across the hub, matching the roles in the scope doc. */
export function can(role: Role) {
  return {
    publish: role === "studio" || role === "owner",
    editBrand: role === "studio" || role === "owner",
    manageTeam: role === "owner" || role === "studio",
    manageBilling: role === "owner",
    editLocked: role === "studio",
    managePages: role === "studio" || role === "owner",
  };
}

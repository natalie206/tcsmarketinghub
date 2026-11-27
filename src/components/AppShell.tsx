import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Compass, LayoutDashboard, Globe, PenLine, Palette, Store, Settings as SettingsIcon, Plus, ExternalLink, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/website", label: "Website", icon: Globe },
  { to: "/content", label: "Content Studio", icon: PenLine },
  { to: "/brand", label: "Brand Kit", icon: Palette },
  { to: "/templates", label: "Template Shop", icon: Store },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export const ROLE_LABEL: Record<Role, string> = { studio: "Studio designer", owner: "Site owner", editor: "Editor" };

export function AppShell() {
  const { state, current, selectWorkspace, setViewAs, saveError } = useStore();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-card md:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Marketing Hub</div>
            <div className="text-xs text-muted-foreground">for travel creators</div>
          </div>
        </div>

        <div className="px-3">
          <label className="mb-1 block px-2 text-xs font-medium text-muted-foreground">Site</label>
          <div className="flex gap-1">
            <Select
              value={current?.id ?? ""}
              onChange={(e) => selectWorkspace(e.target.value)}
              className="h-9"
              disabled={!state.workspaces.length}
              aria-label="Choose site"
            >
              {!state.workspaces.length && <option value="">No sites yet</option>}
              {state.workspaces.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </Select>
            <button
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border hover:bg-muted"
              onClick={() => navigate("/new")}
              title="New site"
              aria-label="New site"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="mt-4 flex-1 space-y-0.5 px-3">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
          {current?.liveReleaseId ? (
            <a
              href={`/s/${current.subdomain}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ExternalLink className="h-4 w-4" /> View live site
            </a>
          ) : null}
        </nav>

        <div className="border-t p-4">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Viewing as (demo)</label>
          <Select value={state.session.viewAs} onChange={(e) => setViewAs(e.target.value as Role)} className="h-9" aria-label="View as role">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </Select>
          <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
            Switch to see what your client sees. Real sign-in replaces this once Supabase is connected.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile nav */}
        <div className="flex gap-1 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
          {NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn("whitespace-nowrap rounded-md px-3 py-1.5 text-sm", isActive ? "bg-secondary font-medium" : "text-muted-foreground")}
            >
              {label}
            </NavLink>
          ))}
        </div>
        {saveError ? (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2 text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4" /> {saveError}
          </div>
        ) : null}
        <main className="flex-1 px-4 py-8 md:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

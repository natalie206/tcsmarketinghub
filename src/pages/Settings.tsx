import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Handshake, UserPlus } from "lucide-react";
import { PageHeader, ROLE_LABEL } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { can, useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { slugify } from "@/lib/utils";

export default function Settings() {
  const store = useStore();
  const { current: w, state } = store;
  const navigate = useNavigate();
  const perms = can(state.session.viewAs);
  const [domain, setDomain] = useState(w?.customDomain || "");
  const [inv, setInv] = useState({ name: "", email: "", role: "editor" as Role });
  const [handoffTo, setHandoffTo] = useState("");
  if (!w) return null;

  const studio = w.members.filter((m) => m.role === "studio");
  const candidates = w.members.filter((m) => m.role !== "owner" && m.role !== "studio");
  const owner = w.members.find((m) => m.role === "owner");
  const cleanDomain = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const validDomain = /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(cleanDomain);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Settings" description="Site details, domain, team and client handoff." />

      <Card>
        <CardHeader><CardTitle>Site</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Site name"><Input value={w.name} disabled={!perms.managePages} onChange={(e) => store.updateSettings({ name: e.target.value })} /></Field>
          <Field label="Free address" hint={`${w.subdomain}.yourplatform.com`}>
            <Input value={w.subdomain} disabled={!perms.managePages} onChange={(e) => store.updateSettings({ subdomain: slugify(e.target.value) })} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Custom domain</CardTitle>
          <CardDescription>Clients keep their domain at their own registrar (GoDaddy, Namecheap, Squarespace Domains…). You point it here.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input value={domain} disabled={!perms.manageTeam} onChange={(e) => setDomain(e.target.value)} placeholder="www.yourname.com" />
            <Button disabled={!validDomain || !perms.manageTeam} onClick={() => store.updateSettings({ customDomain: cleanDomain })}>Save</Button>
          </div>
          {w.customDomain ? (
            <div className="space-y-3 rounded-md border p-4 text-sm">
              <div className="flex items-center gap-2">
                <strong>{w.customDomain}</strong>
                <Badge variant="warning">Not verified</Badge>
              </div>
              <p className="text-muted-foreground">
                Verification and HTTPS certificates are handled by the hosting layer (Vercel), which isn't connected in this demo. Once it is,
                this panel will show the exact DNS records to add and check them automatically. Existing email records (MX, SPF, DKIM) are never touched.
              </p>
              <Button variant="ghost" size="sm" onClick={() => { store.updateSettings({ customDomain: undefined }); setDomain(""); }}>Disconnect</Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Team</CardTitle>
          <CardDescription>
            <strong>Studio designers</strong> can change everything, including locked design. <strong>Owners</strong> manage the site, brand, publishing and team.
            <strong> Editors</strong> edit words, images and content, and save drafts for the owner to publish.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y rounded-md border">
            {w.members.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{m.name}</div>
                  <div className="text-xs text-muted-foreground">{m.email}</div>
                </div>
                {perms.manageTeam && m.role !== "owner" ? (
                  <>
                    <Select value={m.role} onChange={(e) => store.changeRole(m.id, e.target.value as Role)} className="h-9 w-40">
                      <option value="studio">{ROLE_LABEL.studio}</option>
                      <option value="editor">{ROLE_LABEL.editor}</option>
                    </Select>
                    <Button size="sm" variant="ghost" onClick={() => store.removeMember(m.id)}>Remove</Button>
                  </>
                ) : (
                  <Badge variant="secondary">{ROLE_LABEL[m.role]}</Badge>
                )}
              </div>
            ))}
          </div>
          {perms.manageTeam ? (
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_150px_auto]">
              <Input placeholder="Name" value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} />
              <Input placeholder="Email" type="email" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} />
              <Select value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value as Role })}>
                <option value="editor">{ROLE_LABEL.editor}</option>
                <option value="studio">{ROLE_LABEL.studio}</option>
              </Select>
              <Button
                disabled={!inv.email.includes("@")}
                onClick={() => {
                  store.inviteMember(inv.name, inv.email, inv.role);
                  setInv({ name: "", email: "", role: "editor" });
                }}
              >
                <UserPlus /> Add
              </Button>
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">Invitation emails are sent once sign-in is connected (Supabase Auth + Resend).</p>
        </CardContent>
      </Card>

      {perms.manageTeam ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Handshake className="h-4 w-4" /> Client handoff</CardTitle>
            <CardDescription>
              For custom builds: make the client the owner. They get billing, domain and publishing control. You can stay on as studio designer for care-plan work, or remove yourself.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>Current owner: <strong>{owner ? `${owner.name} (${owner.email})` : "None yet"}</strong></p>
            {studio.length ? <p>Studio access: {studio.map((s) => s.name).join(", ")}</p> : null}
            {candidates.length ? (
              <div className="flex gap-2">
                <Select value={handoffTo} onChange={(e) => setHandoffTo(e.target.value)} className="max-w-xs">
                  <option value="">Choose a team member…</option>
                  {candidates.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </Select>
                <Button
                  disabled={!handoffTo}
                  onClick={() => confirm("Transfer ownership? The current owner becomes an editor.") && (store.transferOwnership(handoffTo), setHandoffTo(""))}
                >
                  Transfer ownership
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground">Add the client to the team above to transfer ownership to them.</p>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-destructive/30">
        <CardHeader><CardTitle>Danger zone</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {perms.manageBilling || state.session.viewAs === "studio" ? (
            <Button variant="destructive" onClick={() => confirm(`Delete ${w.name} and all its content? This can't be undone.`) && (store.deleteWorkspace(w.id), navigate("/"))}>
              Delete this site
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => confirm("Erase all demo data in this browser?") && (store.resetDemo(), navigate("/new"))}>Reset demo data</Button>
        </CardContent>
      </Card>
    </div>
  );
}

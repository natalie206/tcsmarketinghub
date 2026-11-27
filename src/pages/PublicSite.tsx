import { useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { Render, type Data } from "@puckeditor/core";
import { useStore } from "@/lib/store";
import { buildConfig, withDefaults, type SiteMeta } from "@/site/components";

/**
 * Visitor view of a site.
 *
 * "live" shows the published release only. "preview" shows current drafts.
 * In production, live sites are served by the separate public renderer (docs/ARCHITECTURE.md)
 * on each creator's own domain. This route exists so you can see the result in the demo.
 */
export default function PublicSite({ mode }: { mode: "live" | "preview" }) {
  const { subdomain, "*": rest } = useParams();
  const { state } = useStore();
  const config = useMemo(() => buildConfig("owner"), []);
  const w = state.workspaces.find((x) => x.subdomain === subdomain);
  const slug = (rest || "").replace(/\/+$/, "");

  let data: Data | undefined;
  let brand = w?.brand;
  if (w && mode === "live") {
    const rel = w.releases.find((r) => r.id === w.liveReleaseId);
    data = rel?.pages.find((p) => p.slug === slug)?.data;
    brand = rel?.brand;
  } else if (w) {
    data = w.pages.find((p) => p.slug === slug)?.draft;
  }

  useEffect(() => {
    const title = (data?.root?.props as { title?: string } | undefined)?.title;
    document.title = [title, w?.name].filter(Boolean).join(" · ") || "Not found";
  }, [data, w?.name]);

  if (!w || !brand || !data) {
    return (
      <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", fontFamily: "Inter, sans-serif", textAlign: "center", padding: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 600 }}>Page not found</h1>
          <p style={{ color: "#666", marginTop: 8 }}>
            {w && mode === "live" && !w.liveReleaseId ? "This site hasn't been published yet." : "There's nothing at this address."}
          </p>
        </div>
      </div>
    );
  }

  // Visitors only ever see published content; drafts stay private.
  const content = { ...w.content, articles: w.content.articles.filter((a) => a.status === "published") };
  const basePath = mode === "live" ? `/s/${w.subdomain}` : `/preview/${w.subdomain}`;
  const metadata: SiteMeta = { brand, content, mode: "live", role: "owner", basePath };

  return (
    <>
      {mode === "preview" ? (
        <div style={{ position: "sticky", top: 0, zIndex: 50, background: "#111", color: "#fff", fontSize: 13, padding: "8px 16px", textAlign: "center", fontFamily: "Inter, sans-serif" }}>
          Draft preview: only people with access to the hub can see this.
        </div>
      ) : null}
      <Render config={config} data={withDefaults(config, data)} metadata={metadata} />
    </>
  );
}

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { StoreProvider, useStore } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import Overview from "@/pages/Overview";
import Website from "@/pages/Website";
import Editor from "@/pages/Editor";
import ContentStudio from "@/pages/ContentStudio";
import BrandKitPage from "@/pages/BrandKit";
import TemplateShop from "@/pages/TemplateShop";
import NewSite from "@/pages/NewSite";
import Settings from "@/pages/Settings";
import PublicSite from "@/pages/PublicSite";

function RequireSite({ children }: { children: React.ReactNode }) {
  const { current } = useStore();
  if (!current) return <Navigate to="/new" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Visitor-facing sites. In production these are served by the separate renderer on each domain. */}
          <Route path="/s/:subdomain/*" element={<PublicSite mode="live" />} />
          <Route path="/preview/:subdomain/*" element={<PublicSite mode="preview" />} />

          <Route path="/website/edit/:pageId" element={<RequireSite><Editor /></RequireSite>} />

          <Route element={<AppShell />}>
            <Route path="/" element={<RequireSite><Overview /></RequireSite>} />
            <Route path="/website" element={<RequireSite><Website /></RequireSite>} />
            <Route path="/content" element={<RequireSite><ContentStudio /></RequireSite>} />
            <Route path="/brand" element={<RequireSite><BrandKitPage /></RequireSite>} />
            <Route path="/templates" element={<TemplateShop />} />
            <Route path="/new" element={<NewSite />} />
            <Route path="/settings" element={<RequireSite><Settings /></RequireSite>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
